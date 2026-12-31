/* Builds the CLI and runs it as a person would, in throwaway projects. Families whose component is not built yet have a stand-in here: see repository.mjs. */
import assert from "node:assert/strict";
import { execFileSync, spawn, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { chmodSync, cpSync, existsSync, linkSync, lstatSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, readlinkSync, realpathSync, rmSync, statSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { after, before, test } from "node:test";
import { pathToFileURL } from "node:url";
import { build } from "esbuild";
import ts from "typescript";
import { create, encode, files, list, normalize } from "../app/token-studio/core.ts";
import { largest, spacious } from "../app/token-studio/fixtures/largest.mjs";
import { closure, exportsOf } from "../app/token-studio/sources.ts";
import { judge, packagesIn, spans, versionOf } from "./detect.ts";
import { repository, root, typescript } from "./repository.mjs";

const work = realpathSync.native(mkdtempSync(join(tmpdir(), "bambiui-cli-"))), bin = join(work, "bambiui.mjs"), copy = repository(join(work, "repository")), other = repository(join(work, "other")), odd = join(work, "stand-ins.mjs");
/** What the CLI in these tests delivers, by path: the repository's own files and the stand-ins. */
let sources;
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

before(() => {
  execFileSync(process.execPath, [...typescript, join(root, "scripts/build-cli.mjs")]);
  copy.complete();
  copy.build(bin);
  sources = copy.sources();
  // Another CLI, all of stand-ins: Avatar and Tabs are not there, files import each other through several others, and Input needs a package.
  const long = "-".repeat(200);
  other.plain();
  other.without(["avatar", "tabs"]);
  for (const [path, text] of Object.entries({
    "card.tsx": `export * from "./badge";\nimport * as kbd from "./kbd";\nimport { cx } from "./cx";\nexport const Card = [kbd, cx, "${long}"];\n`,
    "badge.tsx": `import { Kbd } from "./kbd";\nexport { cx } from "./cx";\nexport const Badge = [Kbd, "${long}"];\n`, "kbd.tsx": `import { join } from "./join";\nexport const Kbd = [join, "${long}"];\n`, "join.ts": `export const join = "${long}";\n`,
    "field.tsx": 'export { Input as FieldControl } from "./input";\nexport const Field = 1;\n', "input.tsx": 'import "@tanstack/react-table";\nexport const Input = 1;\n',
    "examples/dialog.tsx": '"use client";\nimport { Button } from "../button";\nexport const Default = () => <Button>Open</Button>;\n',
  })) writeFileSync(other.path(path), text);
  other.build(odd);
});
after(() => rmSync(work, { recursive: true, force: true }));

test("init writes the studio's own CSS from a design code", () => {
  const p = project(), { code, out } = p.run("init", encode(design));
  assert.equal(code, 0);
  assert.ok(p.read("src/bambiui.css").endsWith(files(design).css), "same bytes as the studio's bambiui.css");
  assert.ok(!p.has("src/bambiui.tailwind.css"));
  assert.match(out, /^ {2}npm install "@base-ui\/react@\^1\.8\.0"$/m);
  assert.equal(JSON.parse(p.read("bambiui.json")).components.button.height, 44);
  assert.equal(p.run("init").code, 1, "a second init is refused");
});

test("detects the app folder, Tailwind v4 and the package manager", () => {
  const p = project({ dependencies: { "@base-ui/react": "1.8.0" }, devDependencies: { tailwindcss: "^4.1.0" } }, ["src/app"]);
  p.write("pnpm-lock.yaml", "");
  assert.doesNotMatch(p.run("init").out, /Install/);
  assert.match(p.read("src/app/bambiui.tailwind.css"), /@theme inline/);
  assert.match(p.run("add", "table", "--examples").out, /^ {2}pnpm add "@tanstack\/react-table@\^9\.3\.7"$/m);
  assert.ok(p.has("src/components/bui/table.tsx") && p.has("src/components/bui/examples/table.tsx"));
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

test("the largest design goes through init and update, as a code and as a file, and one over the limit changes nothing", () => {
  const big = largest(), code = encode(big), { css, json } = files(big), inputs = { "code.txt": code, "big.json": json, "spacious.json": spacious(json) };
  // Windows takes no argument this long. There a code this long has to come from a file.
  for (const input of [...(process.platform === "win32" ? [] : [code]), ...Object.keys(inputs)]) for (const command of ["init", "update"]) {
    const p = project(), what = `${command} ${input.slice(0, 20)}`;
    for (const [path, text] of Object.entries(inputs)) p.write(path, text);
    if (command === "update") assert.equal(p.run("init").code, 0);
    const { code: status, err } = p.run(command, input);
    assert.equal(status, 0, `${what}: ${err}`);
    assert.deepEqual(normalize(JSON.parse(p.read("bambiui.json"))), big, `${what}: equal values`);
    assert.ok(p.read("src/bambiui.css").endsWith(css), `${what}: the studio's CSS`);
  }
  const p = project(), refused = command => {
    const { code: status, err } = p.run(command, "long.json");
    assert.equal(status, 1);
    assert.equal(err.trim(), `Could not read the design: too long, with ${(json.trim().length + 200_000).toLocaleString("en-US")} characters of at most 200,000.`);
  };
  p.write("long.json", json.replace("{", `{${" ".repeat(200_000)}`));
  refused("init");
  assert.ok(!p.has("bambiui.json") && !p.has("src/bambiui.css"), "init wrote nothing");
  p.run("init", encode(design));
  const before = [p.read("bambiui.json"), p.read("src/bambiui.css")];
  refused("update");
  assert.deepEqual([p.read("bambiui.json"), p.read("src/bambiui.css")], before, "update changed nothing");
});

/* ---------- what the project has ---------- */
const own = JSON.parse(readFileSync(join(root, "package.json"), "utf8")).dependencies, base = "@base-ui/react", tanstack = "@tanstack/react-table";
/** Writes files below a folder; an object becomes JSON. */
const put = (dir, tree) => { for (const [path, text] of Object.entries(tree)) { mkdirSync(dirname(join(dir, path)), { recursive: true }); writeFileSync(join(dir, path), typeof text === "string" ? text : JSON.stringify(text)); } };
const installed = (name, version) => ({ [`node_modules/${name}/package.json`]: { name, version } });
/** A workspace with the project in packages/ui, and the CLI run there. */
function workspace(tree, listed = {}) {
  const p = project({}, []), dir = join(p.dir, "packages/ui");
  put(p.dir, { "packages/ui/package.json": { name: "ui", dependencies: listed }, ...tree });
  mkdirSync(join(dir, "src"));
  const run = (...args) => { const r = spawnSync(process.execPath, [bin, ...args], { cwd: dir, encoding: "utf8", timeout: 30_000, killSignal: "SIGKILL" }); assert.equal(r.status, 0, r.stderr); return r.stdout; };
  return { ...p, dir, run, has: path => existsSync(join(dir, path)) };
}

test("versions: old packages are named with the found and the needed version, and nothing stops", () => {
  const p = project({ dependencies: { [base]: "^1.0.0", [tanstack]: "^8.0.0" } });
  put(p.dir, { ...installed(base, "1.0.0"), ...installed(tanstack, "8.21.3") });
  p.run("init");
  const { code, out, err } = p.run("add", "table", "--examples");
  assert.deepEqual([code, err], [0, ""]);
  assert.ok(out.includes(`
Check the versions of these packages:
  @base-ui/react: found 1.0.0, older than tested, so parts may be missing. Tested with ${own[base]}: use that or a later 1.x
  @tanstack/react-table: found 8.21.3, an older major version that does not work. Tested with ${own[tanstack]}: use that or a later 9.x
Update them:
  npm install "@base-ui/react@^${own[base]}" "@tanstack/react-table@^${own[tanstack]}"
`), out);
  const button = p.run("add", "button").out;
  assert.ok(button.includes("@base-ui/react: found 1.0.0") && !button.includes("tanstack"), "only what the written files import");
  assert.doesNotMatch(p.run("add", "table").out, /tanstack/, "only the example of Table needs TanStack Table");
  assert.match(p.run("update", "--dry-run").out, /Update it:\n {2}npm install "@base-ui\/react@/);
});

test("versions: 1.8.0 and later 1.x print nothing, 2.x and an unknown version do", () => {
  for (const [version, said] of [["1.8.0", null], ["1.8.1", null], ["1.10.0", null], ["1.9.0-beta.1", null], ["1.8.0-beta.1", /found 1\.8\.0-beta\.1, older than tested/], ["2.0.0", /found 2\.0\.0, a newer major version that is not tested\. Tested with 1\.8\.0: use that or a later 1\.x\n$/]]) {
    const p = project({ dependencies: { [base]: "latest" } });
    put(p.dir, installed(base, version));
    p.run("init");
    const { code, out } = p.run("add", "button");
    assert.equal(code, 0);
    if (said) assert.match(out, said); else assert.equal(out, "created  src/components/bui/cx.ts\ncreated  src/components/bui/button.tsx\nunchanged  src/bambiui.css\nunchanged  bambiui.json\n", version);
  }
  const p = project({ dependencies: { [base]: "latest" } });
  p.run("init");
  assert.match(p.run("add", "button").out, /@base-ui\/react: version unknown, package\.json asks for "latest" and it is not installed\. Tested with 1\.8\.0/);
  put(p.dir, { [`node_modules/${base}/package.json`]: "{ damaged" });
  assert.match(p.run("add", "button").out, /version unknown/, "a damaged package is not installed");
});

test("versions: what a range allows is compared, and what it leaves open is unknown", () => {
  const expected = {
    fine: ["1.8.0", "=1.8.0", "v1.8.0", "^1.8.0", "~1.8", "1.9.x", "1.9", "^1.9.0-rc.1", ">=1.8.0 <2", ">= 1.8.0 < 2.0.0", "~1.8.1 || ^1.10.0", "npm:@base-ui/react@^1.8.0", "workspace:^1.8.0", "1.8.0+build.5"],
    incompatible: ["0.x", "^0.9.0", "^0.0.3", "<1"],
    older: ["1.0.0", "~1.7.0", "1.7", "<1.8.0", "<=1.7", "^0.9 || 1.2", "1.8.0-beta.1", "~1.2 || 1.4.x"],
    newer: ["2.0.0", "^2.0.0", "2.0.0-beta.1", ">1", ">=2", "^2 || ^3"],
    unknown: ["*", "", "x", "^1.0.0", "1", ">=1.8.0", "^1 || ^2", "latest", "next", "workspace:*", "workspace:^", "workspace:~", "catalog:", "file:../ui", "link:../ui", "github:mui/base-ui#v1.8.0", "git+https://example.com/a.git", "npm:other@1.8.0", "https://example.com/1.8.0.tgz", ">=2 <1", "1.8.0 - 1.12.0", "1.8.0.1", "9".repeat(300)],
  };
  for (const [state, ranges] of Object.entries(expected)) for (const range of ranges) assert.equal(judge(own[base], versionOf([work], base, range).spans), state, `"${range}"`);
  for (const [range, state] of [["8.21.3", "incompatible"], ["9.0.0-beta.1", "older"], ["9.3.6", "older"], ["9.3.8", "fine"], ["10.0.0", "newer"]]) assert.equal(judge(own[tanstack], spans(range)), state, range);
  assert.deepEqual(spans("^0.2.3"), [{ min: [0, 2, 3, 1], end: [0, 3, 0, 0] }]);
});

test("versions: every package that a file of add imports has a tested version in this repository", () => {
  const p = project();
  p.run("init");
  assert.equal(p.run("add", ...list.map(({ id }) => id), "--examples").code, 0);
  const names = packagesIn(Object.keys(sources).map(path => p.read(`src/components/bui/${path}`)));
  assert.deepEqual(names.sort(), [base, tanstack]);
  for (const name of names) assert.match(own[name], /^\d+\.\d+\.\d+$/);
  const readme = readFileSync(join(root, "cli/README.md"), "utf8");
  assert.ok(readme.includes(`Tested with Base UI ${own[base]} and TanStack Table ${own[tanstack]}`), "the README names the same versions");
  assert.deepEqual(packagesIn(['import a from "./a";\nimport "@x/y/z.css";\nimport {\n  b,\n} from "b/c";\nexport * from "../d";\nconst e = import("e");\nimport f from "@/f";']), ["@x/y", "b", "e"]);
});

test("versions: the installed one counts, in a parent folder and behind a pnpm link too", () => {
  const p = workspace({ "pnpm-workspace.yaml": "packages:\n  - packages/*\n", ...installed(tanstack, "8.0.0") }, { [base]: "^1.8.0", [tanstack]: "^9.3.7" });
  put(p.dir, { "../../node_modules/.pnpm/base/package.json": { version: "1.2.0" } });
  mkdirSync(join(p.dir, "node_modules/@base-ui"), { recursive: true });
  linkFolder(join(p.dir, "../../node_modules/.pnpm/base"), join(p.dir, "node_modules", base));
  p.run("init");
  assert.match(p.run("add", "table", "--examples"), /react: found 1\.2\.0, older[^\n]+\n[^\n]+react-table: found 8\.0\.0, an older major[\s\S]*\n {2}pnpm add "@base-ui/);
});

const pnpmCatalogs = `packages:
  - "packages/*"   # members
catalog:
  # the version for all
  tailwindcss: ^4.1.0 # theme
  "@base-ui/react": "1.2.0"
catalogs:
  default-like:
    tailwindcss: ^3.4.0
  next:
    'tailwindcss': '4.0.0-beta.3'
`;
for (const [name, listed, tree, theme] of [
  ["a range", "^4.1.0", {}, true], ["an open range", ">=4", {}, true], ["latest", "latest", {}, true], ["version 3", "^3.4.0", {}, false], ["version 3 with a 4 in it", "3.4.4", {}, false],
  ["catalog:", "catalog:", { "pnpm-workspace.yaml": pnpmCatalogs }, true], ["catalog: with Windows line endings", "catalog:", { "pnpm-workspace.yaml": pnpmCatalogs.replaceAll("\n", "\r\n") }, true],
  ["a named catalog", "catalog:next", { "pnpm-workspace.yaml": pnpmCatalogs }, true], ["a named catalog with version 3", "catalog:default-like", { "pnpm-workspace.yaml": pnpmCatalogs }, false],
  ["a catalog of Yarn", "catalog:", { "package.json": { workspaces: ["packages/*"] }, ".yarnrc.yml": "catalog:\n  tailwindcss: 4.1.0\n" }, true],
  ["a catalog of Bun", "catalog:ui", { "package.json": { workspaces: { packages: ["packages/*"], catalogs: { ui: { tailwindcss: "^4" } } } } }, true],
  ["workspace:* that is installed", "workspace:*", { "pnpm-workspace.yaml": "", ...installed("tailwindcss", "4.1.0") }, true], ["latest that is version 3", "latest", { "package.json": { workspaces: ["packages/*"] }, ...installed("tailwindcss", "3.4.19") }, false],
  ["workspace:* that is not installed", "workspace:*", { "pnpm-workspace.yaml": "" }, null], ["a catalog that is missing", "catalog:gone", { "pnpm-workspace.yaml": pnpmCatalogs }, null],
  ["the default catalog under its own name", "catalog:", { "pnpm-workspace.yaml": "catalogs:\n  default:\n    tailwindcss: ^4.1.0\n" }, true], ["the default catalog by name", "catalog:default", { "pnpm-workspace.yaml": pnpmCatalogs }, true],
  ["a catalog of Bun at the top", "catalog:", { "package.json": { workspaces: ["packages/*"], catalog: { tailwindcss: "^4" } } }, true],
  ["a repository", "github:tailwindlabs/tailwindcss", {}, null], ["version 3 or 4", "^3 || ^4", {}, null], ["no text", 4, {}, true], ["null", null, {}, null],
]) test(`Tailwind: ${name} ${theme ? "is version 4" : theme === null ? "is unknown, and init says so" : "is not version 4"}`, () => {
  const p = workspace(tree, { [base]: "1.8.0", tailwindcss: listed }), out = p.run("init");
  assert.equal(p.has("src/bambiui.tailwind.css"), !!theme, out);
  assert.equal(out.includes("layer(components)"), !!theme, out);
  assert.equal(out.includes("The version of Tailwind CSS is unknown"), theme === null, out);
  if (theme === null) {
    assert.match(p.run(...out.match(/npx bambiui (update --tailwind .+)/)[1].split(" ")), /created {2}src\/bambiui\.tailwind\.css[\s\S]*@import "\.\/bambiui\.css" layer\(components\);/);
    assert.doesNotMatch(p.run("update"), /layer/);
    assert.doesNotMatch(workspace(tree, { [base]: "1.8.0", tailwindcss: listed }).run("init", "--no-tailwind"), /Tailwind/);
  }
  assert.equal(out.includes(`Tailwind CSS is not installed yet and package.json asks for "latest", so this is for version 4.`), name === "latest", out);
});

test("Tailwind: an installed version that is not 4 is named, and an insiders build is not taken for an old one", () => {
  for (const version of ["5.0.0", "0.0.0-insiders.4b450a"]) {
    const p = project({ dependencies: { [base]: "1.8.0", tailwindcss: "latest" } });
    put(p.dir, installed("tailwindcss", version));
    const { out } = p.run("init");
    assert.ok(out.includes(`\nThe theme is for Tailwind CSS 4, and version ${version} is installed.\nTo use it anyway, run this for the theme and its import:\n  npx bambiui update --tailwind src/bambiui.tailwind.css\n`) && !out.includes("not installed"), out);
  }
});

test("printed commands act on the project they are about, from the folder they are printed in", () => {
  for (const name of ["app", "apps/my.app-2"]) {
    const outer = project({ dependencies: { tailwindcss: "next" } });
    put(outer.dir, { [`${name}/package.json`]: { dependencies: { tailwindcss: "next" } } });
    const run = line => { const r = spawnSync(line.trim().replace("npx bambiui", `"${process.execPath}" "${bin}"`), { cwd: outer.dir, shell: true, encoding: "utf8" }); assert.equal(r.status, 0, `${line}\n${r.stderr}`); };
    outer.run("init");
    const before = contents(outer.dir), printed = outer.run("init", "--cwd", name).out.match(/^ {2}npx bambiui .+/gm);
    assert.equal(printed.length, 2);
    printed.forEach(run);
    const after = contents(outer.dir);
    for (const path of Object.keys(before)) assert.equal(after[path], before[path], path);
    assert.ok(after[`${name}/bambiui.tailwind.css`] && after[`${name}/components/bui/button.tsx`] && !after["src/bambiui.tailwind.css"]);
    for (const args of [["init"], ["add"]]) assert.match(outer.run(...args, "--cwd", name).err, /"npx bambiui (update|add button) --cwd [^\n]+app/);
    rmSync(join(outer.dir, name, "bambiui.json"));
    run(/"(npx bambiui init .*)" first/.exec(outer.run("update", "--cwd", name).err)[1]);
    assert.ok(outer.has(`${name}/bambiui.json`));
  }
});

/* The shells people paste into, with what they read a printed line from. The text of the CLI is all they get; folder names never pass through one here. */
const win = process.platform === "win32", powershell = file => ["-NoProfile", "-ExecutionPolicy", "Bypass", "-File", file];
const shells = win ? [
  ["powershell.exe", powershell, "ps1", line => `\uFEFF${line}\r\nexit $LASTEXITCODE\r\n`, ["-NoProfile", "-Command", "$PSVersionTable.PSVersion.ToString()"]], ["pwsh.exe", powershell, "ps1", line => `\uFEFF${line}\r\nexit $LASTEXITCODE\r\n`, ["-NoProfile", "-Command", "$PSVersionTable.PSVersion.ToString()"]],
  ["cmd.exe", file => ["/d", "/c", file], "cmd", line => `@chcp 65001 >nul\r\n@${line}\r\n`, ["/d", "/c", "ver"]], ["cmd.exe /v:on", file => ["/d", "/v:on", "/c", file], "cmd", line => `@chcp 65001 >nul\r\n@${line}\r\n`, ["/d", "/c", "ver"]],
] : [["sh", file => [file], "sh", line => `${line}\n`, ["-c", "uname -sr"]]];
const awkward = ["a b", "$HOME", "$app", "$(echo other)", "a`b", "%PATH%", "%USERNAME%", "%DECOY%", "!DECOY!", "a&b", "a^b", "(a)", "a;b", "a,b", "it's", "@a", "-a", "\u00e9 \u65e5\u672c"];
for (const [shell, ...rest] of shells) test(`printed commands: ${shell} runs them on the right project, whatever its folder and its CSS are called`, async t => {
  const [args, extension, script, version] = rest, program = shell.split(" ")[0], tools = join(work, `tools${count++}`), wrong = [];
  // In place of npx: hands its arguments on in the way npm's own files do.
  put(tools, {
    "npx.mjs": `process.argv.splice(1, 2, ${JSON.stringify(bin)});\nawait import(${JSON.stringify(pathToFileURL(bin).href)});\n`,
    "npx.cmd": `@"${process.execPath}" "%~dp0npx.mjs" %*\r\n`, "npx.ps1": `& "${process.execPath}" "$PSScriptRoot/npx.mjs" $args\r\nexit $LASTEXITCODE\r\n`, npx: `#!/bin/sh\nexec "${process.execPath}" "${join(tools, "npx.mjs")}" "$@"\n`,
  });
  chmodSync(join(tools, "npx"), 0o755);
  const env = Object.fromEntries(Object.entries(process.env).filter(([name]) => name.toUpperCase() !== "PATH"));
  Object.assign(env, { PATH: `${tools}${win ? ";" : ":"}${process.env.PATH}`, DECOY: "other", app: "other" });
  const found = spawnSync(program, version, { encoding: "utf8" });
  assert.equal(found.status, 0, `${program} is there`);
  t.diagnostic(`${shell}: ${found.stdout.trim()}`);
  const enter = (cwd, line) => new Promise(done => {
    const file = join(tools, `${count++}.${extension}`);
    writeFileSync(file, script(line));
    const child = spawn(program, args(file), { cwd, env, stdio: ["ignore", "pipe", "pipe"] });
    let said = "";
    for (const stream of [child.stdout, child.stderr]) stream.on("data", chunk => { said += chunk; });
    child.on("error", error => done(String(error)));
    child.on("close", code => done(code === 0 ? "" : `exit ${code}: ${said}`));
  });
  await sideBySide(["app", ...awkward].flatMap(name => (["app", "$(echo other)", "%DECOY%", "a b", "it's"].includes(name) ? ["command", "agent"] : ["command"]).map(from => async () => {
    const outer = project({ dependencies: { tailwindcss: "next" } }), inner = join(outer.dir, name), json = { dependencies: { tailwindcss: "next" } };
    put(outer.dir, { "other/package.json": json, [`${name}/package.json`]: json });
    outer.run("init");
    outer.run("init", "--cwd", "other");
    const request = JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name: "create_design", arguments: { target: "project", from: "defaults" } } });
    const out = from === "command" ? outer.run("init", `--cwd=${name}`, `--css=${name}/a.css`).out
      : JSON.parse(spawnSync(process.execPath, [bin, "mcp", "--no-open"], { cwd: inner, input: `${request}\n`, encoding: "utf8" }).stdout).result.content[0].text;
    const others = () => Object.fromEntries(Object.entries(contents(outer.dir)).filter(([path]) => !path.startsWith(`${name}/`)));
    const before = others(), steps = [...out.matchAll(/^.*?(?: in a terminal opened in (.+))?:\n {2}(npx bambiui .+)$/gm)];
    if (name === "a b" || name === "app") t.diagnostic(`${name}, ${from}:\n${steps.map(([text]) => text).join("\n")}`);
    const problems = steps.length === 2 ? [] : [`${steps.length} steps`];
    for (const [, place, line] of steps) problems.push(await enter(place ?? outer.dir, line));
    const after = contents(inner), theme = JSON.parse(after["bambiui.json"]).output.tailwind;
    if (JSON.stringify(others()) !== JSON.stringify(before)) problems.push("another project was changed");
    if (!after[theme]?.includes("@theme inline")) problems.push(`no theme at ${theme}`);
    if (!after["components/bui/button.tsx"]) problems.push("no button");
    if (problems.some(Boolean)) wrong.push(`${name}, ${from}: ${problems.filter(Boolean).join("; ")}\n${steps.map(([, , line]) => line).join("\n")}`);
  })));
  assert.deepEqual(wrong, []);
});

test("printed commands: a folder that is no plain word is named beside the command, not in it", () => {
  const p = project({ dependencies: { [base]: "1.8.0", tailwindcss: "next" } }, ["a b"]), dir = join(p.dir, "a b"), beside = ` in a terminal opened in ${dir}`;
  put(dir, { "package.json": { dependencies: { [base]: "1.8.0", tailwindcss: "next" } } });
  const run = (...args) => { const { out, err } = p.run(...args, "--cwd", "a b"); return out + err; };
  assert.equal(run("update"), `No bambiui.json here. Run "npx bambiui init"${beside} first.\n`);
  const out = run("init", "--css", "my styles/x.css");
  assert.ok(out.includes(`run this for the theme and its import${beside}:\n  npx bambiui update --tailwind bambiui.tailwind.css\n`) && out.includes(`\nThen add a component${beside}:\n  npx bambiui add button\n`), out);
  assert.equal(run("init"), `bambiui.json already exists. For a new design, use "npx bambiui update"${beside} with its design code after "update".\n`);
  assert.equal(run("add"), `Name at least one component, such as "npx bambiui add button"${beside}. See npx bambiui list.\n`);
  // In the project itself, only the name of the CSS counts.
  const inside = p.run("init", "--css", "my styles/x.css").out;
  assert.ok(inside.includes("its import:\n  npx bambiui update --tailwind bambiui.tailwind.css\n") && inside.includes("\nThen add a component:\n  npx bambiui add button\n"), inside);
  assert.match(p.run("update", "--tailwind", "bambiui.tailwind.css").out, /@import "\.\.\/bambiui\.tailwind\.css";\n {2}@import "\.\/x\.css" layer/);
});

test("a project folder that is a link belongs to the workspace it is in, not to the one the link is in", () => {
  const p = workspace({ "pnpm-workspace.yaml": pnpmCatalogs }, { [base]: "catalog:", tailwindcss: "catalog:" }), link = join(work, `link${count++}`);
  linkFolder(p.dir, link);
  const { stdout } = spawnSync(process.execPath, [bin, "init", "--cwd", link], { cwd: work, encoding: "utf8" });
  assert.match(stdout, /created {2}src\/bambiui\.tailwind\.css[^]*react: found 1\.2\.0/);
});

test("package.json: peer dependencies count as listed, and long text is cut", () => {
  const long = `github:${"x".repeat(80)}`, { out } = project({ peerDependencies: { [base]: "1.8.0", tailwindcss: long } }).run("init");
  assert.doesNotMatch(out, /Install what|Check the versions/);
  assert.ok(out.includes(`asks for "${long.slice(0, 60)}…" and`), out);
});

test("the CLI holds the tested versions and nothing else of the repository's package.json", () => {
  const dir = join(work, "versions"), built = repository(dir), text = readFileSync(join(root, "package.json"), "utf8");
  const make = (name, change) => { writeFileSync(join(dir, "package.json"), JSON.stringify(change(JSON.parse(text)))); return built.build(join(work, `${name}.mjs`)); };
  const same = make("same", all => all), other = make("other", all => ({ ...all, name: "x", scripts: { odd: "odd" }, devDependencies: {}, dependencies: { ...all.dependencies, next: "0.0.1", react: "0.0.1" } }));
  assert.ok(same === other, "a change elsewhere in package.json changed the bundle");
  assert.ok(make("raised", all => ({ ...all, dependencies: { ...all.dependencies, [base]: "1.77.0" } })).includes("1.77.0"));
});

test("Tailwind: a version from a catalog is raised in the catalog, not by the install command", () => {
  const p = workspace({ "pnpm-workspace.yaml": pnpmCatalogs }, { [base]: "catalog:" }), out = p.run("init");
  assert.match(out, /@base-ui\/react: found 1\.2\.0, older than tested[^\n]+\nRaise @base-ui\/react to \^1\.8\.0 in the catalog itself, then install again\.\n/);
  assert.doesNotMatch(out, /pnpm add|If pnpm/);
  // Here the command alone is enough, unless pnpm keeps to its default catalog.
  const own = tree => workspace(tree, { [base]: "1.2.0" }).run("init"), raise = /pnpm add "@base-ui\/react@\^1\.8\.0"\nIf pnpm refuses that or keeps an older version, it is because the default catalog in pnpm-workspace\.yaml allows an older @base-ui\/react\.\nThen raise @base-ui\/react to \^1\.8\.0 there, write "catalog:" as the version in package\.json and run pnpm install\.\n/;
  assert.match(own({ "pnpm-workspace.yaml": pnpmCatalogs }), raise);
  // A range can let in an old version and a good one. pnpm keeps the old one when it is the one that is installed.
  for (const [range, hint] of [["1.2.0", true], ["^1.0.0", true], ["~1.7.0", true], [">=1.0.0", true], ["*", true], ["^1.0.0 || ^2.0.0", true], ["1.8.0", false], ["^1.8.0", false], [">=1.8.0 <3", false], ["^2.0.0", false], ["latest", false]]) {
    const tree = { "pnpm-workspace.yaml": pnpmCatalogs.replace("1.2.0", range) }, old = { [`node_modules/${base}/package.json`]: { version: "1.0.0" } };
    for (const [name, listed, files] of [["missing", {}, {}], ["listed", { [base]: "1.0.0" }, {}], ["installed", { [base]: "^1.0.0" }, old]]) {
      const said = workspace({ ...tree, ...files }, listed).run("init");
      assert.deepEqual([/pnpm add "@base-ui/.test(said), raise.test(said), said.split("If pnpm refuses").length - 1], [true, hint, +hint], `${range}, ${name}: ${said}`);
    }
  }
  for (const tree of [{ "pnpm-workspace.yaml": pnpmCatalogs.replace("1.2.0", "^1.8.0") }, { "pnpm-workspace.yaml": "" }, { "package.json": { workspaces: ["packages/*"], catalog: { [base]: "1.2.0" } }, "bun.lock": "" }]) assert.doesNotMatch(own(tree), /raise/i);
});

test("Tailwind: the printed lines are for the folder of the CSS, and plain projects get the plain step", () => {
  const four = { dependencies: { [base]: "1.8.0", tailwindcss: "4.1.0" } };
  assert.ok(project(four).run("init").out.includes(`
Add these lines to your main CSS file, after @import "tailwindcss":
  @import "./bambiui.tailwind.css";
  @import "./bambiui.css" layer(components);
The paths are for a CSS file in src. Do not import bambiui.css anywhere else, or Tailwind utilities do nothing on the components.
`));
  assert.match(project(four).run("init", "--css", "styles/a.css", "--tailwind", "theme/b.css").out, /@import "\.\.\/theme\/b\.css";\n {2}@import "\.\/a\.css" layer\(components\);\nThe paths are for a CSS file in styles\./);
  const odd = process.platform === "win32" ? ["a'b.css", "a'b.css"] : ['a"b\\c.css', 'a\\"b\\\\c.css'];
  assert.ok(project(four).run("init", "--dry-run", "--css", odd[0], "--tailwind", "t.css").out.includes(`@import "./${odd[1]}" layer`), "a name as CSS text");
  const without = project(four), { out } = without.run("init", "--no-tailwind");
  assert.ok(out.includes('"tailwindcss":\n  @import "./bambiui.css" layer(components);') && !without.has("src/bambiui.tailwind.css"), out);
  const plain = project({ dependencies: { [base]: "1.8.0" } }).run("init").out;
  assert.ok(plain.includes("\nImport the CSS once, in your root layout or entry file:\n  src/bambiui.css\n") && !/layer|Tailwind/.test(plain), plain);
  assert.match(plain, /components stay light, also where your page turns dark with the system/);
});

const yarn1 = "# THIS IS AN AUTOGENERATED FILE. DO NOT EDIT THIS FILE DIRECTLY.\n# yarn lockfile v1\n";
for (const [name, tree, command] of [
  ["pnpm", { "pnpm-workspace.yaml": "packages: [packages/*]", "pnpm-lock.yaml": "" }, "pnpm add"], ["pnpm before its first install", { "pnpm-workspace.yaml": "packages: [packages/*]" }, "pnpm add"],
  ["npm", { "package.json": { workspaces: ["packages/*"] }, "package-lock.json": "{}" }, "npm install"], ["Yarn 1", { "package.json": { workspaces: { packages: ["packages/*"] } }, "yarn.lock": yarn1 }, "yarn add"],
  ["Bun", { "package.json": { workspaces: ["packages/*"] }, "bun.lock": "" }, "bun add"], ["Bun, before 1.2", { "package.json": { workspaces: ["packages/*"] }, "bun.lockb": "" }, "bun add"],
  ["the packageManager field", { "package.json": { workspaces: ["packages/*"], packageManager: "yarn@4.5.0" }, "package-lock.json": "{}" }, "yarn add"],
  ["the nearest one", { "package.json": { workspaces: ["packages/*"] }, "yarn.lock": "", "packages/ui/package-lock.json": "{}" }, "npm install"],
  ["a repository without a workspace", { ".git/HEAD": "", "bun.lock": "" }, "bun add"],
  ["no workspace and no repository", { "yarn.lock": "" }, "npm install"], ["an unknown packageManager", { ".git/HEAD": "", "package.json": { packageManager: "other@1" }, "pnpm-lock.yaml": "" }, "pnpm add"],
  ["a workspace above another one", { "yarn.lock": "", "packages/pnpm-workspace.yaml": "" }, "pnpm add"],
]) test(`package manager: a member gets the command of ${name}`, () => {
  assert.ok(workspace(tree).run("init").includes(`\n  ${command} "@base-ui/react@^1.8.0"\n`));
});

test("package manager: the root of a workspace needs a flag in pnpm and Yarn 1", () => {
  for (const [tree, command] of [[{ "pnpm-workspace.yaml": "" }, "pnpm add -w"], [{ "yarn.lock": yarn1 }, "yarn add -W"], [{ "yarn.lock": "__metadata:\n  version: 8\n" }, "yarn add"], [{ "package-lock.json": "{}" }, "npm install"], [{ "pnpm-lock.yaml": "" }, "pnpm add"]]) {
    const p = project({ workspaces: ["packages/*"] });
    put(p.dir, tree);
    assert.ok(p.run("init").out.includes(`\n  ${command} "@base-ui`), command);
  }
  const outer = project({ workspaces: ["packages/*"] });
  put(outer.dir, { "packages/ui/package.json": {}, "bun.lock": "" });
  const out = outer.run("init", "--cwd", "packages/ui").out;
  assert.ok(out.includes(`Install what the components use, in a terminal opened in ${join(outer.dir, "packages/ui")}:\n  bun add "`), out);
});

test("package manager: the home folder and what is above it do not decide", () => {
  const home = join(work, `home${count++}`), dir = join(home, "code/app");
  put(home, { "../yarn.lock": "", "yarn.lock": "", ".git/HEAD": "", "package.json": { workspaces: ["code/*"] }, ...installed(base, "1.0.0"), "code/app/package.json": { dependencies: { [tanstack]: "1.0.0" } } });
  try {
    const run = at => spawnSync(process.execPath, [bin, "init", "--dry-run"], { cwd: at, encoding: "utf8", env: { ...process.env, HOME: home, USERPROFILE: home } }).stdout;
    assert.match(run(dir), /\n {2}npm install "@base-ui/);
    assert.match(run(home), /\n {2}yarn add "@base-ui/, "a project in the home folder itself has its own lockfile");
  } finally { rmSync(join(work, "yarn.lock")); }
});

test("detection: files that cannot be used are passed over, without a crash or a wait", () => {
  const p = workspace({ "pnpm-workspace.yaml/folder": "", ".yarnrc.yml": `catalog:\n${" ".repeat(3_000_000)}x`, "package.json": "[]", [`node_modules/${base}/package.json`]: `{"version":"1.0.0","x":"${"x".repeat(1_100_000)}"}`, "node_modules/tailwindcss": "a file" }, { [base]: "catalog:", tailwindcss: "catalog:" });
  if (process.platform !== "win32") {
    mkdirSync(join(p.dir, "node_modules", base), { recursive: true });
    execFileSync("mkfifo", [join(p.dir, "node_modules", base, "package.json")]);
  }
  const start = performance.now(), out = p.run("init");
  assert.ok(performance.now() - start < 5000);
  assert.match(out, /@base-ui\/react: version unknown, package\.json asks for "catalog:"/);
  put(p.dir, { "package.json": { dependencies: "none", devDependencies: ["a"], peerDependencies: null } });
  assert.match(p.run("update"), /Install what the components use/);
});

test("line endings: a byte order mark or CRLF alone is unchanged, and the file keeps its bytes", () => {
  const p = project({ dependencies: { tailwindcss: "4.1.0" } }), paths = ["bambiui.json", "src/bambiui.css", "src/bambiui.tailwind.css", ...["cx.ts", "button.tsx", "examples/button.tsx"].map(name => `src/components/bui/${name}`)];
  p.run("init");
  p.run("add", "button", "--examples");
  for (const change of [text => `\uFEFF${text}`, text => text.replaceAll("\n", "\r\n"), text => `\uFEFF${text.replaceAll("\n", "\r\n")}`]) {
    const was = paths.map(p.read);
    paths.forEach((path, i) => p.write(path, change(was[i])));
    const before = tree(p.dir);
    for (const flags of flagSets) {
      const { code, out, err } = p.run("add", "button", "--examples", ...flags);
      assert.equal(code, 0, err);
      assert.equal(out.match(/^unchanged {2}/gm)?.length, 6, out);
    }
    assert.deepEqual(tree(p.dir), before);
    // A real change of the design still reaches CSS that is ours but for the mark.
    assert.match(p.run("update", encode(design)).out, /updated {2}src\/bambiui\.css/);
    p.run("update", encode(create()));
    paths.forEach((path, i) => p.write(path, was[i]));
  }
  p.write("src/components/bui/button.tsx", `\uFEFF${p.read("src/components/bui/button.tsx")}\r\n// mine\r\n`);
  const before = tree(p.dir), { code, err } = p.run("add", "button");
  assert.deepEqual([code, tree(p.dir)], [1, before]);
  assert.match(err, /hold something else:\n {2}src\/components\/bui\/button\.tsx/);
  p.write("src/components/bui/button.tsx", "x");
  p.run("add", "button", "--overwrite");
  p.write("src/components/bui/button.tsx", p.read("src/components/bui/button.tsx").replace("\n", "\r"));
  assert.equal(p.run("add", "button").code, 1, "a lone carriage return is a difference");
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
  assert.equal(p.run("add", "button", "--examples").code, 0);
  return { ...p, outside };
}
const outputs = [["css", "css/a.css"], ["tailwind", "tw/a.css"], ["component", "ui/button.tsx"], ["helper", "ui/cx.ts"], ["example", "ui/examples/button.tsx"], ["bambiui.json", "bambiui.json"]];
const isSource = what => ["component", "helper", "example"].includes(what);
/** The helper is needed by the component that is named, and not named itself. */
const command = what => (isSource(what) ? ["add", "button", "--examples"] : ["update", encode(design)]);

for (const [what, path] of outputs) {
  test(`links: refuses ${what} through a link to an existing file outside`, () => {
    const p = linked(), target = join(p.outside, "theirs");
    // The CLI's own older text, which it would replace without --overwrite.
    writeFileSync(target, isSource(what) ? "// theirs" : p.read(path) + (what === "bambiui.json" ? "" : "/* older */"));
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

test("collisions: CSS may lie in the components folder but cannot replace a component, dependency or example", () => {
  const p = project();
  assert.equal(p.run("init", "--css", "ui/dialog.tsx", "--tailwind", "ui/theme.css", "--components", "ui").code, 0);
  assert.equal(p.run("add", "button").code, 0);
  assert.equal(p.run("update", encode(design)).code, 0);
  assert.ok(p.has("ui/button.tsx") && p.read("ui/dialog.tsx").includes("--bui-button-height: 44px"));
  refuses(p, ["add", "table", "dialog"], /same file as the dialog component/);
  refuses(p, ["add", "table", "--css", "UI/Table.tsx"], /same file as the table component/);
  refuses(p, ["add", "field", "--examples", "--css", "ui/input.tsx"], /same file as the input component/);
  refuses(p, ["add", "field", "--examples", "--css", "ui/examples/field.tsx"], /same file as the field example/);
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

test("control characters: none from a design, package.json, an argument or an error is printed", () => {
  const bad = "x\u001b[2K\r\ncreated  src/forged.css\u0007\u007f\u009b\u202e\u2066\u200f", raw = /[^\P{Cc}\n]|[\u061c\u200e\u200f\u2028-\u202e\u2066-\u2069]/u, code = value => `bui1_${Buffer.from(JSON.stringify(value)).toString("base64url")}`;
  const p = project({ dependencies: { [base]: bad, tailwindcss: bad } });
  const design = extra => JSON.stringify({ ...JSON.parse(files(create()).json), ...extra });
  p.write("component.json", design({ components: { [bad]: { a: 1 } } }));
  p.write("token.json", design({ components: { button: { [bad]: 1 } } }));
  p.write("font.json", design({ components: { button: { fontFamily: bad } } }));
  const shown = [p.run("init"), p.run("add", "button"), p.run("update", "component.json"), p.run("update", "token.json"), p.run("update", "font.json"), p.run("update", code({ f: {}, c: { [bad]: { a: 1 } } })),
    p.run(bad), p.run("add", bad), p.run("update", bad), p.run("--cwd", bad, "update"), p.run(`--${bad}`), p.run("mcp", `--${bad}`), p.run("mcp", "--studio", bad)];
  const broken = JSON.parse(p.read("bambiui.json"));
  p.write("bambiui.json", JSON.stringify({ ...broken, components: { [bad]: { a: 1 } } }));
  shown.push(p.run("update"));
  shown.forEach(({ out, err }, i) => {
    assert.ok(out + err, `run ${i} says something`);
    assert.ok(!raw.test(out + err), `run ${i}: ${JSON.stringify(out + err)}`);
    assert.doesNotMatch(out + err, /^created {2}src\/forged/m, `run ${i} has a forged line`);
  });
  assert.match(shown[0].out, /asks for "x\\u001b\[2K\\u000d\\u000acreated/);
  assert.match(shown[2].err, /components\.x\\u001b/);
});

test("control characters: a message that forgets to escape one is still printed without it", () => {
  // No message of today does, so this puts one into a copy of the CLI.
  const copy = join(work, "forgetful.mjs"), text = readFileSync(bin, "utf8"), changed = text.replace("design systems for Base UI, in your project", "$&\\x9B\\u202E\\r").replace('Unknown command "', "$&\\x9B\\u202E\\r");
  writeFileSync(copy, changed);
  const [help, wrong] = [["--help"], ["nope"]].map(args => spawnSync(process.execPath, [copy, ...args], { encoding: "utf8" }));
  assert.match(help.stdout, /in your project\\u009b\\u202e\\u000d\n\n {2}bambiui init/);
  assert.match(wrong.stderr, /^Unknown command "\\u009b\\u202e\\u000dnope"/);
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
    if (name === "writeFileSync" && args[1].length < 100 || ++count !== Number(nth)) return real(...args);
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
  "add": [p => { p.run("init"); const config = JSON.parse(p.read("bambiui.json")); p.write("bambiui.json", JSON.stringify({ ...config, include: ["button"] })); }, ["add", "field", "--examples"], ["add", "field", "--examples"]],
  "add --overwrite": [p => { p.run("init"); p.run("add", "button", "--examples"); for (const name of ["button.tsx", "examples/button.tsx"]) p.write(`src/components/bui/${name}`, `// mine${"-".repeat(200)}`); rmSync(join(p.dir, "src/components/bui/cx.ts")); }, ["add", "button", "--examples", "--overwrite"], ["add", "button", "--examples", "--overwrite"]],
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

test("lock: a held lock blocks a component, its dependencies and its example together", () => {
  const p = project();
  assert.equal(p.run("init").code, 0);
  p.write(lock, "4242 someone\n");
  const before = tree(p.dir), { code, err } = p.run("add", "field", "--examples");
  assert.equal(code, 1);
  assert.match(err, /process 4242/);
  assert.deepEqual(tree(p.dir), before);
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

/* ---------- add ---------- */
const ui = "src/components/bui", published = JSON.parse(readFileSync(join(root, "app/token-studio/fixtures/showcases.json"), "utf8"));
/** What `init` writes, the same for each of these tests. */
let fresh;
/** Runs the other CLI in a project. */
const oddly = p => (...args) => { const { status, stdout, stderr } = spawnSync(process.execPath, [odd, ...args], { cwd: p.dir, encoding: "utf8" }); return { code: status, out: stdout, err: stderr }; };
/** A project that is set up, with these files in its components folder. */
function ready(files = {}) {
  const p = project({ dependencies: { [base]: "1.8.0", [tanstack]: "9.3.7" } });
  if (!fresh) { p.run("init"); fresh = contents(p.dir); } else put(p.dir, fresh);
  put(join(p.dir, ui), files);
  return { ...p, include: ids => p.write("bambiui.json", JSON.stringify({ ...JSON.parse(p.read("bambiui.json")), include: ids })) };
}
const installedIn = dir => contents(join(dir, ui));
const pick = paths => Object.fromEntries(paths.map(path => [path, sources[path]]));
const edited = path => `${sources[path]}\n// mine\n`;
const refusal = lines => `Nothing was written. ${lines}\n`;

test("add: each family alone brings exactly the files it imports, with the bytes of the repository, also into a folder of its own", async () => {
  const real = path => readFileSync(join(root, "app/token-studio/components", path)), built = list.map(({ id }) => id).filter(id => existsSync(join(root, "app/token-studio/components", `${id}.tsx`)));
  assert.ok(built.length >= 3);
  await sideBySide(built.flatMap(id => [["--components", "lib/my ui"], ["--examples"]].map(flags => async () => {
    const p = ready(), { code, out, err } = await start(p.dir, ["add", id, ...flags]), folder = flags[1] ?? ui, wanted = closure(sources, [`${id}.tsx`, ...(flags[0] === "--examples" ? [`examples/${id}.tsx`] : [])]);
    assert.equal(code, 0, err);
    assert.deepEqual(readdirSync(join(p.dir, folder), { recursive: true, withFileTypes: true }).filter(entry => entry.isFile()).map(entry => join(entry.parentPath, entry.name).slice(join(p.dir, folder).length + 1).replaceAll("\\", "/")).sort(), [...wanted].sort(), id);
    for (const path of wanted) assert.ok(readFileSync(join(p.dir, folder, path)).equals(real(path)), `${id}: the bytes of ${path}`);
    assert.deepEqual(out.match(/^created {2}.+/gm), wanted.map(path => `created  ${folder}/${path}`), "dependencies first");
    if (folder !== ui) assert.ok(!p.has(ui) && JSON.parse(p.read("bambiui.json")).output.components === folder);
  })));
  const field = ready();
  field.run("add", "field");
  assert.deepEqual(Object.keys(installedIn(field.dir)).sort(), ["cx.ts", "field.tsx", "input.tsx"]);
  // The CSS of all it needs is there, and only the family itself is added to the list.
  field.include(["badge"]);
  field.run("add", "field", "button");
  assert.deepEqual(JSON.parse(field.read("bambiui.json")).include.toSorted(), ["badge", "button", "field"]);
  for (const name of ["field", "input", "button", "badge"]) assert.ok(field.read("src/bambiui.css").includes(`.bui-${name}`), name);
});

test("add: families without a component are refused by name, with nothing written, also when others are ready", () => {
  const p = ready();
  p.include(["button"]);
  const before = tree(p.dir), run = oddly(p);
  for (const flags of flagSets) for (const names of [["button", "avatar", "field", "tabs"], ["avatar", "tabs"], ["cx", "avatar", "tabs"]]) {
    const { code, out, err } = run("add", ...names, "--examples", ...flags);
    assert.deepEqual([code, out, err, tree(p.dir)], [1, "", refusal("This version of bambiui has no component yet for: avatar, tabs."), before]);
  }
  assert.match(run("list").out, /\btabs\b/);
  // Empty is often used with Avatar and Button. Only one of them can be installed.
  assert.match(run("add", "empty").out, /\nGoes well with: button\. To install it:\n {2}npx bambiui add button\n/);
  // An example would come without the component it shows, so such a CLI is not built, and that family has to wait for the other one.
  const example = other.path("examples/button.tsx"), text = readFileSync(example, "utf8");
  writeFileSync(example, `import "../tabs";\n${text}`);
  try { assert.throws(() => other.build(join(work, "never.mjs")), /examples\/button\.tsx imports \.\.\/tabs, which is not one of the component sources/); } finally { writeFileSync(example, text); }
});

test("add: what files import is followed through other files, each once, and what a build must not contain stops it", () => {
  const p = ready(), run = oddly(p);
  assert.deepEqual(run("add", "card").out.match(/^created.+/gm), ["join.ts", "kbd.tsx", "cx.ts", "badge.tsx", "card.tsx"].map(path => `created  ${ui}/${path}`));
  // Card takes everything of Badge and Kbd, so their exports cannot be compared one by one.
  p.write(`${ui}/badge.tsx`, "export const Badge = 1;\n");
  p.write(`${ui}/kbd.tsx`, "export const Other = 1;\n");
  assert.match(run("add", "card").out, /^kept {2}src\/components\/bui\/badge\.tsx {2}\(yours differs; its exports cannot be told from its text, so nothing was checked\)$/m);
  // A kept file's own imports are the person's: join.ts was needed only by the Kbd that is not theirs any more.
  rmSync(join(p.dir, ui, "join.ts"));
  assert.equal(run("add", "card").code, 0);
  assert.ok(!p.has(`${ui}/join.ts`));
  // A second shared file is updated by its own name too.
  assert.match(run("add", "join").out, /^created {2}src\/components\/bui\/join\.ts\n$/);
  const joined = readFileSync(other.path("join.ts"), "utf8"), never = join(work, "never.mjs");
  try {
    writeFileSync(other.path("join.ts"), 'import { Badge } from "./badge";\nexport const join = Badge;\n');
    assert.throws(() => other.build(never), /import each other: (kbd\.tsx → join\.ts → badge\.tsx|badge\.tsx → kbd\.tsx → join\.ts|join\.ts → badge\.tsx → kbd\.tsx)/);
    rmSync(other.path("join.ts"));
    assert.throws(() => other.build(never), /kbd\.tsx imports \.\/join, which is not one of the component sources/);
  } finally { writeFileSync(other.path("join.ts"), joined); }
});

/* The table in docs/mvp/component-api.md#add: what is there, by how the command reaches it. mcp.test.mjs has the same without --overwrite. */
const saysImport = "import { cx } from \"./cx\";\nexport const Input = cx;\nexport const Mine = 1;\n";
for (const [name, args, path, text, flags, expected] of [
  ["named, same text", ["add", "input"], "input.tsx", () => sources["input.tsx"], [], { line: "unchanged" }],
  ["named, same text, --overwrite", ["add", "input"], "input.tsx", () => `\uFEFF${sources["input.tsx"].replaceAll("\n", "\r\n")}`, ["--overwrite"], { line: "unchanged" }],
  ["only needed, same text", ["add", "field"], "input.tsx", () => sources["input.tsx"].replaceAll("\n", "\r\n"), [], { line: "unchanged" }],
  ["only needed, same text, --overwrite", ["add", "field"], "input.tsx", () => sources["input.tsx"], ["--overwrite"], { line: "unchanged" }],
  ["named, different with every export", ["add", "input"], "input.tsx", () => saysImport, [], { refused: `These files exist and hold something else:\n  ${ui}/input.tsx  not written by this version of bambiui\nUse --overwrite to replace them, or choose another path.` }],
  ["named, different with every export, --overwrite", ["add", "input"], "input.tsx", () => saysImport, ["--overwrite"], { line: "updated", lost: "Mine" }],
  ["only needed, different with every export", ["add", "field"], "input.tsx", () => saysImport, [], { line: "kept", note: "(yours differs; only its exports were checked: Input)" }],
  ["only needed, different with every export, --overwrite", ["add", "field"], "input.tsx", () => saysImport, ["--overwrite"], { line: "kept", note: "(yours differs; only its exports were checked: Input)" }],
  ["named, different without an export", ["add", "input"], "input.tsx", () => "export const Mine = 1;\n", [], { refused: `These files exist and hold something else:\n  ${ui}/input.tsx  not written by this version of bambiui\nUse --overwrite to replace them, or choose another path.` }],
  ["named, different without an export, --overwrite", ["add", "input"], "input.tsx", () => "export const Mine = 1;\n", ["--overwrite"], { line: "updated", lost: "Mine" }],
  ...[[], ["--overwrite"]].map(flags => [`only needed, different without an export${flags.map(flag => `, ${flag}`)}`, ["add", "field"], "input.tsx", () => "export const Mine = 1;\n", flags, { refused: `These files are yours and lack what the new files import from them:\n  ${ui}/input.tsx  lacks Input; not written by this version of bambiui\n--overwrite replaces only what the command names. To replace them too, add to it: input --overwrite` }]),
  ["only needed, exports that cannot be told", ["add", "field"], "input.tsx", () => 'export * from "./mine";\n', ["--overwrite"], { line: "kept", note: "(yours differs; its exports cannot be told from its text, so nothing was checked)" }],
  ["named, exports that cannot be told, --overwrite", ["add", "input"], "input.tsx", () => 'export * from "./mine";\n', ["--overwrite"], { line: "updated", unknown: true }],
  ["a named example, different", ["add", "input", "--examples"], "examples/input.tsx", () => "export const Mine = 1;\n", [], { refused: `These files exist and hold something else:\n  ${ui}/examples/input.tsx  not written by this version of bambiui\nUse --overwrite to replace them, or choose another path.` }],
  ["a named example, different, --overwrite", ["add", "input", "--examples"], "examples/input.tsx", () => "export const Mine = 1;\n", ["--overwrite"], { line: "updated", lost: "Mine" }],
  ["an example that is not asked for", ["add", "input"], "examples/input.tsx", () => "export const Mine = 1;\n", ["--overwrite"], { line: null }],
]) test(`add, a file that is there: ${name}`, () => {
  const p = ready({ [path]: text() });
  p.include(["badge"]);
  const before = tree(p.dir), mine = p.read(`${ui}/${path}`), dry = p.run(...args, ...flags, "--dry-run");
  assert.deepEqual(tree(p.dir), before, "a dry run writes nothing");
  const { code, out, err } = p.run(...args, ...flags);
  if (expected.refused) {
    assert.deepEqual([code, out, err], [1, "", refusal(expected.refused)]);
    assert.deepEqual([dry.code, dry.err], [1, err], "a dry run says the same");
    return assert.deepEqual(tree(p.dir), before, "nothing was written, bambiui.json included");
  }
  assert.deepEqual([code, dry.code], [0, 0], err);
  const line = out.split("\n").find(line => line.includes(`${ui}/${path}`) && /^\w/.test(line));
  assert.equal(line, expected.line === null ? undefined : `${expected.line}  ${ui}/${path}${expected.note ? `  ${expected.note}` : ""}`, out);
  assert.equal(p.read(`${ui}/${path}`), expected.line === "updated" ? sources[path] : mine);
  assert.equal(dry.out.replaceAll("would write", "*").replaceAll("would no longer export", "no longer exports"), out.replace(/^(created|updated)(?= )/gm, "*"), "a dry run says the same");
  assert.equal(out.includes("no longer exports"), !!expected.lost, out);
  if (expected.lost) assert.ok(out.includes(`\n${ui}/${path} no longer exports: ${expected.lost}\n`), out);
  assert.equal(out.includes(`\nThe exports of your ${ui}/${path} cannot be told from its text, so look at what your app imports from it.\n`), !!expected.unknown, out);
  assert.doesNotMatch(out, /compatible|verified/);
});

test("add: --overwrite reaches only the named files, and both kinds of refusal come together", () => {
  const p = ready({ "input.tsx": edited("input.tsx"), "cx.ts": edited("cx.ts"), "field.tsx": edited("field.tsx") });
  const first = p.run("add", "field", "--overwrite");
  assert.equal(first.code, 0);
  assert.doesNotMatch(first.out, /can affect them/, "the kept helper has not changed");
  assert.deepEqual([p.read(`${ui}/field.tsx`), p.read(`${ui}/input.tsx`), p.read(`${ui}/cx.ts`)], [sources["field.tsx"], edited("input.tsx"), edited("cx.ts")]);
  p.write(`${ui}/field.tsx`, "// mine");
  p.write(`${ui}/cx.ts`, "// mine");
  const { code, err } = p.run("add", "field");
  assert.deepEqual([code, err.match(/^Nothing was written\. These files exist[^]*\n {2}[^\n]+field\.tsx {2}[^]*\nThese files are yours and lack[^]*\n {2}[^\n]+cx\.ts {2}lacks cx;[^]*add to it: cx --overwrite\n$/)?.length], [1, 1], err);
  assert.equal(p.run("add", "field", "cx", "input", "--overwrite").code, 0);
  assert.deepEqual(installedIn(p.dir), pick(["cx.ts", "field.tsx", "input.tsx"]));
});

test("add: a dependency that was moved away is written again at its place, and the moved file stays", () => {
  const p = ready();
  p.run("add", "field");
  put(p.dir, { "src/mine/input.tsx": p.read(`${ui}/input.tsx`) });
  rmSync(join(p.dir, ui, "input.tsx"));
  assert.match(p.run("add", "field").out, /^created {2}src\/components\/bui\/input\.tsx$/m);
  assert.equal(p.read("src/mine/input.tsx"), sources["input.tsx"]);
});

test("add: what goes well with a component is named when it is not there, and never installed", () => {
  const p = ready(), beside = /\nGoes well with: ([^.]+)\. To install (it|them):\n {2}npx bambiui (add .+)\n/;
  const first = p.run("add", "card").out.match(beside);
  assert.ok(!closure(sources, ["card.tsx"]).some(path => ["button.tsx", "field.tsx"].includes(path)), "Card imports neither; if it does one day, take another family here");
  assert.deepEqual(first?.slice(1), ["button, field", "them", "add button field"]);
  assert.ok(!p.has(`${ui}/button.tsx`) && !p.has(`${ui}/field.tsx`));
  assert.ok(p.read("src/bambiui.css").includes(".bui-field"), "its CSS is there");
  p.write(`${ui}/button.tsx`, "// any file counts");
  assert.deepEqual(p.run("add", "card").out.match(beside)?.slice(1), ["field", "it", "add field"]);
  assert.equal(p.run(...first[3].split(" "), "--overwrite").code, 0);
  assert.doesNotMatch(p.run("add", "card").out, beside);
  assert.doesNotMatch(p.run("add", "field").out, beside, "Input came along with Field");
});

test("add: works on a member of a workspace, and update and init never touch a component", () => {
  const p = workspace({ "pnpm-workspace.yaml": "packages:\n  - packages/*\n" }, { [base]: "1.8.0" });
  p.run("init");
  p.run("add", "field", "--examples");
  assert.deepEqual(installedIn(p.dir), pick(["cx.ts", "examples/field.tsx", "field.tsx", "input.tsx"]));
  for (const path of ["field.tsx", "examples/field.tsx", "input.tsx", "cx.ts"]) writeFileSync(join(p.dir, ui, path), "// mine");
  const mine = installedIn(p.dir);
  for (const args of [["update"], ["update", encode(design)], ["update", "--overwrite", "--examples"], ["init", "--css", "other.css", "--overwrite", "--examples"]]) {
    if (args[0] === "init") rmSync(join(p.dir, "bambiui.json"));
    assert.doesNotMatch(p.run(...args), /components\/bui/);
    assert.deepEqual(installedIn(p.dir), mine, args.join(" "));
  }
});

test("add: names the packages of the files it writes, and not of one it keeps", () => {
  const p = project();
  p.run("init");
  assert.doesNotMatch(p.run("add", "table").out, /tanstack/);
  assert.match(p.run("add", "table", "--examples").out, /\n {2}npm install "@base-ui\/react@\^1\.8\.0" "@tanstack\/react-table@\^9\.3\.7"\n/);
  assert.ok(!p.has("node_modules"));
  const k = project(), add = () => oddly(k)("add", "field").out;
  k.run("init");
  assert.match(add(), /npm install .*"@tanstack\/react-table@/);
  k.write(`${ui}/input.tsx`, 'import "left-pad";\nexport const Input = 2;\n');
  assert.match(add(), /^kept {2}src\/components\/bui\/input\.tsx[^]*\n {2}npm install "@base-ui\/react@\^1\.8\.0"\n/m);
  // An older version in pnpm's default catalog can get in the way of the command.
  for (const [version, raised] of [["^8.21.3", true], ["^9.0.0", true], ["^8.0.0 || ^9.0.0", true], ["^9.3.7", false], ["^10.0.0", false]]) for (const listed of [{}, { [tanstack]: "^8.0.0" }]) {
    const w = workspace({ "pnpm-workspace.yaml": `packages:\n  - packages/*\ncatalog:\n  "${tanstack}": ${version}\n` }, { [base]: "1.8.0", ...listed });
    w.run("init");
    const out = w.run("add", "table", "--examples");
    assert.match(out, /pnpm add "@tanstack\/react-table@\^9\.3\.7"/);
    assert.equal(out.includes("allows an older @tanstack/react-table.\nThen raise @tanstack/react-table to ^9.3.7 there, "), raised, out);
  }
  // One package is missing and the other one old: each is named once in each place.
  const w = workspace({ "pnpm-workspace.yaml": `packages:\n  - packages/*\ncatalog:\n  "${base}": 1.0.0\n  "${tanstack}": ^8.21.3\n` }, { [tanstack]: "^8.0.0" });
  w.run("init");
  const out = w.run("add", "table", "--examples");
  assert.ok(out.includes('Install what the components use:\n  pnpm add "@base-ui/react@^1.8.0"\n') && out.includes('Update it:\n  pnpm add "@tanstack/react-table@^9.3.7"\n'), out);
  assert.deepEqual([out.split("If pnpm refuses").length, out.split("allows an older @base-ui/react and @tanstack/react-table.\nThen raise @base-ui/react to ^1.8.0 and @tanstack/react-table to ^9.3.7 there, ").length], [2, 2], out);
});

test("add: a run that stops after it replaced files says what those no longer export, and only those", async () => {
  const mine = { "cx.ts": `${edited("cx.ts")}export const other = 1;\n`, "button.tsx": published.button, "input.tsx": published.input }, args = ["add", "cx", "button", "input", "--overwrite"];
  const lost = id => `${ui}/${id}.tsx no longer exports: ${exportsOf(published[id]).join(", ")}.`, helper = `${ui}/cx.ts no longer exports: other. The components in your project import ${ui}/cx.ts, so this change can affect them, the ones you edited too.`;
  let replaced = 0;
  for (let nth = 1; replaced < 3; nth++) {
    const p = ready(mine), { code, out, err } = await start(p.dir, args, { FAIL: `renameSync:${nth}:error` }), now = installedIn(p.dir);
    replaced = Object.keys(mine).filter(path => now[path] !== mine[path]).length;
    if (code === 0) { assert.ok(replaced === 3 && nth > 3, "all of them were replaced one by one"); break; }
    assert.deepEqual([code, out], [1, ""]);
    for (const [path, text] of [["cx.ts", helper], ["button.tsx", lost("button")], ["input.tsx", lost("input")]]) assert.equal(err.includes(text), now[path] !== mine[path], `${path}, rename ${nth}: ${err}`);
    assert.equal(err.trimEnd().split("\n").length, 1);
  }
});

test("add: a file whose name differs in upper and lower case is named as it is, and the message says what Linux makes of it", () => {
  const p = ready({ "Button.tsx": edited("button.tsx") }), same = p.has(`${ui}/button.tsx`), note = `\n${ui}/Button.tsx differs from button.tsx in upper and lower case. On Linux, an import of "./button" does not find it, so rename it.\n`;
  if (!same) { // a disk that tells them apart: two files
    assert.match(p.run("add", "button").out, /^created {2}src\/components\/bui\/button\.tsx$/m);
    return assert.deepEqual(installedIn(p.dir), { ...pick(["button.tsx", "cx.ts"]), "Button.tsx": edited("button.tsx") });
  }
  assert.ok(p.run("add", "button").err.includes(`\n  ${ui}/Button.tsx  not written`));
  for (const [state, ...flags] of [["would write", "--overwrite", "--dry-run"], ["updated", "--overwrite"], ["unchanged"]]) {
    const { code, out } = p.run("add", "button", ...flags);
    assert.ok(code === 0 && out.includes(`${state}  ${ui}/Button.tsx\n`) && out.includes(note), out);
  }
  assert.deepEqual(installedIn(p.dir), { "Button.tsx": sources["button.tsx"], "cx.ts": sources["cx.ts"] });
  assert.ok(!p.run("add", "input").out.includes("upper and lower case"));
});

/** Runs `work` while the names in a folder cannot be listed, though its files can be opened by name. chmod does not close a folder on Windows, so there everyone loses the right to list it. */
function unlisted(folder, work) {
  const windows = process.platform === "win32", rights = (...change) => execFileSync("icacls", [folder, ...change], { stdio: "pipe" });
  if (windows) rights("/deny", "*S-1-1-0:(RD)"); else chmodSync(folder, 0o311);
  try {
    assert.throws(() => readdirSync(folder), /EACCES|EPERM/, "the folder of this test can still be listed");
    return work();
  } finally { if (windows) rights("/remove:d", "*S-1-1-0"); else chmodSync(folder, 0o755); }
}

test("add: a folder whose names cannot be listed stops the run with its path and the reason, and nothing is written", () => {
  const mine = { "button.tsx": edited("button.tsx"), "cx.ts": sources["cx.ts"] };
  for (const [files, folder, ...args] of [
    [mine, ui, "button"], [{ ...mine, "button.tsx": sources["button.tsx"] }, ui, "button"], [mine, ui, "cx"], [mine, ui, "input"],
    // Without the list, nobody could say that Button.tsx is the file that a disk without upper and lower case replaces.
    [{ "Button.tsx": mine["button.tsx"], "cx.ts": mine["cx.ts"] }, ui, "button"],
    [{ ...mine, "button.tsx": sources["button.tsx"], "examples/button.tsx": edited("examples/button.tsx") }, `${ui}/examples`, "button", "--examples"],
  ]) for (const flags of flagSets) {
    const p = ready(files), before = tree(p.dir), { code, out, err } = unlisted(join(p.dir, folder), () => p.run("add", ...args, ...flags));
    assert.match(err, new RegExp(`^The components path ${folder} cannot be listed: (permission denied \\(EACCES\\)|operation not permitted \\(EPERM\\))\\. Nothing was written\\.\n$`));
    assert.deepEqual([code, out, tree(p.dir)], [1, "", before], [...args, ...flags].join(" "));
  }
});

/* ---------- the shared helper ---------- */
test("add cx: writes that one file when it is missing, and changes nothing when it is the same", () => {
  for (const folder of [ui, "lib/own"]) {
    const p = ready();
    p.include(["badge"]);
    if (folder !== ui) p.run("update", "--components", folder);
    const before = contents(p.dir);
    assert.equal(p.run("add", "cx", "--dry-run").out, `would write  ${folder}/cx.ts\n`);
    assert.deepEqual(contents(p.dir), before);
    assert.equal(p.run("add", "cx").out, `created  ${folder}/cx.ts\n`);
    assert.deepEqual(contents(p.dir), { ...before, [`${folder}/cx.ts`]: sources["cx.ts"] });
    const after = tree(p.dir);
    for (const flags of flagSets) assert.deepEqual([p.run("add", "cx", ...flags).out, tree(p.dir)], [`unchanged  ${folder}/cx.ts\n`, after]);
  }
});

test("add cx: a different one is refused, and --overwrite replaces that file alone and warns", () => {
  const p = ready();
  p.run("add", "field", "--examples");
  p.include(["badge"]);
  p.write("src/bambiui.css", `${p.read("src/bambiui.css")}/* older */`);
  for (const path of ["cx.ts", "field.tsx", "examples/field.tsx"]) p.write(`${ui}/${path}`, edited(path));
  p.write(`${ui}/cx.ts`, `${edited("cx.ts")}export const other = 1;\n`);
  const before = contents(p.dir), warning = `\n${ui}/cx.ts no longer exports: other\n\nThe components in your project import ${ui}/cx.ts, so this change can affect them, the ones you edited too.\n`;
  for (const flags of [[], ["--dry-run"]]) assert.deepEqual([p.run("add", "cx", ...flags), contents(p.dir)], [{ code: 1, out: "", err: refusal(`These files exist and hold something else:\n  ${ui}/cx.ts  not written by this version of bambiui\nUse --overwrite to replace them, or choose another path.`) }, before]);
  assert.equal(p.run("add", "cx", "--overwrite", "--dry-run").out, `would write  ${ui}/cx.ts\n${warning.replace("no longer exports", "would no longer export")}`);
  assert.deepEqual(contents(p.dir), before);
  assert.equal(p.run("add", "cx", "--overwrite").out, `updated  ${ui}/cx.ts\n${warning}`);
  assert.deepEqual(contents(p.dir), { ...before, [`${ui}/cx.ts`]: sources["cx.ts"] });
});

test("add cx: an option for other files is refused, not ignored", () => {
  const p = ready(), before = tree(p.dir);
  for (const [flags, said] of [[["--css", "new.css"], "--css would do nothing. Leave it out."], [["--tailwind", "a.css", "--examples"], "--tailwind and --examples would do nothing. Leave them out."], [["--no-tailwind", "--dry-run"], "--no-tailwind would do nothing. Leave it out."]]) assert.deepEqual([p.run("add", "cx", ...flags), tree(p.dir)], [{ code: 1, out: "", err: refusal(`"npx bambiui add cx" writes only that file, so ${said}`) }, before]);
  assert.equal(p.run("add", "cx", "button", "--css", "new.css").code, 0);
  assert.ok(p.has("new.css"));
});

test("add cx: it is no family, and links, the lock and an unreadable file stop it as they stop any other", async () => {
  const p = linked(), at = join(p.dir, "ui/cx.ts");
  assert.equal(list.length, 52);
  assert.ok(!list.some(({ id }) => id === "cx") && !/\bcx\b/.test(p.run("list").out) && !JSON.parse(p.read("bambiui.json")).include?.includes("cx"));
  rmSync(at);
  linkFile(join(p.outside, "cx.ts"), at);
  refuses(p, ["add", "cx"], [join(p.outside, "cx.ts"), "--cwd"], [p.outside, p.dir]);
  rmSync(at);
  mkdirSync(at);
  refuses(p, ["add", "cx"], /^The cx helper path ui\/cx\.ts cannot be read: it is not a file\./);
  refuses(p, ["add", "button"], /^The cx helper path ui\/cx\.ts cannot be read/);
  rmSync(at, { recursive: true });
  if (process.platform !== "win32") {
    writeFileSync(at, "// mine");
    chmodSync(at, 0);
    try { for (const flags of flagSets) { const { code, err } = p.run("add", "cx", ...flags); assert.deepEqual([code, err], [1, "The cx helper path ui/cx.ts cannot be read: permission denied (EACCES).\n"]); } } finally { chmodSync(at, 0o644); }
    rmSync(at);
  }
  p.write(lock, "4242\n");
  const before = tree(p.dir), held = await start(p.dir, ["add", "cx"], { HURRY: "1" });
  assert.deepEqual([held.code, tree(p.dir)], [1, before]);
  assert.match(held.err, /^Nothing was written: bambiui\.json\.lock/);
});

/* ---------- from the examples of 0.3 to 0.5, with the texts those releases wrote ---------- */
const unedited = "an example of bambiui 0.3 to 0.5, not edited";
test("migration: an old example is recognized, refused, and replaced only by name", () => {
  for (const [id, text] of [["button", published.button], ["button", `\uFEFF${published.button.replaceAll("\n", "\r\n")}`], ["dialog", published.dialog], ["field", published.field]]) {
    const p = ready({ [`${id}.tsx`]: text }), before = tree(p.dir), { code, err } = p.run("add", id);
    assert.deepEqual([code, err, tree(p.dir)], [1, refusal(`These files exist and hold something else:\n  ${ui}/${id}.tsx  ${unedited}\nUse --overwrite to replace them, or choose another path.`), before]);
    const { out } = p.run("add", id, "--examples", "--overwrite");
    assert.ok(out.includes(`\n${ui}/${id}.tsx no longer exports: ${exportsOf(published[id]).join(", ")}\n`), out);
    assert.deepEqual([p.read(`${ui}/${id}.tsx`), p.read(`${ui}/examples/${id}.tsx`)], [sources[`${id}.tsx`], sources[`examples/${id}.tsx`]]);
    // The names an app imported are in the example.
    for (const name of exportsOf(published[id])) assert.ok(exportsOf(sources[`examples/${id}.tsx`]).includes(name), `${id}: ${name}`);
  }
});

test("migration: the example of each family exports every name of the published one", () => {
  assert.equal(Object.keys(published).length, 52);
  for (const [id, text] of Object.entries(published)) {
    const now = new Set(exportsOf(sources[`examples/${id}.tsx`]));
    assert.deepEqual(exportsOf(text).filter(name => !now.has(name)), [], id);
  }
});

test("migration: an edited example is not called unedited, and another file is not called an example", () => {
  assert.match(ready({ "button.tsx": published.button.replace("Save changes", "Send") }).run("add", "button").err, /button\.tsx {2}looks like a bambiui example, edited or copied from the studio\n/);
  assert.match(ready({ "button.tsx": "export const Default = () => null;\n" }).run("add", "button").err, /not written by this version of bambiui/);
});

test("migration: old and new side by side, other families, and an example that needs a component with an old name", () => {
  const p = ready({ "button.tsx": published.button });
  assert.equal(p.run("add", "field").code, 0, "Field does not import Button");
  assert.equal(p.read(`${ui}/button.tsx`), published.button);
  const only = ready({ "button.tsx": published.button });
  assert.equal(only.run("add", "button", "--components", "src/components/bambi").code, 0);
  assert.deepEqual([JSON.parse(only.read("bambiui.json")).output.components, only.read(`${ui}/button.tsx`), only.has("src/components/bambi/cx.ts")], ["src/components/bambi", published.button, true]);
  // An example that shows Button, whatever the real ones show.
  const q = ready({ "button.tsx": published.button }), run = oddly(q);
  assert.equal(run("add", "dialog").code, 0);
  const before = tree(q.dir);
  for (const flags of flagSets) {
    const { code, err } = run("add", "dialog", "--examples", ...flags);
    assert.deepEqual([code, err, tree(q.dir)], [1, refusal(`These files are yours and lack what the new files import from them:\n  ${ui}/button.tsx  lacks Button; ${unedited}\n--overwrite replaces only what the command names. To replace them too, add to it: button --overwrite`), before]);
  }
  assert.equal(run("add", "dialog", "button", "--examples", "--overwrite").code, 0);
  assert.equal(q.read(`${ui}/button.tsx`), readFileSync(other.path("button.tsx"), "utf8"));
});

// The bambiui.json that each release wrote, with the examples it had, in one project.
test("migration: a whole project of each release keeps its design and its files, until they are named with --overwrite", { concurrency: 4 }, async t => {
  await Promise.all(["0.3.0", "0.4.0", "0.5.0", "0.5.1"].map(release => t.test(release, async () => {
    const config = readFileSync(join(root, `app/token-studio/fixtures/${release}.json`), "utf8"), was = JSON.parse(config), ids = Object.keys(was.components), texts = Object.fromEntries(ids.map(id => [`${id}.tsx`, published[id]]));
    const p = project({ dependencies: { [base]: "1.8.0", [tanstack]: "9.3.7" } }, []), folder = was.output.components, run = (...args) => start(p.dir, args), installed = () => contents(join(p.dir, folder)), design = () => { const { foundation, components } = JSON.parse(p.read("bambiui.json")); return { foundation, components }; };
    assert.equal(ids.length, release === "0.3.0" ? 38 : 52);
    p.write("bambiui.json", config);
    put(join(p.dir, folder), texts);
    assert.equal((await run("update")).code, 0);
    assert.deepEqual([installed(), design()], [texts, { foundation: was.foundation, components: was.components }], "update changes neither");
    const before = tree(p.dir);
    for (const flags of [[], ["--examples"], ["--dry-run"]]) {
      const { code, err } = await run("add", ...ids, ...flags);
      assert.deepEqual([code, tree(p.dir)], [1, before]);
      for (const id of ids) assert.ok(err.includes(`\n  ${folder}/${id}.tsx  ${unedited}\n`), id);
    }
    // A family that this release did not have comes beside them.
    if (release === "0.3.0") assert.equal((await run("add", "card")).code, 0);
    const { code, out, err } = await run("add", ...ids, "--examples", "--overwrite");
    assert.equal(code, 0, err);
    for (const id of ids) assert.ok(out.includes(`\n${folder}/${id}.tsx no longer exports: ${exportsOf(published[id]).join(", ")}\n`), id);
    assert.deepEqual(installed(), pick(closure(sources, [...ids.flatMap(id => [`${id}.tsx`, `examples/${id}.tsx`]), ...(release === "0.3.0" ? ["card.tsx"] : [])])));
    assert.deepEqual(design(), { foundation: was.foundation, components: was.components });
    // The same command again.
    const after = tree(p.dir), again = await run("add", ...ids, "--examples");
    assert.equal(again.code, 0);
    assert.doesNotMatch(again.out, /^(created|updated|kept) /m);
    assert.deepEqual(tree(p.dir), after);
    // 0.5.1 by mistake writes a family that is not there yet as an example. Its name with --overwrite makes it a component, and the others stay.
    p.write(`${folder}/dialog.tsx`, published.dialog);
    assert.ok((await run("add", "dialog")).err.includes(`dialog.tsx  ${unedited}`));
    assert.equal((await run("add", "dialog", "--overwrite")).code, 0);
    assert.deepEqual(tree(p.dir), after);
  })));
});

test("the bundle has only the files that docs/licensing.md puts under MIT", () => {
  const bundle = readFileSync(join(root, "cli/dist/bambiui.mjs"), "utf8"), license = readFileSync(join(root, "docs/licensing.md"), "utf8").split(/^## /m).find(text => text.startsWith("bambiui CLI 0.3"));
  // esbuild names each file before its code.
  const files = [...new Set([...bundle.matchAll(/^\/\/ ((?!<)[^\s:]+\/[^\s:]+\.[a-z]+)$/gm)].map(([, path]) => path.replace(/^(\.\.\/)+/, "")))].filter(path => !path.startsWith("cli/")).sort();
  assert.deepEqual(files, ["catalog.ts", "core.ts", ...["color-engine.ts", "color-math.ts", "schema.ts", "units.ts"].map(name => `foundation/${name}`), "sources.ts"].map(name => `app/token-studio/${name}`));
  for (const path of files) assert.ok(license.includes(`${path.replace(/^.*\//, "")}\``), path);
  for (const path of ["app/token-studio/components/", "cx.ts", "components/examples/", "cli/LICENSE", "scripts/build-cli.mjs"]) assert.ok(license.includes(path), path);
});

test("the packed CLI installs the repository's bytes, and holds the hashes of the 52 published examples", async () => {
  const packed = join(root, "cli/dist/bambiui.mjs"), text = readFileSync(packed, "utf8"), p = ready(), folder = join(root, "app/token-studio/components");
  const paths = readdirSync(folder, { recursive: true }).map(path => path.replaceAll("\\", "/")).filter(path => /\.tsx?$/.test(path)), built = list.map(({ id }) => id).filter(id => paths.includes(`${id}.tsx`));
  const { status, stderr } = spawnSync(process.execPath, [packed, "add", ...built, "--examples"], { cwd: p.dir, encoding: "utf8" });
  assert.equal(status, 0, stderr);
  assert.deepEqual(installedIn(p.dir), Object.fromEntries(closure(sources, built.flatMap(id => [`${id}.tsx`, `examples/${id}.tsx`])).map(path => [path, readFileSync(join(folder, path), "utf8")])));
  assert.deepEqual(Object.keys(published).sort(), list.map(({ id }) => id).sort());
  for (const [id, old] of Object.entries(published)) assert.ok(text.includes(createHash("sha256").update(old).digest("hex")), id);
});

/** The strictest types a project can ask for, and a bundle, from src/main.tsx. `@/` is its src folder. */
async function strict(p) {
  p.write("tsconfig.json", JSON.stringify({ compilerOptions: { paths: { "@/*": ["./src/*"] } } }));
  p.write("src/css.d.ts", 'declare module "*.css";');
  const program = ts.createProgram([join(p.dir, "src/main.tsx"), join(p.dir, "src/css.d.ts")], { noEmit: true, strict: true, exactOptionalPropertyTypes: true, noUncheckedIndexedAccess: true, skipLibCheck: true, types: [], paths: { "@/*": [join(p.dir, "src/*")] }, jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.ESNext, moduleResolution: ts.ModuleResolutionKind.Bundler, target: ts.ScriptTarget.ES2022 });
  assert.deepEqual(ts.getPreEmitDiagnostics(program).map(d => ts.flattenDiagnosticMessageText(d.messageText, "\n")), []);
  const { warnings } = await build({ absWorkingDir: p.dir, entryPoints: ["src/main.tsx"], bundle: true, write: false, outdir: "out", jsx: "automatic", logLevel: "silent" });
  assert.deepEqual(warnings.map(({ text }) => text), []);
}

test("init: the hint for dark popups typechecks as printed, with the installed Dialog and with Base UI by itself", async () => {
  const p = project(), hints = p.run("init").out.match(/<\w*Dialog[^\n]*\}>/g);
  assert.deepEqual(hints?.map(hint => hint.split(" ")[0]), ["<DialogPopup", "<Dialog.Portal"]);
  p.run("add", "dialog");
  linkFolder(join(root, "node_modules"), join(p.dir, "node_modules"));
  hints.forEach((hint, i) => {
    const name = /^<(\w+)/.exec(hint)[1], tag = /^<([\w.]+)/.exec(hint)[1];
    p.write(`src/hint${i}.tsx`, `import { ${name} } from "${tag === name ? "./components/bui/dialog" : `${base}/dialog`}";\nexport const use = (element: HTMLElement | null) => ${hint}Saved</${tag}>;\n`);
  });
  p.write("src/main.tsx", 'import { use as a } from "./hint0";\nimport { use as b } from "./hint1";\nconsole.log(a, b);\n');
  await strict(p);
});

test("the installed components and examples typecheck and bundle with what add wrote, and nothing else", async () => {
  const p = ready(), built = list.map(({ id }) => id).filter(id => existsSync(join(root, "app/token-studio/components", `${id}.tsx`)));
  assert.equal(p.run("add", ...built, "--examples").code, 0);
  linkFolder(join(root, "node_modules"), join(p.dir, "node_modules"));
  const paths = closure(sources, built.flatMap(id => [`${id}.tsx`, `examples/${id}.tsx`]));
  p.write("src/main.tsx", `import "./bambiui.css";\n${paths.map((path, i) => `import * as c${i} from "./components/bui/${path.replace(/\.tsx?$/, "")}";`).join("\n")}\nconsole.log(${paths.map((_, i) => `c${i}`).join(", ")});\n`);
  await strict(p);
});

test("README: every example typechecks, bundles and renders with the files that add wrote for its imports alone", async () => {
  const readme = readFileSync(join(root, "cli/README.md"), "utf8").replaceAll("\r\n", "\n"), blocks = [...readme.matchAll(/^```tsx\n([^]*?)^```$/gm)].map(([, text]) => text), examples = blocks.filter(text => /^export /m.test(text));
  assert.ok(examples.length >= 5);
  for (const text of blocks) assert.ok(examples.includes(text) || text.split("\n").length < 6, `an example is a whole file:\n${text}`);
  const { renderToString } = await import("react-dom/server"), { createElement } = await import("react");
  await sideBySide(examples.map(text => async () => {
    const p = ready(), ids = [...new Set([...text.matchAll(/ from "@\/components\/bui\/([a-z-]+)";/g)].map(([, id]) => id))];
    const { code, err } = await start(p.dir, ["add", ...ids]);
    assert.equal(code, 0, err);
    linkFolder(join(root, "node_modules"), join(p.dir, "node_modules"));
    p.write("src/example.tsx", text);
    p.write("src/main.tsx", 'import "./bambiui.css";\nimport * as example from "./example";\nconsole.log(example);\n');
    await strict(p);
    const out = join(p.dir, "example.mjs");
    await build({ absWorkingDir: p.dir, entryPoints: ["src/example.tsx"], outfile: out, bundle: true, format: "esm", platform: "node", packages: "external", jsx: "automatic", logLevel: "silent" });
    for (const [name, Example] of Object.entries(await import(pathToFileURL(out).href))) assert.match(renderToString(createElement(Example, { save() {}, rows: [{ id: "INV-104", client: "Forest Ltd", amount: 1200 }] })), / class="bui-/, name);
  }));
});
