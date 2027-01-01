/* Builds the CLI and talks to `bambiui mcp` over its streams, as an agent, and to its local server, as a studio tab. Families whose component is not built yet have a stand-in here: see repository.mjs. */
import assert from "node:assert/strict";
import { execFile, spawn } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createInterface } from "node:readline";
import { after, before, test } from "node:test";
import { promisify } from "node:util";
import { create, decode, encode, files, list, patch } from "../app/token-studio/core.ts";
import { largest } from "../app/token-studio/fixtures/largest.mjs";
import { starters } from "../app/token-studio/starters.ts";
import { closure, exportsOf, packages } from "../app/token-studio/sources.ts";
import { lowContrast } from "./mcp.ts";
import { repository, root } from "./repository.mjs";

const work = realpathSync.native(mkdtempSync(join(tmpdir(), "bambiui-mcp-"))), bin = join(work, "bambiui.mjs"), copy = repository(join(work, "repository"));
const studio = "https://studio.test", children = new Set();
let count = 0;
/** What the CLI in these tests delivers, by path. */
let sources;
before(() => {
  copy.complete();
  copy.build(bin);
  sources = copy.sources();
});
// Windows keeps the folder that a process runs in until the process has ended.
after(async () => { await Promise.all([...children].map(child => new Promise(done => { child.once("exit", done); child.kill(); }))); rmSync(work, { recursive: true, force: true, maxRetries: 10 }); });

function project(setup = true) {
  const dir = join(work, `p${count++}`);
  mkdirSync(join(dir, "src"), { recursive: true });
  if (setup) writeFileSync(join(dir, "package.json"), "{}");
  return { dir, read: path => readFileSync(join(dir, path), "utf8"), has: path => existsSync(join(dir, path)) };
}
function agent(dir, cli = bin) {
  const child = spawn(process.execPath, [cli, "mcp", "--no-open", "--studio", studio], { cwd: dir, stdio: ["pipe", "pipe", "pipe"] });
  children.add(child);
  const waiting = new Map(), stray = [], printed = [];
  let id = 0, errors = "";
  child.stderr.on("data", chunk => { errors += chunk; });
  createInterface({ input: child.stdout }).on("line", line => {
    printed.push(line);
    const message = JSON.parse(line), done = waiting.get(message.id);
    if (done) { waiting.delete(message.id); done(message); } else stray.push(message);
  });
  const raw = text => child.stdin.write(text + "\n");
  const ask = (method, params) => new Promise(done => { waiting.set(++id, done); raw(JSON.stringify({ jsonrpc: "2.0", id, method, params })); });
  /** Cancels a request, the one made last unless `requestId` says which. It then gets no answer. */
  const cancel = (requestId = id) => raw(JSON.stringify({ jsonrpc: "2.0", method: "notifications/cancelled", params: { requestId } }));
  const latest = new Map();
  const call = async (name, args = {}) => { latest.set(name, id + 1); const { result, error } = await ask("tools/call", { name, arguments: args }); assert.ok(result, JSON.stringify(error)); return { text: result.content[0].text, failed: result.isError }; };
  const exit = new Promise(done => child.on("exit", code => { children.delete(child); done(code); }));
  return { ask, call, cancel, last: name => latest.get(name), raw, stray, printed, exit, end: () => child.stdin.end(), errors: () => errors };
}
/** A tab that is busy or asleep: the test decides when it takes a command, with `next`, and when it is done with one, with `finish`. Both give the command after it. */
async function busyTab(a) {
  const t = await tab(a), ran = [];
  const ask = body => t.post(body).then(response => response.status === 200 ? response.json() : undefined, () => undefined);
  await t.post({ hello: true });
  const finish = ({ id, command }) => { ran.push(command.name ?? command.type); return ask({ done: { id, reply: { name: "Mine", code: encode(create()), system: "mine" } } }); };
  return { ran, finish, next: () => ask({}), stop: t.stop };
}
/** A studio tab: says hello, then holds a request open and answers each command from a design of its own. `link` is another tab's, to connect to the same server. Without `ids` it is a studio from before 0.5.1. */
async function tab(a, { origin = studio, design = create(), link, ids = true } = {}) {
  const [port, key] = link ?? /https:\/\/studio\.test\/studio#agent=(\d+)\.([\w-]+)/.exec((await a.call("connect_studio")).text).slice(1);
  const stop = new AbortController(), id = Math.random().toString(36), state = { design, id: "mine", name: "Mine", status: 0 }, copies = new Map();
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
          if (ids && command.system !== undefined && ![command.system, copies.get(command.system)].includes(state.id)) throw new Error(`“${state.name}” is open`);
          if (command.type === "patch") {
            ({ design: state.design, changed } = patch(state.design, command.changes));
            if (state.id.startsWith("starter-")) { copies.set(state.id, `copy-${copies.size}`); Object.assign(state, { id: copies.get(state.id), name: `${state.name} copy` }); }
          }
          if (command.type === "create") Object.assign(state, { design: decode(command.code), id: command.name ?? "birch", name: command.name ?? "Birch" });
          done = { id, reply: { name: state.name, code: encode(state.design), changed, ...(ids && { system: state.id }), unsaved: state.unsaved } };
        } catch (error) { done = { id, error: error.message }; }
      }
    };
    state.loop = loop().catch(() => {});
  };
  /** The user opens another system. */
  const open = name => Object.assign(state, { id: name.toLowerCase(), name, design: create() });
  return { state, post, start, open, copies, port, link: [port, key], stop: () => stop.abort() };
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
  assert.equal((await a.call("get_design", { target: "project" })).text, `No bambiui.json here. Run "npx bambiui init --cwd ${p.dir.replaceAll("\\", "/")}" first.`);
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
  assert.ok(button.text.includes(sources["examples/button.tsx"]));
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
    ["add_components", { ids: ["button"], examples: true }, "src/components/bui/examples", true],
  ]) {
    const p = project(), outside = join(work, `outside-${count}`), a = agent(p.dir);
    mkdirSync(outside);
    if (setup) assert.ok(!(await a.call("create_design", { target: "project", from: "defaults" })).failed);
    rmSync(join(p.dir, folder), { recursive: true, force: true });
    mkdirSync(join(p.dir, folder, ".."), { recursive: true });
    symlinkSync(outside, join(p.dir, folder), "junction");
    const before = everything(p.dir), { failed, text } = await a.call(name, args);
    assert.deepEqual([readdirSync(outside), everything(p.dir)], [[], before], `${name} wrote something: ${text}`);
    assert.ok(failed && text.includes(realpathSync.native(outside)) && text.includes("--cwd") && !text.includes("\n"), `${name}: ${text}`);
  }
});

