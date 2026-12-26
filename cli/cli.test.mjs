/* Builds the CLI and runs it as a person would, in throwaway projects. */
import assert from "node:assert/strict";
import { execFileSync, spawn, spawnSync } from "node:child_process";
import { chmodSync, cpSync, existsSync, linkSync, lstatSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, readlinkSync, realpathSync, rmSync, statSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { after, before, test } from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";
import { build } from "esbuild";
import ts from "typescript";
import { create, encode, files, list } from "../app/token-studio/core.ts";

const root = fileURLToPath(new URL("../", import.meta.url)), bin = join(root, "cli/dist/bambiui.mjs");
const work = realpathSync.native(mkdtempSync(join(tmpdir(), "bambiui-cli-")));
let count = 0;
function project(extra = {}, folders = ["src"]) {
  const dir = join(work, `p${count++}`);
  mkdirSync(dir);
  for (const folder of folders) mkdirSync(join(dir, folder), { recursive: true });
  writeFileSync(join(dir, "package.json"), JSON.stringify({ name: "app", ...extra }));
  const read = path => readFileSync(join(dir, path), "utf8");
  const run = (...args) => { const r = spawnSync(process.execPath, [bin, ...args], { cwd: dir, encoding: "utf8" }); return { code: r.status, out: r.stdout, err: r.stderr }; };
  return { dir, read, run, has: path => existsSync(join(dir, path)), write: (path, text) => writeFileSync(join(dir, path), text) };
}
const design = create();
design.foundation.color.source = "#2563eb";
design.components.button = { height: 44 };

before(() => execFileSync(process.execPath, [join(root, "scripts/build-cli.mjs")]));
after(() => rmSync(work, { recursive: true, force: true }));

test("init writes the studio's own CSS from a design code", () => {
  const p = project(), { code, out } = p.run("init", encode(design));
  assert.equal(code, 0);
  assert.ok(p.read("src/bambiui.css").endsWith(files(design).css), "same bytes as the studio's bambiui.css");
  assert.ok(!p.has("src/bambiui.tailwind.css"));
  assert.match(out, /npm install @base-ui\/react/);
  assert.equal(JSON.parse(p.read("bambiui.json")).components.button.height, 44);
  assert.equal(p.run("init").code, 1, "a second init is refused");
});

test("detects the app folder, Tailwind v4 and the package manager", () => {
  const p = project({ dependencies: { "@base-ui/react": "1.8.0" }, devDependencies: { tailwindcss: "^4.1.0" } }, ["src/app"]);
  p.write("pnpm-lock.yaml", "");
  assert.doesNotMatch(p.run("init").out, /Install/);
  assert.match(p.read("src/app/bambiui.tailwind.css"), /@theme inline/);
  assert.match(p.run("add", "table").out, /pnpm add @tanstack\/react-table/);
  assert.ok(p.has("src/components/bui/table.tsx"));
  assert.ok(!project({ devDependencies: { tailwindcss: "^3.4.0" } }).run("init").out.includes("tailwind"));
});

test("update takes a new design or hand edits, and keeps the paths", () => {
  const p = project();
  p.run("init", "--css", "styles/tokens.css");
  assert.match(p.run("update", encode(design)).out, /updated {2}styles\/tokens\.css/);
  assert.match(p.read("styles/tokens.css"), /--bui-button-height: 44px/);
  const config = JSON.parse(p.read("bambiui.json"));
  config.components.button.height = 50;
  p.write("bambiui.json", JSON.stringify(config));
  p.run("update");
  assert.match(p.read("styles/tokens.css"), /--bui-button-height: 50px/);
  assert.match(p.run("update").out, /unchanged {2}styles\/tokens\.css/);
  p.write("from-studio.json", files(design).json);
  p.run("update", "from-studio.json");
  assert.match(p.read("styles/tokens.css"), /--bui-button-height: 44px/);
});

test("never replaces someone's file without --overwrite, and then writes nothing at all", () => {
  const p = project();
  p.write("src/bambiui.css", "body{}");
  const refused = p.run("init");
  assert.equal(refused.code, 1);
  assert.match(refused.err, /Nothing was written[\s\S]*src\/bambiui\.css/);
  assert.ok(!p.has("bambiui.json"));
  assert.equal(p.run("init", "--overwrite").code, 0);
  p.run("add", "button");
  p.write("src/components/bui/button.tsx", "// mine");
  assert.equal(p.run("add", "button", "dialog").code, 1);
  assert.ok(!p.has("src/components/bui/dialog.tsx"));
  assert.equal(p.read("src/components/bui/button.tsx"), "// mine");
});

test("--cwd works as if started in that folder, design file included", () => {
  const outer = project(), inner = join(outer.dir, "web");
  mkdirSync(inner);
  writeFileSync(join(inner, "package.json"), "{}");
  writeFileSync(join(inner, "design.json"), files(design).json);
  assert.equal(outer.run("init", "design.json", "--cwd", "web").code, 0);
  assert.match(outer.read("web/bambiui.css"), /--bui-button-height: 44px/);
  assert.ok(!outer.has("bambiui.json"));
});

test("add brings a left-out component into the CSS", () => {
  const p = project();
  p.run("init", encode({ ...create(), include: ["button"] }));
  assert.doesNotMatch(p.read("src/bambiui.css"), /\.bui-tabs/);
  p.run("add", "tabs");
  assert.match(p.read("src/bambiui.css"), /\.bui-tabs/);
});

test("clear errors, no writes outside the project, and a dry run writes nothing", () => {
  const p = project();
  for (const [args, message] of [[["nope"], /Unknown command/], [["update"], /bambiui init/], [["init", "bui1_zz"], /damaged/], [["init", "missing.json"], /neither a design code nor a file/],
    [["init", "--css", "../x.css"], /inside the project/], [["init", "--nope"], /nope/], [["init", "a", "b"], /one design/]]) {
    const { code, err } = p.run(...args);
    assert.equal(code, 1, args.join(" "));
    assert.match(err, message);
    assert.doesNotMatch(err, /\n\s+at /, "no stack trace");
  }
  assert.match(p.run("init", "--dry-run").out, /would write {2}src\/bambiui\.css/);
  assert.ok(!p.has("bambiui.json") && !p.has("src/bambiui.css"));
  p.run("init");
  assert.equal(p.run("add", "nope").code, 1);
  p.write("bambiui.json", JSON.stringify({ ...JSON.parse(p.read("bambiui.json")), output: { css: "../../x.css" } }));
  assert.match(p.run("update").err, /inside the project/);
  assert.match(p.run("--version").out, /^\d+\.\d+\.\d+\n$/);
  assert.match(p.run("list").out, /Beyond Base UI\n {2}card, item, table, /);
});

/* ---------- links and collisions. None of these may be skipped: a system that cannot make a link fails the test. ---------- */
/** Everything below a folder, with links as links. */
const tree = dir => Object.fromEntries(readdirSync(dir).sort().flatMap(name => {
  const path = join(dir, name), stat = lstatSync(path);
  return stat.isSymbolicLink() ? [[path, `link to ${readlinkSync(path)}`]] : stat.isDirectory() ? [[path, "folder"], ...Object.entries(tree(path))] : [[path, readFileSync(path, "utf8")]];
}));
// A junction on Windows, which needs no rights, and a plain link elsewhere.
const linkFolder = (target, path) => symlinkSync(target, path, "junction");
const linkFile = (target, path) => symlinkSync(target, path, "file");
const flagSets = [["--overwrite"], [], ["--dry-run"], ["--dry-run", "--overwrite"]];
/** Runs with every flag. Files are compared first, so a failure shows what was written and where. */
function refuses(p, args, message, watched = [p.dir]) {
  const before = watched.map(tree);
  for (const flags of flagSets) {
    const { code, out, err } = p.run(...args, ...flags), shown = `bambiui ${[...args, ...flags].join(" ")}\nexit ${code}\n${out}${err}`;
    assert.deepEqual(watched.map(tree), before, `something was written by ${shown}`);
    assert.equal(code, 1, shown);
    assert.equal(err.trimEnd().split("\n").length, 1, `one line from ${shown}`);
    for (const part of [message].flat()) assert.ok(part instanceof RegExp ? part.test(err) : err.includes(part), `${part} in ${shown}`);
  }
}
/** A project that is set up, with its CSS, Tailwind theme and examples in folders of their own, beside a folder that is not part of it. */
function linked() {
  const p = project(), outside = join(work, `outside${count++}`);
  mkdirSync(outside);
  assert.equal(p.run("init", "--css", "css/a.css", "--tailwind", "tw/a.css", "--components", "ui").code, 0);
  assert.equal(p.run("add", "button").code, 0);
  return { ...p, outside };
}
const outputs = [["css", "css/a.css"], ["tailwind", "tw/a.css"], ["example", "ui/button.tsx"], ["bambiui.json", "bambiui.json"]];
const command = what => (what === "example" ? ["add", "button"] : ["update", encode(design)]);

for (const [what, path] of outputs) {
  test(`links: refuses ${what} through a link to an existing file outside`, () => {
    const p = linked(), target = join(p.outside, "theirs");
    // The CLI's own older text, which it would replace without --overwrite.
    writeFileSync(target, what === "example" ? "// theirs" : p.read(path) + (what === "bambiui.json" ? "" : "/* older */"));
    rmSync(join(p.dir, path));
    linkFile(target, join(p.dir, path));
    refuses(p, command(what), [target, "--cwd"], [p.outside, p.dir]);
  });
  test(`links: refuses ${what} through a dangling link to the outside`, () => {
    const p = linked(), target = join(p.outside, "new", "file");
    mkdirSync(dirname(target));
    rmSync(join(p.dir, path));
    linkFile(target, join(p.dir, path));
    if (what === "bambiui.json") refuses(p, ["init"], [target, "--cwd"], [p.outside, p.dir]);
    refuses(p, command(what), [target, "--cwd"], [p.outside, p.dir]);
  });
  test(`links: refuses ${what} at a link loop with one line`, () => {
    const p = linked(), full = join(p.dir, path);
    rmSync(full);
    linkFile(`${full}.b`, full);
    linkFile(full, `${full}.b`);
    refuses(p, command(what), [path, /back to itself/]);
  });
  if (what === "bambiui.json") continue;
  const folder = dirname(path);
  test(`junctions: refuses ${what} in a linked folder outside`, () => {
    const p = linked();
    rmSync(join(p.dir, folder), { recursive: true });
    linkFolder(p.outside, join(p.dir, folder));
    refuses(p, command(what), [p.outside, "--cwd"], [p.outside, p.dir]);
  });
  test(`junctions: refuses ${what} in a dangling linked folder`, () => {
    const p = linked(), target = join(p.outside, "missing");
    rmSync(join(p.dir, folder), { recursive: true });
    linkFolder(target, join(p.dir, folder));
    refuses(p, command(what), [target, "--cwd"], [p.outside, p.dir]);
  });
  test(`junctions: refuses ${what} in a folder loop with one line`, () => {
    const p = linked(), full = join(p.dir, folder);
    rmSync(full, { recursive: true });
    linkFolder(`${full}-b`, full);
    linkFolder(full, `${full}-b`);
    refuses(p, command(what), [folder, /back to itself/]);
  });
}

test("junctions: refuses init in a linked src, and a linked folder above missing ones", () => {
  const p = project({}, []), outside = join(work, `outside${count++}`);
  mkdirSync(outside);
  linkFolder(outside, join(p.dir, "src"));
  refuses(p, ["init"], [outside, "--cwd"], [outside, p.dir]);
  refuses(p, ["init", "--css", "src/a/b/c.css", "--components", "ui"], [outside, "--cwd"], [outside, p.dir]);
  // A components folder outside is no reason to refuse the CSS, only the examples.
  assert.equal(p.run("init", "--css", "a.css", "--components", "src/ui").code, 0);
  refuses(p, ["add", "button"], [outside, "--cwd"], [outside, p.dir]);
});

test("links: a dangling link cannot hide its target behind a missing or linked folder", () => {
  const p = linked(), path = join(p.dir, "css/a.css");
  rmSync(path);
  linkFile(join("missing", "..", "b.css"), path);
  linkFile(join(p.outside, "b.css"), join(p.dir, "css/b.css"));
  refuses(p, ["update"], [join(p.outside, "b.css"), "--cwd"], [p.outside, p.dir]);
  // Windows drops "sub/.." before it looks at the link and stays inside; other systems go through it. Neither may write outside.
  mkdirSync(join(p.outside, "deep"));
  linkFolder(join(p.outside, "deep"), join(p.dir, "css/sub"));
  rmSync(path);
  symlinkSync("sub/../c.css", path, "file");
  const before = tree(p.outside);
  p.run("update", "--overwrite");
  assert.deepEqual(tree(p.outside), before);
});

test("links: a few links that each name another twice take no time", () => {
  const p = linked();
  // Following all of them takes 2^14 steps, about ten seconds. Each further link doubles that.
  linkFile("missing", join(p.dir, "l0"));
  for (let i = 1; i <= 14; i++) linkFile(`l${i - 1}/../l${i - 1}`, join(p.dir, `l${i}`));
  if (process.platform === "win32") {
    // Windows drops "l13/.." from a target without following l13, so these are 15 links in a row, to a file inside.
    assert.equal(p.run("update", "--css", "l14").code, 0);
    assert.ok(p.read("missing").startsWith("/* Generated by bambiui"));
  } else refuses(p, ["update", "--css", "l14"], ["l14", /too many links/]);
});

test("junctions: refuses a drive, a share or a folder outside that is not there or cannot be read", () => {
  const windows = process.platform === "win32", letter = [..."QRSTUVWXYZ"].find(name => !existsSync(`${name}:\\`));
  const targets = windows ? [[`${letter}:\\gone`, "junction"], [`${letter}:\\`, "junction"], ["\\\\localhost\\bambiui-missing\\gone", "dir"]] : [["/bambiui-missing/gone", "dir"]];
  for (const [target, type] of targets) {
    const p = linked();
    rmSync(join(p.dir, "css"), { recursive: true });
    symlinkSync(target, join(p.dir, "css"), type);
    refuses(p, command("css"), [target, "--cwd"]);
  }
  if (windows) return; // chmod does not close a folder there
  const p = linked(), closed = join(p.outside, "closed");
  mkdirSync(join(closed, "in"), { recursive: true });
  rmSync(join(p.dir, "css"), { recursive: true });
  linkFolder(join(closed, "in"), join(p.dir, "css"));
  chmodSync(closed, 0);
  try { refuses(p, command("css"), [closed, "--cwd"]); } finally { chmodSync(closed, 0o700); }
});

test("links and junctions that stay inside keep working and stay links", () => {
  const p = linked(), at = path => join(p.dir, path);
  mkdirSync(at("shared/config"), { recursive: true });
  writeFileSync(at("shared/config/b.json"), p.read("bambiui.json"));
  writeFileSync(at("shared/t.css"), p.read("tw/a.css"));
  for (const path of ["css", "ui", "bambiui.json", "tw/a.css"]) rmSync(at(path), { recursive: true });
  linkFolder(at("shared"), at("css"));
  linkFolder(at("shared"), at("ui"));
  linkFile(at("shared/t.css"), at("tw/a.css"));
  linkFile(join("shared", "config", "b.json"), at("bambiui.json"));
  const { code, out, err } = p.run("add", "button", "dialog");
  assert.equal(code, 0, err);
  assert.match(out, /created {2}ui\/button\.tsx/);
  assert.equal(p.run("update", encode(design)).code, 0);
  for (const path of ["css", "ui", "bambiui.json", "tw/a.css"]) assert.ok(lstatSync(at(path)).isSymbolicLink(), path);
  assert.match(p.read("shared/a.css"), /--bui-button-height: 44px/);
  assert.ok(p.has("shared/dialog.tsx") && p.read("shared/t.css").includes("@theme inline"));
  assert.equal(JSON.parse(p.read("shared/config/b.json")).components.button.height, 44);
});

test("junctions: a project reached through a link works, and a design may come from outside", () => {
  const p = project(), link = join(work, `link${count++}`), elsewhere = join(work, `design${count++}.json`);
  linkFolder(p.dir, link);
  writeFileSync(elsewhere, files(design).json);
  const run = (cwd, ...args) => { const r = spawnSync(process.execPath, [bin, ...args], { cwd, encoding: "utf8" }); assert.equal(r.status, 0, r.stderr); return r.stdout; };
  assert.match(run(work, "init", "--cwd", link), /created {2}src\/bambiui\.css/);
  assert.match(run(link, "update", elsewhere), /updated {2}src\/bambiui\.css/);
  assert.match(run(link, "add", "button", "--cwd", "."), /created {2}src\/components\/bui\/button\.tsx/);
  assert.match(p.read("src/bambiui.css"), /--bui-button-height: 44px/);
  linkFile(elsewhere, join(p.dir, "linked-design.json"));
  assert.match(run(p.dir, "update", "linked-design.json"), /unchanged {2}src\/bambiui\.css/);
});

const accented = ["caf\u00e9.css", "cafe\u0301.css"];
for (const [name, ...args] of [
  ["CSS and theme that differ in case", "--css", "src/Theme.css", "--tailwind", "src/theme.css"],
  ["folders that differ in case", "--css", "src/New/a.css", "--tailwind", "src/new/a.css"],
  ["CSS and theme that differ in Unicode form", "--css", accented[0], "--tailwind", accented[1]],
  ["the same path twice", "--css", "a.css", "--tailwind", "./a.css"],
  ["CSS as bambiui.json", "--css", "bambiui.json"], ["CSS as BAMBIUI.json", "--css", "BAMBIUI.json"], ["theme as bambiui.json", "--tailwind", "bambiui.json"],
  ["CSS as package.json", "--css", "package.json"], ["theme as Package.json", "--tailwind", "Package.json"],
  ["CSS inside bambiui.json", "--css", "bambiui.json/a.css"], ["CSS inside package.json", "--css", "package.json/a.css"],
  ["the theme inside the CSS file", "--css", "a.css", "--tailwind", "a.css/b.css"], ["the CSS inside the theme file", "--css", "a.css/b/c.css", "--tailwind", "A.css"],
  ["components as the CSS", "--css", "a.css", "--components", "a.css"], ["components inside the CSS file", "--css", "a.css", "--components", "a.css/ui"],
  ["components as package.json", "--components", "package.json"], ["components inside bambiui.json", "--components", "bambiui.json/ui"],
]) test(`collisions: refuses ${name}`, () => {
  refuses(project(), ["init", ...args], /is the same file as|lies inside/);
  // The same from bambiui.json, where the files of an earlier run exist.
  const p = project();
  p.run("init");
  const config = JSON.parse(p.read("bambiui.json"));
  for (let i = 0; i < args.length; i += 2) config.output[args[i].slice(2)] = args[i + 1];
  p.write("bambiui.json", JSON.stringify(config));
  refuses(p, ["update", encode(design)], /is the same file as|lies inside/);
});

test("collisions: refuses one file under two names, by hard link", () => {
  const p = project();
  p.run("init", "--css", "a.css", "--tailwind", "b.css");
  rmSync(join(p.dir, "b.css"));
  linkSync(join(p.dir, "a.css"), join(p.dir, "b.css"));
  refuses(p, ["update", encode(design)], /tailwind path b\.css is the same file as the css path a\.css/);
});

test("collisions: refuses two paths that meet through a link inside the project", () => {
  const p = project();
  linkFolder(join(p.dir, "src"), join(p.dir, "alias"));
  refuses(p, ["init", "--css", "src/t.css", "--tailwind", "alias/T.css"], /same file/);
  linkFile(join(p.dir, "package.json"), join(p.dir, "src/t.css"));
  refuses(p, ["init", "--css", "src/t.css"], /same file as package\.json/);
});

test("collisions: CSS may lie in the components folder, but not be an example of the run", () => {
  const p = project();
  assert.equal(p.run("init", "--css", "ui/dialog.tsx", "--tailwind", "ui/theme.css", "--components", "ui").code, 0);
  assert.equal(p.run("add", "button").code, 0);
  assert.equal(p.run("update", encode(design)).code, 0);
  assert.ok(p.has("ui/button.tsx") && p.read("ui/dialog.tsx").includes("--bui-button-height: 44px"));
  refuses(p, ["add", "table", "dialog"], /same file as the dialog example/);
  refuses(p, ["add", "table", "--css", "UI/Table.tsx"], /same file as the table example/);
});

test("control characters: refused in output paths and escaped in every path that is printed", () => {
  const p = project(), raw = /[^\P{Cc}\n]/u, forged = "src/a\u001b[2K\rcreated.css";
  p.run("init");
  for (const path of [forged, "src/a\nb.css", "src/a\u009b2K.css"]) for (const key of ["css", "tailwind", "components"]) refuses(p, ["update", `--${key}`, path], /control characters: src\/a\\u00/);
  p.write("bambiui.json", JSON.stringify({ ...JSON.parse(p.read("bambiui.json")), output: { css: forged } }));
  refuses(p, ["update"], /control characters/);
  const outside = join(work, "out\u009bside");
  mkdirSync(outside);
  linkFolder(outside, join(p.dir, "out"));
  const shown = [["update"], ["update", "--css", "out/a.css"], ["update", "--css", "a.css", forged], ["update", "--cwd", forged]].map(args => p.run(...args));
  for (const { code, out, err } of shown) assert.ok(code === 1 && !raw.test(out + err), JSON.stringify(err));
  assert.match(shown[1].err, /out\\u009bside/);
});

/* ---------- failures, killed runs and runs at the same time ---------- */
/**
 * Loaded before the CLI. FAIL="renameSync:2:error" makes the second call of that function fail, ":cut" writes a part first, as on a full disk, and ":kill" ends the process there.
 * LOCK="closeSync:error" makes that call fail for the lock file only, after it was done, and LOCK="writeFileSync:SIGINT" sends the signal there.
 * Writes count only when they are as long as an output, so the lock does not. GO holds the run until that file exists. HURRY makes the wait for a lock short.
 */
const preload = join(work, "preload.mjs");
writeFileSync(preload, `import fs from "node:fs";
import { syncBuiltinESMExports } from "node:module";
const { FAIL, GO, HURRY, LOCK } = process.env;
if (FAIL) {
  const [name, nth, how] = FAIL.split(":"), real = fs[name];
  let count = 0;
  fs[name] = (...args) => {
    if (name === "writeFileSync" && args[1].length < 500 || ++count !== Number(nth)) return real(...args);
    if (how !== "error" && name === "writeFileSync") real(args[0], args[1].slice(0, 100));
    if (how === "kill") { process.kill(process.pid, "SIGKILL"); Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 5000); }
    throw Object.assign(new Error("ENOSPC: no space left on device, " + name), { code: "ENOSPC", syscall: name });
  };
  syncBuiltinESMExports();
}
if (LOCK) {
  const [name, how] = LOCK.split(":"), open = fs.openSync, real = fs[name];
  let lock;
  fs.openSync = (path, ...rest) => { const file = open(path, ...rest); if (String(path).endsWith(".lock")) lock = file; return file; };
  fs[name] = (first, ...rest) => {
    const ours = first === lock || String(first).endsWith(".lock");
    if (ours && name === "rmSync") throw Object.assign(new Error("EIO: i/o error, rm"), { code: "EIO", syscall: "rm" });
    const result = real(first, ...rest);
    if (ours && how !== "error") process.kill(process.pid, how);
    else if (ours) { lock = undefined; throw Object.assign(new Error("ENOSPC: no space left on device, " + name), { code: "ENOSPC", syscall: name }); }
    return result;
  };
  syncBuiltinESMExports();
}
if (HURRY) { const now = Date.now, start = now(); Date.now = () => start + (now() - start) * 50; }
if (GO) { fs.writeFileSync(GO + "." + process.pid, ""); while (!fs.existsSync(GO)) Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 1); }
`);
const lock = "bambiui.json.lock";
/** Starts the CLI in a folder, with the preload. */
function start(dir, args, env = {}) {
  const child = spawn(process.execPath, ["--import", pathToFileURL(preload).href, bin, ...args], { cwd: dir, env: { ...process.env, ...env }, stdio: ["ignore", "pipe", "pipe"] });
  let out = "", err = "";
  child.stdout.on("data", chunk => { out += chunk; });
  child.stderr.on("data", chunk => { err += chunk; });
  return new Promise(done => child.on("close", (code, signal) => done({ code, signal, out, err })));
}
/** Runs jobs side by side, a few at a time. */
async function sideBySide(jobs, atOnce = 4) {
  const left = [...jobs];
  await Promise.all(Array.from({ length: atOnce }, async () => { while (left.length) await left.shift()(); }));
}
const contents = dir => Object.fromEntries(readdirSync(dir, { recursive: true, withFileTypes: true }).filter(entry => entry.isFile()).map(entry => { const path = join(entry.parentPath, entry.name); return [path.slice(dir.length + 1).replaceAll("\\", "/"), readFileSync(path, "utf8")]; }));
const empty = dir => readdirSync(dir, { recursive: true, withFileTypes: true }).filter(entry => entry.isDirectory() && !readdirSync(join(entry.parentPath, entry.name)).length).map(entry => join(entry.parentPath, entry.name).slice(dir.length));

/** Each has a project, a command and the command that finishes it when it stopped after the first rename. */
const steps = {
  "update": [p => p.run("init", "--css", "css/a.css", "--tailwind", "tw/a.css"), ["update", encode(design)], ["update"]],
  "update --overwrite": [p => { p.run("init", "--css", "css/a.css"); p.write("css/a.css", "theirs"); }, ["update", encode(design), "--overwrite"], ["update", encode(design), "--overwrite"]],
  "init": [() => {}, ["init", encode(design), "--css", "new/folder/a.css", "--tailwind", "new/a.css"], ["update"]],
  "init --overwrite": [p => p.write("src/a.css", "theirs"), ["init", encode(design), "--css", "src/a.css", "--overwrite"], ["update", "--overwrite"]],
  "add": [p => { p.run("init"); const config = JSON.parse(p.read("bambiui.json")); p.write("bambiui.json", JSON.stringify({ ...config, include: ["button"] })); }, ["add", "card", "dialog"], ["add", "card", "dialog"]],
};
for (const how of ["error", "cut", "kill"]) {
  test(`writes: ${how === "kill" ? "a run killed" : how === "cut" ? "a disk that is full" : "an error"} at any step leaves every file old or new, and the run can be finished`, async () => {
    const tried = {};
    await sideBySide(Object.entries(steps).flatMap(([name, [setup, args, finish]]) => ["accessSync", "writeFileSync", "renameSync"].filter(call => how !== "cut" || call === "writeFileSync").map(call => async () => {
      const first = project();
      setup(first);
      const before = contents(first.dir), whole = join(work, `p${count++}`), copy = () => { const dir = join(work, `p${count++}`); cpSync(first.dir, dir, { recursive: true }); return dir; };
      cpSync(first.dir, whole, { recursive: true });
      const done = await start(whole, args);
      assert.equal(done.code, 0, done.err);
      const after = contents(whole);
      for (let nth = 1; ; nth++) {
        const dir = copy(), { code, signal, err } = await start(dir, args, { FAIL: `${call}:${nth}:${how}` }), now = contents(dir), shown = `${name}, ${call} ${nth}, ${how}: exit ${code ?? signal}\n${err}`;
        if (code === 0) { assert.deepEqual(now, after); break; }
        tried[call] = (tried[call] ?? 0) + 1;
        const temporary = Object.keys(now).filter(path => path.endsWith(".tmp"));
        const left = [...temporary, ...(lock in now ? [lock] : [])];
        for (const path of left) delete now[path];
        // The files first, so a failure shows what happened to them and not only a message.
        for (const path of new Set([...Object.keys(before), ...Object.keys(now)])) assert.ok(now[path] === before[path] || now[path] === after[path], `${path} is neither old nor new after ${shown}`);
        if (how !== "kill") assert.deepEqual(empty(dir), empty(first.dir), `no new empty folder after ${shown}`);
        if (how !== "kill" && call !== "renameSync" || nth === 1) assert.deepEqual(now, before, `nothing has changed after ${shown}`);
        if (how !== "kill") {
          assert.equal(code, 1, shown);
          assert.equal(err.trimEnd().split("\n").length, 1, shown);
          assert.deepEqual(left, [], shown);
        } else if (left.includes(lock)) {
          const next = await start(dir, finish, { HURRY: "1" });
          assert.equal(next.code, 1, shown);
          assert.match(next.err, /^Nothing was written: bambiui\.json\.lock [^\n]+ process \d+\.[^\n]+delete that file[^\n]+\n$/);
          assert.ok(existsSync(join(dir, lock)), "a run never removes the lock of another");
          rmSync(join(dir, lock));
        }
        const started = nth > 1 && call === "renameSync" || now["bambiui.json"] === after["bambiui.json"], again = await start(dir, started ? finish : args), end = contents(dir);
        assert.equal(again.code, 0, `${again.err} after ${shown}`);
        if (how === "kill") for (const path of temporary) delete end[path];
        assert.deepEqual(end, after, `finished after ${shown}`);
      }
    })));
    assert.ok(tried.writeFileSync >= 10 && (how === "cut" || tried.renameSync >= 10 && tried.accessSync >= 10), JSON.stringify(tried));
  });
}

test("writes: a read-only file stops the run before anything has changed, and permissions are kept", () => {
  for (const path of ["bambiui.json", "src/bambiui.css"]) {
    const p = project();
    p.run("init");
    chmodSync(join(p.dir, path), 0o444);
    try { refuses(p, ["update", encode(design)], [path, "cannot be written", "Nothing was written"]); } finally { chmodSync(join(p.dir, path), 0o644); }
  }
  const p = project();
  p.run("init");
  chmodSync(join(p.dir, "src/bambiui.css"), 0o600);
  const { mode } = statSync(join(p.dir, "src/bambiui.css"));
  assert.equal(p.run("update", encode(design)).code, 0);
  assert.match(p.read("src/bambiui.css"), /--bui-button-height: 44px/);
  assert.equal(statSync(join(p.dir, "src/bambiui.css")).mode, mode);
});

test("writes: a folder in place of a file, or a file in place of a folder, is one line, with --dry-run too", () => {
  const p = project();
  p.run("init");
  mkdirSync(join(p.dir, "folder"));
  p.write("file", "");
  refuses(p, ["update", "--css", "folder"], [/The css path folder .*not a file/]);
  refuses(p, ["update", "--css", "file/a.css"], [/The css path file\/a\.css .*not a folder/]);
  refuses(p, ["update", "folder"], [/^folder cannot be read: .*EISDIR/]);
  refuses(p, ["update", "--css", lock], [lock]);
  rmSync(join(p.dir, "bambiui.json"));
  mkdirSync(join(p.dir, "bambiui.json"));
  refuses(p, ["update"], [/bambiui\.json cannot be read: .*not a file/]);
});

test("lock: a run waits a few seconds for another one, --dry-run and list do not", async () => {
  const p = project();
  p.run("init");
  p.write(lock, "4242 someone\n");
  const before = tree(p.dir), begun = performance.now(), { code, err } = p.run("update", encode(design));
  assert.ok(performance.now() - begun > 4000);
  assert.equal(code, 1);
  assert.match(err, /process 4242/);
  assert.deepEqual(tree(p.dir), before);
  assert.deepEqual([p.run("update", encode(design), "--dry-run").code, p.run("list").code], [0, 0]);
  const waiting = start(p.dir, ["update", encode(design)]);
  await new Promise(done => setTimeout(done, 600));
  rmSync(join(p.dir, lock));
  assert.equal((await waiting).code, 0);
  assert.match(p.read("src/bambiui.css"), /--bui-button-height: 44px/);
});

test("lock: none is left when it cannot be made, and one that cannot be removed is reported", async () => {
  const p = project();
  p.run("init");
  const before = tree(p.dir);
  for (const call of ["writeFileSync", "closeSync"]) {
    const { code, err } = await start(p.dir, ["update", encode(design)], { LOCK: `${call}:error` });
    assert.deepEqual([tree(p.dir), code, err], [before, 1, "bambiui.json.lock cannot be written: no space left on device (ENOSPC). Nothing was written.\n"], call);
  }
  const { code, err } = await start(p.dir, ["update", encode(design)], { LOCK: "rmSync:error" });
  assert.deepEqual([code, p.has(lock)], [0, true]);
  assert.match(err, /^bambiui\.json\.lock cannot be removed: [^\n]+Delete it[^\n]+\n$/);
  assert.match(p.read("src/bambiui.css"), /--bui-button-height: 44px/);
});

test("lock: bambiui.json is read under the lock when it is also the design", async () => {
  const p = project();
  p.run("init");
  const config = JSON.parse(p.read("bambiui.json"));
  p.write("bambiui.json", JSON.stringify({ ...config, include: ["button"] }));
  p.write(lock, "4242\n");
  const waiting = start(p.dir, ["update", "bambiui.json"]);
  await new Promise(done => setTimeout(done, 700));
  // What the run that has the lock does before it ends.
  p.write("bambiui.json", JSON.stringify({ ...config, include: ["button", "card"] }));
  rmSync(join(p.dir, lock));
  assert.equal((await waiting).code, 0);
  assert.deepEqual(JSON.parse(p.read("bambiui.json")).include, ["button", "card"]);
  assert.match(p.read("src/bambiui.css"), /\.bui-card/);
});

test("lock: Ctrl+C lets a run that has the lock finish, and stops one that waits or reads a pipe", async () => {
  // Windows has no signals between processes: there, a kill ends the run at once, as in the tests above.
  if (process.platform === "win32") return;
  for (const signal of ["SIGINT", "SIGTERM"]) {
    const p = project();
    p.run("init");
    const result = await start(p.dir, ["update", encode(design)], { LOCK: `writeFileSync:${signal}` });
    assert.deepEqual([result.signal, p.has(lock)], [signal, false]);
    assert.match(p.read("src/bambiui.css"), /--bui-button-height: 44px/);
    execFileSync("mkfifo", [join(p.dir, "pipe")]);
    p.write("theirs", "4242\n");
    for (const args of [["update", "pipe"], ["update"]]) {
      if (args.length === 1) linkSync(join(p.dir, "theirs"), join(p.dir, lock));
      const child = spawn(process.execPath, [bin, ...args], { cwd: p.dir, stdio: "ignore" }), begun = performance.now();
      setTimeout(() => child.kill(signal), 500);
      assert.equal(await new Promise(done => child.on("close", (_, by) => done(by))), signal);
      assert.ok(performance.now() - begun < 2500, `${args.join(" ")} went on after ${signal}`);
    }
  }
});

test("lock: of two runs at the same moment, none that reports success is lost, in 50 trials", async () => {
  const lost = [];
  let both = 0;
  await sideBySide(Array.from({ length: 50 }, (_, trial) => async () => {
    const p = project();
    p.run("init");
    p.write("bambiui.json", JSON.stringify({ ...JSON.parse(p.read("bambiui.json")), include: ["button"] }));
    const go = join(work, `go${trial}`), names = ["card", "dialog"], runs = names.map(name => start(p.dir, ["add", name], { GO: go }));
    while (readdirSync(work).filter(name => name.startsWith(`go${trial}.`)).length < 2) await new Promise(done => setTimeout(done, 5));
    writeFileSync(go, "");
    const results = await Promise.all(runs), { include } = JSON.parse(p.read("bambiui.json")), css = p.read("src/bambiui.css");
    names.forEach((name, i) => {
      if (results[i].code === 0 ? !include.includes(name) || !css.includes(`.bui-${name}`) || !p.has(`src/components/bui/${name}.tsx`) : results[i].code !== 1 || p.has(`src/components/bui/${name}.tsx`)) lost.push(`trial ${trial}: ${name}, exit ${results[i].code} ${results[i].err}`);
    });
    if (results.every(({ code }) => code === 0)) both++;
    if (p.has(lock)) lost.push(`trial ${trial}: a lock is left`);
  }));
  assert.deepEqual(lost, []);
  assert.ok(both > 40, `both runs worked in ${both} trials`);
});

test("update keeps the fields of bambiui.json that this version does not know", () => {
  const p = project();
  p.run("init");
  const config = JSON.parse(p.read("bambiui.json"));
  p.write("bambiui.json", JSON.stringify({ $schema: "./schema.json", ...config, notes: ["mine"], output: { ...config.output, later: { a: 1 } } }));
  for (const args of [["update"], ["update", encode(design)], ["add", "card"], ["update", "--css", "src/other.css"]]) {
    assert.equal(p.run(...args).code, 0);
    const { $schema, notes, output } = JSON.parse(p.read("bambiui.json"));
    assert.deepEqual([$schema, notes, output.later], ["./schema.json", ["mine"], { a: 1 }], args.join(" "));
  }
  assert.equal(JSON.parse(p.read("bambiui.json")).output.css, "src/other.css");
  assert.match(p.run("update").out, /unchanged {2}bambiui\.json/);
});

test("every example typechecks and bundles in a project of its own", async () => {
  const p = project();
  p.run("init");
  assert.equal(p.run("add", ...list.map(({ id }) => id)).code, 0);
  symlinkSync(join(root, "node_modules"), join(p.dir, "node_modules"), "dir");
  p.write("src/main.tsx", `import "./bambiui.css";\n${list.map(({ id }, i) => `import * as c${i} from "./components/bui/${id}";`).join("\n")}\nconsole.log(${list.map((_, i) => `c${i}.Default`).join(", ")});\n`);
  p.write("src/css.d.ts", 'declare module "*.css";');
  const program = ts.createProgram([join(p.dir, "src/main.tsx"), join(p.dir, "src/css.d.ts")], { noEmit: true, strict: true, exactOptionalPropertyTypes: true, noUncheckedIndexedAccess: true, skipLibCheck: true, types: [], jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.ESNext, moduleResolution: ts.ModuleResolutionKind.Bundler, target: ts.ScriptTarget.ES2022 });
  assert.deepEqual(ts.getPreEmitDiagnostics(program).map(d => ts.flattenDiagnosticMessageText(d.messageText, "\n")), []);
  const { warnings } = await build({ absWorkingDir: p.dir, entryPoints: ["src/main.tsx"], bundle: true, write: false, outdir: "out", jsx: "automatic", logLevel: "silent" });
  assert.deepEqual(warnings.map(({ text }) => text), []);
});
