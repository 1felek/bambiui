/* Builds the CLI and talks to `bambiui mcp` over its streams, as an agent, and to its local server, as a studio tab. */
import assert from "node:assert/strict";
import { execFile, execFileSync, spawn } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createInterface } from "node:readline";
import { after, before, test } from "node:test";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { create, decode, encode, files, list, patch } from "../app/token-studio/core.ts";
import { starters } from "../app/token-studio/starters.ts";
import { lowContrast } from "./mcp.ts";

const root = fileURLToPath(new URL("../", import.meta.url)), work = mkdtempSync(join(tmpdir(), "bambiui-mcp-")), bin = join(work, "bambiui.mjs");
const studio = "https://studio.test", children = new Set();
let count = 0;
before(() => execFileSync(process.execPath, [join(root, "scripts/build-cli.mjs"), bin]));
after(() => { for (const child of children) child.kill(); rmSync(work, { recursive: true, force: true, maxRetries: 10 }); });

function project(setup = true) {
  const dir = join(work, `p${count++}`);
  mkdirSync(join(dir, "src"), { recursive: true });
  if (setup) writeFileSync(join(dir, "package.json"), "{}");
  return { dir, read: path => readFileSync(join(dir, path), "utf8"), has: path => existsSync(join(dir, path)) };
}
function agent(dir) {
  const child = spawn(process.execPath, [bin, "mcp", "--no-open", "--studio", studio], { cwd: dir, stdio: ["pipe", "pipe", "pipe"] });
  children.add(child);
  const waiting = new Map(), stray = [];
  let id = 0, errors = "";
  child.stderr.on("data", chunk => { errors += chunk; });
  createInterface({ input: child.stdout }).on("line", line => {
    const message = JSON.parse(line), done = waiting.get(message.id);
    if (done) { waiting.delete(message.id); done(message); } else stray.push(message);
  });
  const raw = text => child.stdin.write(text + "\n");
  const ask = (method, params) => new Promise(done => { waiting.set(++id, done); raw(JSON.stringify({ jsonrpc: "2.0", id, method, params })); });
  const call = async (name, args = {}) => { const { result, error } = await ask("tools/call", { name, arguments: args }); assert.ok(result, JSON.stringify(error)); return { text: result.content[0].text, failed: result.isError }; };
  const exit = new Promise(done => child.on("exit", code => { children.delete(child); done(code); }));
  return { ask, call, raw, stray, exit, end: () => child.stdin.end(), errors: () => errors };
}
/** A studio tab: says hello, then holds a request open and answers each command from a design of its own. */
async function tab(a, { origin = studio, design = create()} = {}) {
  const { text } = await a.call("connect_studio"), [, port, key] = /https:\/\/studio\.test\/studio#agent=(\d+)\.([\w-]+)/.exec(text);
  const stop = new AbortController(), id = Math.random().toString(36), state = { design, name: "Mine", status: 0 };
  const post = (body, headers = {}) => fetch(`http://127.0.0.1:${port}/`, { method: "POST", signal: stop.signal, headers: { Origin: origin, Authorization: `Bearer ${key}`, "Content-Type": "application/json", ...headers }, body: JSON.stringify({ tab: id, ...body }) });
  const start = async () => {
    state.status = (await post({ hello: true })).status;
    const loop = async () => {
      let done;
      while (!stop.signal.aborted) {
        const response = await post({ done });
        done = undefined;
        state.status = response.status;
        if (response.status === 204) continue;
        if (response.status !== 200) return;
        const { id, command } = await response.json();
        try {
          let changed;
          if (command.type === "patch") ({ design: state.design, changed } = patch(state.design, command.changes));
          if (command.type === "create") Object.assign(state, { design: decode(command.code), name: command.name ?? "Birch" });
          done = { id, reply: { name: state.name, code: encode(state.design), changed } };
        } catch (error) { done = { id, error: error.message }; }
      }
    };
    state.loop = loop().catch(() => {});
  };
  return { state, post, start, port, stop: () => stop.abort() };
}