/** A project that is set up, with these files in its components folder. */
async function readyWith(files = {}, cli) {
  const p = project(), a = agent(p.dir, cli), ui = "src/components/bui", all = () => Object.fromEntries(readdirSync(p.dir, { recursive: true, withFileTypes: true }).filter(entry => entry.isFile()).map(entry => { const path = join(entry.parentPath, entry.name); return [path.slice(p.dir.length + 1).replaceAll("\\", "/"), readFileSync(path, "utf8")]; }));
  assert.ok(!(await a.call("create_design", { target: "project", from: "defaults" })).failed);
  mkdirSync(join(p.dir, ui, "examples"), { recursive: true });
  for (const [path, text] of Object.entries(files)) writeFileSync(join(p.dir, ui, path), text);
  return { p, a, ui, all, installed: () => Object.fromEntries(Object.entries(all()).filter(([path]) => path.startsWith(`${ui}/`)).map(([path, text]) => [path.slice(ui.length + 1), text])) };
}

test("project: get_component gives exports, source, imports and example apart, and add_components installs those same bytes", async () => {
  const { p, a, installed } = await readyWith(), ask = async (ids, extra) => (await a.call("get_component", { target: "project", ids, ...extra })).text;
  const plain = await ask(["field"]), source = await ask(["field"], { source: true }), example = await ask(["field"], { example: true }), both = await ask(["field", "table"], { source: true, example: true });
  const head = `\nExports of field.tsx: ${exportsOf(sources["field.tsx"]).join(", ")}\n`;
  const text = `\n\nSource, field.tsx:\n${sources["field.tsx"]}\nFiles it imports, which add_components installs too: cx.ts, input.tsx\nPackages it imports: ${packages(sources, ["field.tsx"]).join(", ")}`, shown = `\n\nExample, examples/field.tsx:\n${sources["examples/field.tsx"]}\nFiles the example imports, `;
  assert.deepEqual([plain, source, example].map(answer => [answer.includes(head), answer.includes(text), answer.includes(shown), answer.includes("\nSource, "), answer.includes("\nExample, ")]), [[true, false, false, false, false], [true, true, false, true, false], [true, false, true, false, true]], source);
  assert.ok(both.includes(`${text}${shown}`) && both.includes(`\n\nExample, examples/table.tsx:\n${sources["examples/table.tsx"]}`));
  for (const examples of [undefined, false, "true"]) assert.ok(!(await a.call("add_components", { ids: ["field"], examples })).failed);
  assert.deepEqual(installed(), Object.fromEntries(["cx.ts", "field.tsx", "input.tsx"].map(path => [path, sources[path]])));
  const { text: added } = await a.call("add_components", { ids: ["field", "table"], examples: true }), wanted = closure(sources, ["field.tsx", "examples/field.tsx", "table.tsx", "examples/table.tsx"]);
  assert.deepEqual(installed(), Object.fromEntries(wanted.map(path => [path, sources[path]])));
  assert.match(added, /@tanstack\/react-table@\^9/);
  assert.deepEqual(JSON.parse(p.read("bambiui.json")).include.toSorted(), list.map(({ id }) => id).toSorted(), "a new design has every family, and nothing left the list");
});

