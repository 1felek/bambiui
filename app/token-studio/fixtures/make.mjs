// Makes the design code and bambiui.json of one published release again: node app/token-studio/fixtures/make.mjs 0.4.0 <new folder>
// For reviewers. No test runs it: it downloads the package from the npm registry and reads this repository's Git history.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

/* The SHA-1 is the registry's `dist.shasum`. The commit is the source of that package, as docs/mvp/evidence/releases.mjs shows. */
const releases = {
  "0.3.0": ["9fb6dec1820db0b3bbd768692a16f0211cd533fe", "aafa9d41"],
  "0.4.0": ["1720266c94a77a9f4273056963bf60159bb51d3b", "998922a9"],
  "0.5.0": ["4248dc9e5d91d334b5b45c6153d8cce7f25cc46d", "c9c62a5d"],
  "0.5.1": ["bf46a3629e0ab27156e9f7b1e39d23017c0e27ab", "e99e7473"],
};
const [release, target] = process.argv.slice(2), turn = Object.keys(releases).indexOf(release);
if (turn < 0 || !target) throw new Error("Usage: node make.mjs 0.3.0|0.4.0|0.5.0|0.5.1 <new folder>");
const [sha1, commit] = releases[release], out = resolve(target), work = mkdtempSync(join(tmpdir(), "bambiui-fixture-"));
mkdirSync(out);

const tarball = Buffer.from(await (await fetch(`https://registry.npmjs.org/bambiui/-/bambiui-${release}.tgz`)).arrayBuffer());
assert.equal(createHash("sha1").update(tarball).digest("hex"), sha1);
execFileSync("tar", ["-xz", "-C", work], { input: tarball });
const bin = join(work, "package/dist/bambiui.mjs"), bundle = readFileSync(bin, "utf8");

// The engine inside the published file, from its first source file up to the CLI's own.
const own = bundle.includes("\nfunction encode(design)"), start = bundle.indexOf("\n// ../app/");
const engine = bundle.slice(start, bundle.slice(start).search(/\n\/\/ (bridge|run)\.ts\n/) + start);
writeFileSync(join(work, "engine.mjs"), `${engine}\nexport { list, refs, shadowLimits, colorTokenKeys, textSteps, shadows, create${own ? ", encode" : ""} };\n`);
const old = await import(pathToFileURL(join(work, "engine.mjs")).href);
// 0.3.0 and 0.4.0 only read codes, so the bundler left `encode` out. The studio of that commit made the codes.
if (!own) execFileSync("tar", ["-x", "-C", work], { input: execFileSync("git", ["-C", fileURLToPath(new URL("../../../", import.meta.url)), "archive", commit, "app"], { maxBuffer: 1 << 28 }) });
const { encode } = own ? old : await import(pathToFileURL(join(work, "app/token-studio/core.ts")).href);

// Every token gets a value other than its default. Its forms take turns, and each release starts at another one.
let n = 0;
const used = {}, hex = () => `#${(0x102030 + 0x2347 * n++).toString(16)}`;
const reference = ({ type, def }) => { const all = old.refs[type].filter(ref => ref !== def); return all.length ? [all[(used[type] = (used[type] ?? -1) + 1) % all.length]] : []; };
const shadow = side => ({ ...Object.fromEntries(Object.entries(old.shadowLimits).map(([key, limits]) => [key, limits[side]])), color: hex() });
const forms = token => ({
  size: () => [token.min, token.max], line: () => reference(token), color: () => [hex(), ...reference(token)],
  font: () => ["Inter, Segoe UI, sans-serif", ...reference(token)], shadow: () => [shadow(0), ...reference(token), shadow(1)],
}[token.type] ?? (() => [token.min ?? 0, ...reference(token), token.max]))().filter(value => value !== token.def);
const design = old.create();
let count = turn;
for (const { id, tokens } of old.list) design.components[id] = Object.fromEntries(tokens.map(token => { const all = forms(token); return [token.key, all[count++ % all.length]]; }));
const colors = () => Object.fromEntries(old.colorTokenKeys.map(key => [key, hex()]));
Object.assign(design.foundation, {
  color: { source: "#2563eb", overrides: { light: colors(), dark: colors() } }, spacing: { sm: 0, md: 10, lg: 64 }, shape: { sm: 0, md: 9, lg: 48 },
  typography: { fontFamily: ["serif", "mono"][turn % 2], fontSize: [10, 32, 17, 21][turn], fontWeight: [100, 900, 500, 700][turn], lineHeight: [0.8, 3, 1.35, 1.7][turn], letterSpacing: [-5, 10, 0.5, -1][turn] },
});
design.include = design.include.slice(1); // A code lists components only when some are left out.

// The published CLI reads the code and writes the file; the same design as a file gives the same.
const code = encode(design), written = (name, input) => {
  const project = join(work, name);
  mkdirSync(project);
  writeFileSync(join(project, "package.json"), "{}");
  writeFileSync(join(project, "design.json"), JSON.stringify({ format: "bambiui.design", version: 1, ...design }));
  execFileSync(process.execPath, [bin, "init", input], { cwd: project });
  return readFileSync(join(project, "bambiui.json"), "utf8");
};
const file = written("from-code", code), { foundation, components, include } = JSON.parse(file);
assert.equal(written("from-file", "design.json"), file);
assert.deepEqual({ foundation, components, include }, design);
writeFileSync(join(out, `${release}.code.txt`), `${code}\n`);
writeFileSync(join(out, `${release}.json`), file);

// The defaults inside the published file, in the form of defaults.txt.
const { color, spacing, shape, typography } = old.create().foundation, line = (name, value) => `${name} = ${JSON.stringify(value)}\n`;
const lines = (name, values) => Object.entries(values).map(([key, value]) => line(`${name}.${key}`, value)).join("");
writeFileSync(join(out, `${release}.defaults.txt`), Object.entries({ "foundation.color": color, "foundation.spacing": spacing, "foundation.shape": shape, "foundation.typography": typography, text: old.textSteps, shadow: old.shadows }).map(([name, values]) => lines(name, values)).join("")
  + old.list.map(({ id, tokens }) => lines(id, Object.fromEntries(tokens.map(({ key, def }) => [key, def])))).join(""));
console.log(`${release}: ${old.list.length} components, ${old.list.flatMap(({ tokens }) => tokens).length} tokens, code ${code.length} characters, bambiui.json ${file.length}`);