test("protocol: the current revision without a handshake, and earlier ones with it", async () => {
  const a = agent(project().dir), _meta = { "io.modelcontextprotocol/protocolVersion": "2026-07-28", "io.modelcontextprotocol/clientCapabilities": {} };
  const { result: found } = await a.ask("server/discover", { _meta });
  assert.deepEqual([found.resultType, found.supportedVersions, found.capabilities, found.cacheScope, typeof found.ttlMs], ["complete", ["2026-07-28"], { tools: {} }, "public", "number"]);
  assert.equal(found._meta["io.modelcontextprotocol/serverInfo"].name, "bambiui");
  const { result: now } = await a.ask("tools/list", { _meta });
  assert.equal(now.resultType, "complete");
  assert.deepEqual((await a.ask("tools/list", { _meta: { ..._meta, "io.modelcontextprotocol/protocolVersion": "2099-01-01" } })).error, { code: -32022, message: "Unsupported protocol version", data: { supported: ["2026-07-28"], requested: "2099-01-01" } });

  for (const [asked, given] of [["2025-06-18", "2025-06-18"], ["1999-01-01", "2025-11-25"]]) {
    const { result } = await a.ask("initialize", { protocolVersion: asked, capabilities: {}, clientInfo: { name: "test", version: "1" } });
    assert.deepEqual([result.protocolVersion, result.serverInfo.name, result.resultType], [given, "bambiui", undefined]);
    assert.match(result.instructions, /connect_studio/);
  }
  a.raw('{"jsonrpc":"2.0","method":"notifications/initialized"}');
  assert.deepEqual((await a.ask("ping")).result, {});
  const { result: { tools, ...rest } } = await a.ask("tools/list");
  assert.deepEqual([tools, rest], [now.tools, {}]);
  for (const { name, description, inputSchema } of tools) assert.ok(/^[a-z_]+$/.test(name) && description && inputSchema.type === "object", name);

  assert.equal((await a.ask("nope")).error.code, -32601);
  assert.equal((await a.ask("tools/call", { name: "constructor", arguments: {} })).error.code, -32602);
  a.raw("not json");
  a.raw("[]");
  await a.ask("ping");
  assert.deepEqual(a.stray.map(({ id, error }) => [id, error.code]), [[null, -32700], [null, -32600]]);
  a.end();
  assert.equal(await a.exit, 0);
  assert.equal(a.errors(), "");
});