test("project: get_component names the files of a component and those of its example apart, for each family exactly those that add_components installs, and their packages", async () => {
  const names = text => text.split(/, (?:and through them )?|^none$/).filter(Boolean);
  /** What the answer says of the component and of its example. */
  const ask = async (a, id, extra) => {
    const { text, failed } = await a.call("get_component", { target: "project", ids: [id], ...extra }), line = start => text.split("\n").filter(one => one.startsWith(start)).map(one => one.slice(start.length));
    assert.ok(!failed, text);
    return { source: line("Files it imports, which add_components installs too: "), example: line("Files the example imports, which add_components installs with examples: true: "), more: line("Of these, the component itself does not need: "), packages: [line("Packages it imports: "), line("Packages that the example and all files it needs import: ")] };
  };
  // Four projects at the same time, each with every fourth family.
  await Promise.all([0, 1, 2, 3].map(async lane => {
    const { p, a, ui, installed } = await readyWith(), told = (id, extra) => ask(a, id, extra);
    if (!lane) assert.deepEqual(await told("dialog", { source: true, example: true }), { source: ["cx.ts"], example: ["button.tsx, dialog.tsx, and through them cx.ts"], more: ["button.tsx"], packages: [["@base-ui/react, react"], ["@base-ui/react, react"]] });
    for (const { id } of list.filter((_, i) => i % 4 === lane)) {
      const file = `${id}.tsx`, both = await told(id, { source: true, example: true });
      assert.deepEqual(await told(id), { source: [], example: [], more: [], packages: [[], []] }, id);
      assert.deepEqual(await told(id, { source: true }), { ...both, example: [], more: [], packages: [both.packages[0], []] }, `${id}: the source alone`);
      assert.deepEqual(await told(id, { example: true }), { ...both, source: [], packages: [[], both.packages[1]] }, `${id}: the example alone`);
      const own = names(both.source[0]), used = names(both.example[0]), write = async examples => {
        rmSync(join(p.dir, ui), { recursive: true, force: true });
        const { text, failed } = await a.call("add_components", { ids: [id], examples }), files = Object.keys(installed()).toSorted();
        // The example of a stand-in does not import it, so there both lines together say what is needed.
        const needed = [...new Set((examples && !used.includes(file) ? both.packages.flat() : both.packages[+examples]).flatMap(names))].toSorted();
        assert.ok(!failed, text);
        assert.deepEqual(needed, packages(sources, files), `${id}: the packages of all files that were written`);
        // `add` leaves React out, which the project has, and names Base UI for every family.
        assert.deepEqual([...new Set(["@base-ui/react", ...needed])].filter(name => name !== "react").toSorted(), [...text.matchAll(/"(@?[^"@\s]+)@\^/g)].map(([, name]) => name).toSorted(), `${id}: the packages that add names`);
        return files;
      };
      const alone = await write(false), all = await write(true);
      assert.deepEqual([file, ...own].toSorted(), alone, `${id}: the files of the component`);
      assert.deepEqual([...new Set([file, `examples/${file}`, ...own, ...used])].toSorted(), all, `${id}: the files of both`);
      assert.deepEqual(names(both.more[0]).toSorted(), all.filter(path => !alone.includes(path) && path !== `examples/${file}`), `${id}: only for the example`);
      if (used.includes(file)) assert.deepEqual([`examples/${file}`, ...used].toSorted(), all, `${id}: the example names all that it needs`);
    }
  }));
});

test("project: for all 52 families, the source, the example and the installed files are the bytes of the repository", async () => {
  const { a, installed } = await readyWith(), ids = list.map(({ id }) => id), folder = join(root, "app/token-studio/components"), file = path => readFileSync(join(folder, path), "utf8");
  const { text } = await a.call("get_component", { target: "project", ids, source: true, example: true });
  for (const id of ids) for (const [what, path] of [["Source", `${id}.tsx`], ["Example", `examples/${id}.tsx`]]) assert.ok(text.includes(`\n${what}, ${path}:\n${file(path)}\n`), path);
  assert.ok(!(await a.call("add_components", { ids, examples: true })).failed);
  const all = readdirSync(folder, { recursive: true }).map(path => path.replaceAll("\\", "/")).filter(path => /\.tsx?$/.test(path));
  assert.deepEqual(installed(), Object.fromEntries(all.map(path => [path, file(path)])));
});

