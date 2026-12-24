/* Builds the CLI and runs it as a person would, in throwaway projects. */
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, before, test } from "node:test";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import ts from "typescript";
import { create, encode, files, list } from "../app/token-studio/core.ts";

const root = fileURLToPath(new URL("../", import.meta.url)), bin = join(root, "cli/dist/bambiui.mjs");
const work = mkdtempSync(join(tmpdir(), "bambiui-cli-"));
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

test("every example typechecks and bundles in a project of its own", async () => {
  const p = project();
  p.run("init");
  assert.equal(p.run("add", ...list.map(({ id }) => id)).code, 0);
  symlinkSync(join(root, "node_modules"), join(p.dir, "node_modules"), "dir");
  p.write("src/main.tsx", `import "./bambiui.css";\n${list.map(({ id }, i) => `import * as c${i} from "./components/bui/${id}";`).join("\n")}\nconsole.log(${list.map((_, i) => `c${i}.Default`).join(", ")});\n`);
  p.write("src/css.d.ts", 'declare module "*.css";');
  const program = ts.createProgram([join(p.dir, "src/main.tsx"), join(p.dir, "src/css.d.ts")], { noEmit: true, strict: true, skipLibCheck: true, types: [], jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.ESNext, moduleResolution: ts.ModuleResolutionKind.Bundler, target: ts.ScriptTarget.ES2022 });
  assert.deepEqual(ts.getPreEmitDiagnostics(program).map(d => ts.flattenDiagnosticMessageText(d.messageText, "\n")), []);
  const { warnings } = await build({ absWorkingDir: p.dir, entryPoints: ["src/main.tsx"], bundle: true, write: false, outdir: "out", jsx: "automatic", logLevel: "silent" });
  assert.deepEqual(warnings.map(({ text }) => text), []);
});