test("project: create, read, change and copy components, with the files the CLI writes", async () => {
  const p = project(), a = agent(p.dir);
  assert.match((await a.call("get_design", { target: "project" })).text, /No bambiui\.json/);
  assert.ok((await a.call("update_design", { target: "project", changes: { foundation: { shape: { md: 2 } } } })).failed);
  assert.ok(!p.has("bambiui.json"), "changing never sets a project up");
  assert.match((await a.call("create_design", { target: "project", from: "defaults" })).text, /created {2}src\/bambiui\.css/);

  const changes = { foundation: { color: { source: "#0f8a6d" } }, components: { button: { radius: "full", height: 44 } } };
  const { text } = await a.call("update_design", { target: "project", changes });
  assert.match(text, /button\.radius: shape\.sm → full[\s\S]*updated {2}src\/bambiui\.css/);
  assert.ok(p.read("src/bambiui.css").endsWith(files(patch(create(), changes).design).css), "same bytes as the studio's bambiui.css");
  const kept = p.read("bambiui.json");
  const refused = await a.call("update_design", { target: "project", changes: { components: { button: { height: 45, bg: "red" } } } });
  assert.deepEqual([refused.failed, p.read("bambiui.json")], [true, kept], "all or nothing");
  assert.match(refused.text, /components\.button\.bg/);
  assert.match((await a.call("update_design", { target: "project", changes })).text, /Nothing changed/);

  const button = await a.call("get_component", { target: "project", ids: ["button"], example: true });
  assert.match(button.text, /height: 44 \(size, 24 to 64px, default 40\)/);
  assert.match(button.text, /bg: color\.primary \(color, light #[0-9a-f]{6}, dark #[0-9a-f]{6}\)/);
  assert.match(button.text, /Allowed values by type[\s\S]*shape\.sm/);
  assert.match(button.text, /export function|export const/);
  assert.match((await a.call("get_design", { target: "project" })).text, /"source":"#0f8a6d"[\s\S]*button: \{"radius":"full","height":44\}/);
  assert.match((await a.call("add_components", { ids: ["button"] })).text, /created {2}src\/components\/bui\/button\.tsx/);
  assert.match((await a.call("update_design", { target: "project", changes: { components: { button: { text: "#808080", bg: "#808080" } } } })).text, /button\.text on button\.bg in light mode: #808080 on #808080 is 1\.00:1/);

  for (const [name, args] of [["get_component", { target: "project", ids: ["nope"] }], ["get_component", { target: "project" }], ["get_design", {}], ["create_design", { target: "project", from: "bui1_zz" }], ["add_components", { ids: ["../x"] }]]) assert.ok((await a.call(name, args)).failed, name);
  const outside = agent(project(false).dir);
  assert.match((await outside.call("create_design", { target: "project", from: "defaults" })).text, /No package\.json[\s\S]*--cwd/);
});

test("project: every tool that writes refuses a link to the outside, and writes nothing", async () => {
  const everything = dir => Object.fromEntries(readdirSync(dir, { recursive: true, withFileTypes: true }).filter(entry => entry.isFile()).map(entry => [join(entry.parentPath, entry.name), readFileSync(join(entry.parentPath, entry.name), "utf8")]));
  // The folder becomes a junction on Windows and a plain link elsewhere.
  for (const [name, args, folder, setup] of [
    ["create_design", { target: "project", from: "defaults" }, "src", false],
    ["update_design", { target: "project", changes: { components: { button: { height: 44 } } } }, "src", true],
    ["add_components", { ids: ["button"] }, "src/components", true],
  ]) {
    const p = project(), outside = join(work, `outside-${name}`), a = agent(p.dir);
    mkdirSync(outside);
    if (setup) assert.ok(!(await a.call("create_design", { target: "project", from: "defaults" })).failed);
    rmSync(join(p.dir, folder), { recursive: true, force: true });
    symlinkSync(outside, join(p.dir, folder), "junction");
    const before = everything(p.dir), { failed, text } = await a.call(name, args);
    assert.deepEqual([readdirSync(outside), everything(p.dir)], [[], before], `${name} wrote something: ${text}`);
    assert.ok(failed && text.includes(realpathSync.native(outside)) && text.includes("--cwd") && !text.includes("\n"), `${name}: ${text}`);
  }
});

test("studio: reads, changes, creates and copies through the tab, and never falls back to the project", async () => {
  const p = project(), a = agent(p.dir);
  assert.match((await a.call("get_design", { target: "studio" })).text, /connect_studio/);
  const t = await tab(a);
  await t.start();
  assert.match((await a.call("connect_studio")).text, /Connected\. “Mine”/);
  assert.match((await a.call("update_design", { target: "studio", changes: { components: { card: { padding: 28 } } } })).text, /Changed in “Mine”\n {2}card\.padding: .+ → 28/);
  assert.equal(t.state.design.components.card.padding, 28);
  const refused = await a.call("update_design", { target: "studio", changes: { components: { card: { padding: "x" } } } });
  assert.ok(refused.failed && refused.text.includes("components.card.padding"), refused.text);
  const both = await Promise.all([1, 2, 3].map(n => a.call("update_design", { target: "studio", changes: { components: { badge: { height: 20 + n } } } })));
  assert.ok(both.every(({ failed }) => !failed), JSON.stringify(both));
  assert.equal(t.state.design.components.badge.height, 23, "in the order they were asked");

  assert.ok(!p.has("bambiui.json"));
  await a.call("create_design", { target: "project", from: "studio" });
  assert.equal(JSON.parse(p.read("bambiui.json")).components.card.padding, 28);
  assert.match((await a.call("create_design", { target: "studio", from: "defaults", name: "Calm" })).text, /Created “Calm”/);
  assert.deepEqual(t.state.design, create());

  t.stop();
  await t.state.loop;
  await new Promise(done => setTimeout(done, 4300));
  const kept = p.read("bambiui.json"), lost = await a.call("update_design", { target: "studio", changes: { foundation: { shape: { md: 1 } } } });
  assert.ok(lost.failed && /connect_studio/.test(lost.text), "a closed tab is an error");
  assert.equal(p.read("bambiui.json"), kept);
  a.end();
  assert.equal(await a.exit, 0, "the server stops with its input");
});

test("project: calls sent together run in the order they arrived, the copy from the studio too", async () => {
  const p = project(), a = agent(p.dir), t = await tab(a, { design: patch(create(), { components: { card: { padding: 28 } } }).design });
  await t.start();
  const height = n => ({ target: "project", changes: { components: { button: { height: n } } } });
  for (let round = 0; round < 5; round++) {
    const all = await Promise.all([a.call("create_design", { target: "project", from: "studio" }), a.call("update_design", height(50 + round)), a.call("add_components", { ids: ["button"] }), a.call("get_design", { target: "project" })]);
    assert.ok(all.every(({ failed }) => !failed), JSON.stringify(all));
    const { components } = JSON.parse(p.read("bambiui.json"));
    assert.deepEqual([components.card, components.button], [{ padding: 28 }, { height: 50 + round }]);
    assert.ok(all[3].text.includes(`"height":${50 + round}`), "a read comes after the changes before it");
  }
  assert.ok(!p.has("bambiui.json.lock"));
});

test("project: a CLI beside a server that keeps changing the design loses nothing, in 50 runs", async () => {
  const p = project(), a = agent(p.dir), names = list.map(({ id }) => id).filter(id => id !== "button").slice(0, 50);
  await a.call("create_design", { target: "project", from: "defaults" });
  writeFileSync(join(p.dir, "bambiui.json"), JSON.stringify({ ...JSON.parse(p.read("bambiui.json")), include: ["button"] }));
  let running = true, height = 40;
  const problems = [];
  const server = (async () => {
    for (let n = 0; running; n++) {
      const next = 30 + n % 30, { failed, text } = await a.call("update_design", { target: "project", changes: { components: { button: { height: next } } } });
      if (failed) problems.push(text); else height = next;
      const { include, components } = JSON.parse(p.read("bambiui.json"));
      if (!include || components.button?.height !== height) problems.push(`the change to ${height} is lost`);
    }
  })();
  const added = [];
  for (const name of names) {
    try { await promisify(execFile)(process.execPath, [bin, "add", name], { cwd: p.dir }); added.push(name); } catch (error) {
      if (error.code !== 1 || p.has(`src/components/bui/${name}.tsx`)) problems.push(`${name}: ${error.stderr}`);
    }
  }
  running = false;
  await server;
  const { include, components } = JSON.parse(p.read("bambiui.json")), css = p.read("src/bambiui.css");
  assert.deepEqual(problems, []);
  assert.deepEqual(added.filter(name => !include.includes(name)), []);
  assert.ok(added.length > 40, `${added.length} of 50 worked`);
  assert.equal(components.button.height, height);
  assert.ok(css.endsWith(files(decode(p.read("bambiui.json"))).css), "the CSS is that of the configuration");
});

test("studio: only the studio's origin with the key is answered", async () => {
  const a = agent(project().dir), t = await tab(a);
  assert.equal((await t.post({ hello: true }, { Origin: "https://evil.test" })).status, 403);
  assert.equal((await t.post({ hello: true }, { Authorization: "Bearer nope" })).status, 401);
  assert.equal((await t.post({})).status, 409, "no hello");
  assert.equal((await fetch(`http://127.0.0.1:${t.port}/`)).status, 403);
  assert.equal((await fetch(`http://127.0.0.1:${t.port}/`, { method: "POST", headers: { Origin: studio, Authorization: "x" }, body: "x".repeat(10) })).status, 401);
  const preflight = await fetch(`http://127.0.0.1:${t.port}/`, { method: "OPTIONS", headers: { Origin: studio, "Access-Control-Request-Method": "POST" } });
  assert.deepEqual([preflight.status, preflight.headers.get("access-control-allow-origin"), preflight.headers.get("access-control-allow-headers")], [204, studio, "authorization, content-type"]);
  assert.match((await a.call("get_design", { target: "studio" })).text, /No studio tab/, "none of these connected");

  // The newest tab takes over, and the one before is told.
  await t.start();
  const replaced = t.state.loop;
  assert.equal((await t.post({ tab: "newer", hello: true })).status, 204);
  await replaced;
  assert.equal(t.state.status, 409);
});

test("the catalog and the starters have no low contrast to report", () => {
  for (const design of [create(), ...starters.map(starter => starter.design())]) assert.deepEqual(lowContrast(design), []);
  assert.equal(list.length, 52);
});