test("project: add_components never replaces a file that is different, and its refusals write nothing", async () => {
  const same = path => sources[path].replaceAll("\n", "\r\n"), every = 'import { cx } from "./cx";\nexport const Input = cx;\n', none = "export const Mine = 1;\n";
  const named = path => `Nothing was written. These files exist and hold something else:\n  src/components/bui/${path}  not written by this version of bambiui\n`;
  for (const [name, ids, path, text, expected, examples] of [
    ["named, same text", ["input"], "input.tsx", same("input.tsx"), "unchanged  src/components/bui/input.tsx\n"],
    ["only needed, same text", ["field"], "input.tsx", same("input.tsx"), "unchanged  src/components/bui/input.tsx\n"],
    ["named, different with every export", ["input"], "input.tsx", every, named("input.tsx")],
    ["only needed, different with every export", ["field"], "input.tsx", every, "kept  src/components/bui/input.tsx  (yours differs; only its exports were checked: Input)\n"],
    ["named, different without an export", ["input"], "input.tsx", none, named("input.tsx")],
    ["only needed, different without an export", ["field"], "input.tsx", none, "Nothing was written. These files are yours and lack what the new files import from them:\n  src/components/bui/input.tsx  lacks Input; not written by this version of bambiui\n"],
    ["only needed, exports that cannot be told", ["field"], "input.tsx", 'export * from "./mine";\n', "kept  src/components/bui/input.tsx  (yours differs; its exports cannot be told from its text, so nothing was checked)\n"],
    ["a different example", ["input"], "examples/input.tsx", none, named("examples/input.tsx"), true],
  ]) {
    const { a, all, ui } = await readyWith({ [path]: text }), before = all(), answer = await a.call("add_components", { ids, examples });
    assert.ok(answer.text.includes(expected), `${name}: ${answer.text}`);
    assert.equal(all()[`${ui}/${path}`], text, name);
    assert.equal(answer.failed, expected.startsWith("Nothing"), name);
    if (answer.failed) assert.deepEqual(all(), before, name);
  }
});

