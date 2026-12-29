#!/usr/bin/env node
// Uses the packed CLI as a person and an agent would, in a new project: node scripts/consumers/packed-cli.mjs <bambiui.tgz>
// Plain JavaScript without a build, so it runs on every Node.js that the CLI supports.
import assert from "node:assert/strict";
import { execFileSync, spawn, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { copyFileSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createInterface } from "node:readline";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../../", import.meta.url)), read = path => readFileSync(join(root, path), "utf8"), fixture = version => read(`app/token-studio/fixtures/${version}.code.txt`).trim();
const package_ = process.argv[2], work = realpathSync.native(mkdtempSync(join(tmpdir(), "bambiui-packed-")));
const folder = "app/token-studio/components", sources = Object.fromEntries(readdirSync(join(root, folder), { recursive: true }).map(name => name.replaceAll("\\", "/")).filter(name => /\.tsx?$/.test(name)).map(name => [name, readFileSync(join(root, folder, name))]));
const ids = readdirSync(join(root, "app/token-studio/components/examples")).map(name => name.replace(/\.tsx$/, "")).sort();

/** A new app with the package in it. npm is a script on Windows, so both go through the shell; nothing in these lines comes from outside. */
function project(name) {
  const dir = join(work, name);
  mkdirSync(join(dir, "src"), { recursive: true });
  copyFileSync(package_, join(dir, "bambiui.tgz"));
  writeFileSync(join(dir, "package.json"), `${JSON.stringify({ name, private: true })}\n`);
  execFileSync("npm install --no-audit --no-fund --save-dev ./bambiui.tgz", { cwd: dir, shell: true, stdio: ["ignore", "ignore", "inherit"] });
  const text = path => readFileSync(join(dir, path), "utf8"), design = () => JSON.parse(text("bambiui.json"));
  const answer = ({ status, stdout, stderr }) => ({ status, said: stdout + stderr });
  return {
    dir, text, design,
    cli: (...args) => answer(spawnSync(`npx --no-install bambiui ${args.join(" ")}`, { cwd: dir, shell: true, encoding: "utf8" })),
    // The codes of the fixtures set every token, which makes them longer than the 8191 characters that a line in the Windows shell can have. A starter's code has up to 3200.
    direct: (...args) => answer(spawnSync(process.execPath, [join(dir, "node_modules/bambiui/dist/bambiui.mjs"), ...args], { cwd: dir, encoding: "utf8" })),
  };
}
const done = ({ status, said }) => { assert.equal(status, 0, said); return said; };
/** Every file that `add` wrote, against this checkout. */
const delivered = (dir, names) => { for (const name of names) assert.ok(readFileSync(join(dir, "src/components/bui", name)).equals(sources[name]), `${name} is not the file of this checkout`); };
const steps = [];
const step = async (name, task) => { await task(); steps.push(name); console.log(`PASS ${name}`); };

try {
  const p = project("person"), css = () => p.text("src/bambiui.css");
  await step("the package has the CLI, its texts and nothing to install", () => {
    const at = join(p.dir, "node_modules/bambiui"), manifest = JSON.parse(readFileSync(join(at, "package.json"), "utf8"));
    assert.deepEqual(readdirSync(at, { recursive: true }).map(name => name.replaceAll("\\", "/")).sort(), ["LICENSE", "README.md", "dist", "dist/bambiui.mjs", "package.json"]);
    assert.deepEqual([manifest.dependencies, manifest.peerDependencies, manifest.scripts?.install, manifest.scripts?.postinstall], [undefined, undefined, undefined, undefined]);
    assert.equal(done(p.cli("--version")).trim(), manifest.version);
  });
  await step("init with a design code of an earlier version", () => {
    assert.match(done(p.cli("init", "--dry-run")), /bambiui\.css/);
    assert.match(done(p.direct("init", fixture("0.5.1"))), /npm install "@base-ui\/react@/);
    assert.equal(p.design().foundation.color.source, JSON.parse(read("app/token-studio/fixtures/0.5.1.json")).foundation.color.source);
    for (const id of ["button", "select", "table"]) assert.ok(css().includes(`.bui-${id}`), id);
    const before = css(), { status } = p.cli("init");
    assert.equal(status, 1, "a second init is refused");
    assert.equal(css(), before);
  });
  await step(`add with --examples, all ${ids.length}`, () => {
    assert.equal(ids.length, 52);
    done(p.cli("add", ...ids, "--examples"));
    const written = readdirSync(join(p.dir, "src/components/bui"), { recursive: true }).map(name => name.replaceAll("\\", "/")).filter(name => name !== "examples").sort();
    assert.deepEqual(written, Object.keys(sources).sort());
    delivered(p.dir, written);
    assert.equal(p.cli("add", "nothing-like-it").status, 1);
  });
  await step("list", () => { const said = done(p.cli("list")); for (const id of ids) assert.match(said, new RegExp(`\\b${id}\\b`)); });
  await step("update with another code, and from the edited bambiui.json", () => {
    const before = css();
    done(p.direct("update", fixture("0.3.0")));
    assert.notEqual(css(), before);
    const design = p.design();
    (design.components.button ??= {}).height = 61;
    writeFileSync(join(p.dir, "bambiui.json"), JSON.stringify(design));
    done(p.cli("update"));
    assert.match(css(), /--bui-button-height: ?61px/);
    delivered(p.dir, Object.keys(sources));
  });
  await step("mcp: lists its tools, reads, changes the design and adds components", async () => {
    const q = project("agent"), bin = join(q.dir, "node_modules/bambiui/dist/bambiui.mjs"), child = spawn(process.execPath, [bin, "mcp", "--no-open"], { cwd: q.dir, stdio: ["pipe", "pipe", "inherit"] });
    const waiting = new Map(), ended = new Promise(end => child.once("exit", end)), giveUp = setTimeout(() => child.kill("SIGKILL"), 30_000);
    let id = 0;
    createInterface({ input: child.stdout }).on("line", line => { const { id, result, error } = JSON.parse(line), wait = waiting.get(id); if (error) wait.fail(new Error(error.message)); else wait.done(result); });
    ended.then(() => { for (const { fail } of waiting.values()) fail(new Error("mcp ended")); });
    const send = message => child.stdin.write(`${JSON.stringify({ jsonrpc: "2.0", ...message })}\n`);
    const ask = (method, params) => new Promise((done, fail) => { waiting.set(++id, { done, fail }); send({ id, method, params }); });
    const call = async (name, args) => { const { isError, content } = await ask("tools/call", { name, arguments: args }); assert.ok(!isError, content[0].text); return content[0].text; };
    try {
      const { serverInfo } = await ask("initialize", { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "test", version: "1" } });
      assert.equal(serverInfo.name, "bambiui");
      send({ method: "notifications/initialized" });
      assert.deepEqual((await ask("tools/list")).tools.map(({ name }) => name).sort(), ["add_components", "connect_studio", "create_design", "get_component", "get_design", "list_components", "update_design"]);
      for (const id of ids) assert.match(await call("list_components", {}), new RegExp(`\\b${id}\\b`));
      await call("create_design", { target: "project", from: "defaults" });
      await call("update_design", { target: "project", changes: { components: { button: { height: 47 } } } });
      assert.equal(q.design().components.button.height, 47);
      assert.match(q.text("src/bambiui.css"), /--bui-button-height: ?47px/);
      assert.ok((await call("get_component", { target: "project", ids: ["dialog"], source: true })).includes("bui-dialog-popup"));
      await call("add_components", { ids: ["dialog"], examples: true });
      delivered(q.dir, ["dialog.tsx", "cx.ts", "button.tsx", "examples/dialog.tsx"]);
      child.stdin.end();
      assert.equal(await ended, 0, "it ends with its input");
    } finally { clearTimeout(giveUp); child.kill("SIGKILL"); await ended; }
  });
  console.log(`${steps.length} parts passed on Node.js ${process.version}, ${process.platform}. SHA-256 of the package: ${createHash("sha256").update(readFileSync(package_)).digest("hex")}`);
} finally { rmSync(work, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 }); }
