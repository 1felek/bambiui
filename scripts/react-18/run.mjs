/*
 * Runs every components*.test.mjs with the React 18 installed in BAMBIUI_REACT, and fails when anything else was used: without that variable
 * the tests would pass with the repository's React 19. See Reusable components in docs/token-studio.md.
 */
import { readdirSync, readFileSync, realpathSync } from "node:fs";
import { createRequire } from "node:module";
import { join, resolve, sep } from "node:path";
import { run } from "node:test";
import { spec } from "node:test/reporters";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = realpathSync(fileURLToPath(new URL("../../", import.meta.url))), studio = join(root, "app/token-studio");
const check = (right, message) => { if (!right) { console.error(`React 18: ${message}`); process.exit(1); } };
const json = path => { try { return JSON.parse(readFileSync(path, "utf8")); } catch { return {}; } };
const real = path => { try { return realpathSync(path); } catch { return ""; } };

/* Before: the folder holds exactly what the lock file says, of its own. */
const given = process.env.BAMBIUI_REACT;
check(given?.trim(), "BAMBIUI_REACT is missing or empty. It names the folder where scripts/react-18 was installed.");
const modules = real(join(resolve(given), "node_modules"));
check(modules, `${given} has no node_modules.`);
check(!modules.startsWith(root + sep), `${given} leads into the repository, which has another React.`);
const locked = Object.entries(json(join(root, "scripts/react-18/package-lock.json")).packages).filter(([path]) => path).map(([path, { version }]) => [path.replace("node_modules/", ""), version]);
const pins = Object.fromEntries(locked);
for (const name of ["react", "react-dom", "@types/react", "@types/react-dom"]) check(pins[name]?.startsWith("18."), `the lock file has ${name} ${pins[name]}.`);
for (const [name, version] of locked) {
  const found = json(join(modules, name, "package.json")).version;
  check(found === version, `${name} is ${found ?? "missing"} in ${given}, not ${version}.`);
  check(real(join(modules, name)) === join(modules, name), `${name} in ${given} is a link to another folder.`);
}

/* What really loads from there, the server renderer included. */
const load = createRequire(join(modules, "react-dom/package.json"));
for (const name of ["react", "scheduler"]) check(load.resolve(name).startsWith(join(modules, name) + sep), `react-dom loads ${name} from ${load.resolve(name)}.`);
const React = load("react"), server = load("react-dom/server");
for (const [name, version] of [["react", React.version], ["react-dom", load("react-dom").version], ["react-dom/server", server.version]]) check(version === pins[name.split("/")[0]], `${name} runs as ${version}.`);
check(server.renderToString(React.createElement("p", null, "18")) === "<p>18</p>", "the server renderer does not render.");
console.log(`Runtime: react ${React.version}, react-dom ${load("react-dom").version}, react-dom/server ${server.version}, scheduler ${pins.scheduler}\nTypes: @types/react ${pins["@types/react"]}, @types/react-dom ${pins["@types/react-dom"]}\nFrom: ${modules}\n`);

/* components.test.mjs checks its bundle and its types. This stops all files from importing the other React into Node.js, and from ending early as if they had passed. */
const guard = `import { registerHooks } from "node:module";
registerHooks({ resolve(specifier, context, next) {
  const found = next(specifier, context);
  if (/\\/node_modules\\/(react|react-dom|scheduler)\\//.test(found.url) && !found.url.startsWith(${JSON.stringify(pathToFileURL(modules + sep).href)})) throw new Error("React 18: the test loaded " + found.url);
  return found;
} });
const exit = process.exit;
process.exit = () => { console.error("React 18: a test called process.exit."); exit(1); };`;
// Node.js reports a file without a test as one that passed, under its path.
const names = readdirSync(studio).filter(file => /^components.*\.test\.mjs$/.test(file)), passed = [], ran = new Set();
let summary;
const tests = run({ files: names.map(name => join(studio, name)), execArgv: ["--import", `data:text/javascript,${encodeURIComponent(guard)}`] });
tests.on("test:pass", ({ name, nesting, file }) => { if (!nesting && resolve(name) !== file) { passed.push(name); ran.add(file); } }).on("test:summary", data => { if (!data.file) summary = data; });
for await (const text of tests.compose(spec)) process.stdout.write(text);

/* After: it ran, with this React, for every family that has a component. */
check(summary?.success, "a test failed.");
check(!summary.counts.skipped && !summary.counts.todo, "a test was skipped.");
for (const name of names) check(ran.has(join(studio, name)), `no test of ${name} passed.`);
check(passed.includes(`the React under test is ${pins.react}, for the code and for the types`), "components.test.mjs did not say that it used this React.");
const families = readdirSync(join(studio, "components")).filter(file => file.endsWith(".tsx")).map(file => file.slice(0, -4));
const untested = families.filter(id => !passed.some(name => name.startsWith(`${id}: `)));
check(families.length && !untested.length, `no test of ${untested.join(", ") || "any family"}.`);
console.log(`\nReact ${pins.react}: ${summary.counts.passed} tests passed, ${families.length} families: ${families.join(", ")}\nFiles: ${names.join(", ")}`);