test("project: a family without a component is told by get_component and refused by add_components, and cx is no family", async () => {
  const out = join(work, "partial.mjs"), partial = repository(join(work, "partial"));
  partial.plain();
  partial.without(["avatar", "tabs"]);
  writeFileSync(partial.path("button.tsx"), `export * from "./cx";\n/* ${"-".repeat(200)} */\n`);
  partial.build(out);
  const { a, all } = await readyWith({}, out), before = all(), told = (await a.call("get_component", { target: "project", ids: ["avatar"], source: true, example: true })).text;
  assert.ok(told.includes("\nFiles the example imports: none\n") && !told.includes("which add_components installs") && !told.includes("\nOf these, "), told);
  assert.ok(told.includes("\nThis version of bambiui has no component to install for it yet.") && !told.includes("\nSource, ") && !told.includes("Exports of"), told);
  const refused = await a.call("add_components", { ids: ["button", "avatar", "tabs"] });
  assert.deepEqual([refused.failed, refused.text.trim(), all()], [true, "Nothing was written. This version of bambiui has no component yet for: avatar, tabs.", before]);
  assert.match((await a.call("get_component", { target: "project", ids: ["button"] })).text, /\nExports of button\.tsx: unknown\n/);
  for (const ids of [["cx"], ["button", "cx"]]) for (const name of ["add_components", "get_component"]) assert.ok((await a.call(name, { target: "project", ids })).failed, name);
  assert.ok(!/\bcx\b/.test((await a.call("list_components")).text));
  assert.deepEqual(all(), before);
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

test("studio: the largest design is read, changed and copied both ways", async () => {
  const p = project(), a = agent(p.dir), big = largest(), t = await tab(a, { design: big });
  const ok = async (name, args) => { const { text, failed } = await a.call(name, args); assert.ok(!failed, `${name} ${args?.target ?? ""}: ${text.slice(0, 200)}`); return text; };
  await t.start();
  assert.match(await ok("connect_studio"), /Connected\. “Mine”/);
  await ok("get_design", { target: "studio" });
  await ok("get_component", { target: "studio", ids: ["button"] });
  assert.match(await ok("update_design", { target: "studio", changes: { components: { button: { height: 41.5 } } } }), /button\.height: .+ → 41\.5/);
  const changed = structuredClone(big);
  changed.components.button.height = 41.5;
  assert.deepEqual(t.state.design, changed);
  await ok("create_design", { target: "project", from: "studio" });
  assert.deepEqual(JSON.parse(p.read("bambiui.json")).components, changed.components);
  await ok("create_design", { target: "studio", from: encode(big), name: "From a code" });
  assert.deepEqual(t.state.design, big);
  await ok("create_design", { target: "studio", from: "project", name: "From the project" });
  assert.deepEqual(t.state.design, changed);
  await ok("create_design", { target: "project", from: encode(big) });
  assert.deepEqual(JSON.parse(p.read("bambiui.json")).components, big.components);
  t.stop();
  a.end();
  assert.equal(await a.exit, 0);
});

test("studio: the answer says when the browser could not save the change, and nothing when the studio does not tell", async () => {
  const a = agent(project().dir), t = await tab(a), set = n => a.call("update_design", { target: "studio", changes: { components: { badge: { height: n } } } });
  await t.start();
  await a.call("get_design", { target: "studio" });
  for (const unsaved of [undefined, false, "yes"]) { // undefined: a studio from before this field
    t.state.unsaved = unsaved;
    for (const { text, failed } of [await set(30), await set(31), await a.call("create_design", { target: "studio", from: "defaults", name: "Calm" })]) assert.ok(!failed && !/not saved/i.test(text), text);
  }
  t.state.unsaved = true;
  assert.match((await set(32)).text, /Changed in “Calm”\n.+\n\nNot saved: .*“Calm” as it is now is lost/);
  assert.match((await set(32)).text, /Nothing changed: .*\n\nNot saved/, "also when it tries again");
  assert.match((await a.call("create_design", { target: "studio", from: "defaults", name: "Dune" })).text, /^Created “Dune” in the studio and opened it\. Undo does not remove it.*\n\nNot saved: .*“Dune” as it is now is lost/);
  t.stop();
  a.end();
  await a.exit;
});

test("project: calls sent together run in the order they arrived, the copy from the studio too", async () => {
  const p = project(), a = agent(p.dir), t = await tab(a, { design: patch(create(), { components: { card: { padding: 28 } } }).design });
  await t.start();
  await a.call("get_design", { target: "studio" });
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

test("answers have the same text as before, without a raw control character on the output, and name old packages", async () => {
  const p = project(), a = agent(p.dir), name = "a\u009b2K\u202eb\u007f";
  writeFileSync(join(p.dir, "package.json"), JSON.stringify({ dependencies: { tailwindcss: "next" } }));
  const made = (await a.call("create_design", { target: "project", from: "defaults" })).text, commands = made.match(/npx bambiui .+/g);
  assert.ok(commands.length === 2 && commands.every(line => line.includes(" --cwd ") && line.includes(p.dir.split(/[\\/]/).at(-1))), made);
  writeFileSync(join(p.dir, "package.json"), JSON.stringify({ dependencies: { "@base-ui/react": "1.0.0", "@tanstack/react-table": name } }));
  const { text, failed } = await a.call("add_components", { ids: ["table"], examples: true });
  assert.ok(!failed && text.includes('asks for "a\\u009b2K\\u202eb\\u007f"'), text);
  assert.match(text, /@base-ui\/react: found 1\.0\.0, older than tested[^]*Update it, in /);
  const t = await tab(a);
  t.state.name = name;
  await t.start();
  assert.ok((await a.call("get_design", { target: "studio" })).text.includes(`“${name}”`), "a client reads the name as it is");
  t.stop();
  assert.doesNotMatch(a.printed.join(""), /[\p{Cc}\u202a-\u202e]/u);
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

const height = n => ({ target: "studio", changes: { components: { button: { height: n } } } });
test("studio: after the user opened another system, a change is refused until the agent reads again", async () => {
  const a = agent(project().dir), t = await tab(a);
  await t.start();
  t.open("Beta");
  assert.match((await a.call("get_design", { target: "studio" })).text, /^“Beta” in the studio\n/);
  t.open("Alpha");
  for (const n of [60, 60]) {
    const { failed, text } = await a.call("update_design", height(n));
    assert.deepEqual(t.state.design.components, {}, "Alpha is unchanged");
    assert.ok(failed && text.includes("“Alpha”"), text);
  }
  assert.match((await a.call("get_component", { target: "studio", ids: ["button"] })).text, /^“Alpha” in the studio\n/, "also a read, so it names the system");
  assert.match((await a.call("update_design", height(60))).text, /Changed in “Alpha”/);

  // A new system only adds, so it needs no read, and the agent can go on with it.
  t.open("Beta");
  assert.match((await a.call("create_design", { target: "studio", from: "studio", name: "Gamma" })).text, /Created “Gamma” in the studio, a copy of “Beta”/);
  assert.match((await a.call("update_design", height(48))).text, /Changed in “Gamma”/);
});

test("studio: after the user opened another system, a copy to the project is refused until the agent reads again", async () => {
  const p = project(), a = agent(p.dir), t = await tab(a), copy = () => a.call("create_design", { target: "project", from: "studio" });
  await t.start();
  t.open("Beta");
  await a.call("get_design", { target: "studio" });
  assert.ok(!(await copy()).failed);
  const files = () => ["bambiui.json", "src/bambiui.css"].map(p.read), kept = files();
  t.open("Alpha");
  t.state.design.components.button = { height: 60 };
  for (const answer of [await copy(), await copy()]) {
    assert.deepEqual(files(), kept, "the project still has Beta");
    assert.ok(answer.failed && answer.text.includes("“Alpha”"), answer.text);
  }
  await a.call("get_design", { target: "studio" });
  assert.match((await copy()).text, /^Copied “Alpha” from the studio\./);
  assert.equal(JSON.parse(p.read("bambiui.json")).components.button.height, 60);
});

test("studio: nothing is changed or copied before the first read, and each tab has to be read anew", async () => {
  const p = project(), a = agent(p.dir), t = await tab(a);
  const refused = async (state, text) => {
    for (const [name, args] of [["update_design", height(60)], ["create_design", { target: "project", from: "studio" }]]) {
      const answer = await a.call(name, args);
      assert.deepEqual([state.design.components, p.has("bambiui.json")], [{}, false]);
      assert.ok(answer.failed && text.test(answer.text), answer.text);
    }
  };
  await t.start();
  await refused(t.state, /read the open design system first, with get_design/);
  await a.call("get_design", { target: "studio" });
  const next = await tab(a, { link: t.link });
  await next.start();
  await refused(next.state, /read the open design system first, with get_design/);

  // A studio from before 0.5.1 can't say which system is open. Reading and creating still work there.
  const old = await tab(a, { link: t.link, ids: false });
  await a.call("get_design", { target: "studio" });
  await old.start();
  await refused(old.state, /read the open design system first/);
  assert.match((await a.call("get_design", { target: "studio" })).text, /“Mine”/);
  await refused(old.state, /reload the tab/);
  assert.match((await a.call("create_design", { target: "studio", from: "defaults", name: "Calm" })).text, /Created “Calm”/);
  await refused(old.state, /reload the tab/);
});

test("studio: a studio from before 0.5.1, connected first, gets no change and no copy", async () => {
  const p = project(), a = agent(p.dir), t = await tab(a, { ids: false });
  await t.start();
  assert.match((await a.call("connect_studio")).text, /Connected/);
  const answers = [await a.call("update_design", height(60)), await a.call("create_design", { target: "project", from: "studio" })];
  assert.deepEqual([t.state.design.components, p.has("bambiui.json")], [{}, false]);
  for (const { failed, text } of answers) assert.ok(failed && /reload the tab/.test(text), text);
});

test("studio: changes sent together after one read of a starter reach one copy", async () => {
  const a = agent(project().dir), t = await tab(a);
  await t.start();
  t.open("Starter-fawn");
  await a.call("get_design", { target: "studio" });
  const answers = await Promise.all([["button", 50], ["badge", 21], ["kbd", 22]].map(([id, n]) => a.call("update_design", { target: "studio", changes: { components: { [id]: { height: n } } } })));
  assert.deepEqual(answers.map(({ failed }) => failed), [false, false, false], JSON.stringify(answers));
  assert.deepEqual([t.copies.size, t.state.design.components], [1, { button: { height: 50 }, badge: { height: 21 }, kbd: { height: 22 } }]);
  assert.ok(!(await a.call("update_design", height(52))).failed, "the agent was told of the copy");
});

test("studio: a change to a starter counts as told of its copy, so reopening the starter needs a new read", async () => {
  const a = agent(project().dir), t = await tab(a);
  await t.start();
  t.open("Starter-fawn");
  await a.call("get_design", { target: "studio" });
  assert.match((await a.call("update_design", height(50))).text, /Changed in “Starter-fawn copy”/);
  t.open("Starter-fawn");
  const { failed, text } = await a.call("update_design", height(60));
  assert.deepEqual([t.copies.size, t.state.design.components], [1, {}], "no second copy, and the starter is unchanged");
  assert.ok(failed && text.includes("“Starter-fawn”"), text);
});

test("studio: a takeover fails sent and queued commands, and the new tab runs neither", async () => {
  const a = agent(project().dir), first = await tab(a), second = await tab(a, { link: first.link });
  await first.post({ hello: true });
  const poll = first.post({}), calls = ["Sent", "Queued"].map(name => a.call("create_design", { target: "studio", from: "defaults", name }));
  assert.equal((await (await poll).json()).command.name, "Sent");
  await a.ask("ping");
  await second.start();
  const [sent, queued] = await Promise.all(calls);
  assert.equal(second.state.name, "Mine", "the queued command did not run in the new tab");
  assert.deepEqual([sent.failed, queued.failed], [true, true]);
  assert.match(sent.text, /took over\. Check with get_design/);
  assert.match(queued.text, /took over before this was sent/);
});

test("studio: a cancelled call that is still queued does nothing, and the calls around it run", async () => {
  const a = agent(project().dir), t = await busyTab(a), named = name => a.call("create_design", { target: "studio", from: "defaults", name });
  const poll = t.next(), kept = named("Kept"), sent = await poll;
  for (const name of ["Cancelled", "Cancelled too"]) { named(name); a.cancel(); }
  a.call("create_design", { target: "studio", from: "studio", name: "Copy" });
  a.cancel();
  const last = named("Last");
  await a.ask("ping");
  const rest = (async () => { for (let message = sent; message;) message = await t.finish(message); })();
  assert.deepEqual([(await kept).failed, (await last).failed], [false, false]);
  assert.deepEqual(t.ran, ["Kept", "Last"]);
  assert.deepEqual(a.stray, [], "a cancelled call gets no answer");
  t.stop();
  await rest;
});

test("studio: a cancelled copy to the project writes no file, also when the studio was already asked", async () => {
  const p = project(), a = agent(p.dir), t = await busyTab(a), first = t.next();
  const told = a.call("get_design", { target: "studio" }), second = t.finish(await first);
  await told;
  a.call("create_design", { target: "project", from: "studio" });
  const read = await second;
  a.cancel();
  await a.ask("ping");
  t.finish(read);
  await new Promise(done => setTimeout(done, 300));
  assert.ok(!p.has("bambiui.json"));
  assert.deepEqual(a.stray, []);
  t.stop();
});

/* Cancelled calls for the project, which wait for their turn, for the studio or for the lock. */
const lock = "bambiui.json.lock", pause = ms => new Promise(done => setTimeout(done, ms));
/** Each call that writes to the project. */
const writes = { update_design: { target: "project", changes: { components: { button: { height: 60 } } } }, add_components: { ids: ["card"] }, create_design: { target: "project", from: "defaults" } };
/** A project that is set up, a tab whose system the agent has read, and `asked`, the command the tab gets next. */
async function readySetup() {
  const p = project(), a = agent(p.dir), t = await busyTab(a), first = t.next();
  await a.call("create_design", { target: "project", from: "defaults" });
  await a.call("update_design", { target: "project", changes: { components: { button: { height: 44 } } } });
  const told = a.call("get_design", { target: "studio" }), asked = t.finish(await first);
  await told;
  return { p, a, t, asked, files: () => Object.fromEntries(readdirSync(p.dir, { recursive: true }).filter(path => /\.\w+$/.test(path)).map(path => [path, p.read(path)])) };
}

test("project: calls cancelled while they wait for their turn write nothing, and the ones around them do", async () => {
  const { p, a, t, asked } = await readySetup(), copy = a.call("create_design", { target: "project", from: "studio" }), read = await asked;
  for (const [name, args] of Object.entries(writes)) { a.call(name, args); a.cancel(); }
  const last = a.call("update_design", { target: "project", changes: { components: { badge: { height: 21 } } } });
  await a.ask("ping");
  t.finish(read);
  assert.deepEqual([(await copy).failed, (await last).failed], [false, false]);
  assert.deepEqual(JSON.parse(p.read("bambiui.json")).components, { badge: { height: 21 } });
  assert.deepEqual([p.has("src/components/bui/card.tsx"), p.has(lock), a.stray], [false, false, []]);
  t.stop();
});

test("project: a call cancelled while it waits for the lock writes nothing when the lock is free, and holds nothing up", async () => {
  const { p, a, t, asked, files } = await readySetup(), before = files();
  for (const [name, args] of [...Object.entries(writes), ["create_design", { target: "project", from: "studio" }]]) {
    writeFileSync(join(p.dir, lock), "4242 someone\n");
    a.call(name, args);
    if (args.from === "studio") t.finish(await asked);
    await pause(250);
    a.cancel();
    const begun = performance.now();
    assert.ok(!(await a.call("get_design", { target: "project" })).failed);
    assert.ok(performance.now() - begun < 2000, `${name}: the next call does not wait for the cancelled one`);
    assert.equal(p.read(lock), "4242 someone\n", "the lock of another run stays");
    rmSync(join(p.dir, lock));
    await pause(250);
    assert.deepEqual(files(), before, `${name} ${args.from ?? ""}`);
  }
  assert.deepEqual(a.stray, []);
  assert.ok(!(await a.call("update_design", writes.update_design)).failed);
  assert.equal(JSON.parse(p.read("bambiui.json")).components.button.height, 60);
  t.stop();
});

test("project: a copy that waits for the studio has no lock, and when it is cancelled the calls behind it go on", async () => {
  const { p, a, t, asked } = await readySetup();
  a.call("create_design", { target: "project", from: "studio" });
  const read = await asked;
  assert.ok(!p.has(lock));
  await promisify(execFile)(process.execPath, [bin, "add", "card"], { cwd: p.dir });
  const next = a.call("update_design", writes.update_design), begun = performance.now();
  await pause(200);
  assert.equal(JSON.parse(p.read("bambiui.json")).components.button.height, 44, "calls keep their order");
  a.cancel(a.last("create_design"));
  assert.ok(!(await next).failed);
  assert.ok(performance.now() - begun < 3000, "it did not wait for the studio");
  t.finish(read);
  await pause(300);
  assert.equal(JSON.parse(p.read("bambiui.json")).components.button.height, 60, "the late answer of the studio is not written");
  assert.ok(p.has("src/components/bui/card.tsx"));
  t.stop();
});

test("project: a copy that waits for the lock writes the system it read, and does not count as a read of a tab that took over", async () => {
  const p = project(), a = agent(p.dir), t = await tab(a, { design: patch(create(), { components: { card: { padding: 28 } } }).design });
  await t.start();
  await a.call("get_design", { target: "studio" });
  writeFileSync(join(p.dir, lock), "4242 someone\n");
  const copy = a.call("create_design", { target: "project", from: "studio" });
  await pause(300);
  t.open("Alpha");
  const next = await tab(a, { link: t.link });
  await next.start();
  rmSync(join(p.dir, lock));
  assert.match((await copy).text, /^Copied “Mine” from the studio\./);
  assert.deepEqual(JSON.parse(p.read("bambiui.json")).components, { card: { padding: 28 } });
  const { failed, text } = await a.call("update_design", height(60));
  assert.ok(failed && /read the open design system first/.test(text), text);
  assert.deepEqual(next.state.design.components, {});
});

test("studio: a command says how long it is good for, counted from the tab's own request", async () => {
  const a = agent(project().dir), t = await busyTab(a), poll = t.next();
  await new Promise(done => setTimeout(done, 500));
  const call = a.call("create_design", { target: "studio", from: "defaults" }), { within } = await poll;
  assert.ok(within > 14_300 && within < 15_000, `${within}: 14 s, and the time the request was already open`);
  t.stop();
  a.end();
  assert.ok((await call).failed);
});

test("project: a change that makes text hard to read is reported, one that does not is not", async () => {
  const a = agent(project().dir), change = async components => (await a.call("update_design", { target: "project", changes: { components } })).text.split("Hard to read. Text should reach at least 4.5:1, graphics and icons 3:1.\n")[1];
  assert.equal((await a.call("create_design", { target: "project", from: "defaults" })).failed, false);
  assert.match(await change({ table: { selectedBg: "#111111" } }), /^ {2}table\.text on table\.selectedBg in light mode: #\w{6} on #111111 is 1\.\d\d:1$/);
  assert.match(await change({ table: null, toast: { error: "#ffcccc" } }), /^ {2}toast\.error on toast\.bg in light mode: #ffcccc on #\w{6} is 1\.\d\d:1$/);
  assert.match(await change({ toast: null, accordion: { bg: "#ffffff", triggerHover: "#ffffff", icon: "#cccccc" } }), /^ {2}accordion\.icon on accordion\.bg in light mode: #cccccc on #ffffff is 1\.\d\d:1\n/, "an icon");
  assert.equal(await change({ accordion: null, tabs: { tabBg: "#000000", tabActiveBg: "#000000", text: "#ffffff", textActive: "#ffffff" } }), undefined);
});

test("the catalog and the starters have no low contrast to report", () => {
  for (const design of [create(), ...starters.map(starter => starter.design())]) assert.deepEqual(lowContrast(design), []);
  assert.equal(list.length, 52);
});
