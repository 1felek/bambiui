// Runs before `npm publish` in cli/, also with --dry-run: a clean tree, a package that installs only itself, a component for each family, passing tests, then the bundle and the files npm would pack. Any failure stops npm.
import { execFileSync, execSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url)), cli = fileURLToPath(new URL("../cli/", import.meta.url));
// Git variables, set inside hooks and `git rebase --exec`, can point at another repository. The other two can make `node --test` skip tests and still exit 0.
const env = Object.fromEntries(Object.entries(process.env).filter(([name]) => !/^(GIT_.*|NODE_OPTIONS|NODE_TEST_CONTEXT)$/i.test(name)));
const stop = message => { console.error(`Not published: ${message}`); process.exit(1); };
const run = (args, cwd, failed) => { try { execFileSync(process.execPath, args, { cwd, env, stdio: "inherit" }); } catch { stop(failed); } };
const requireClean = () => {
  const git = (...args) => execFileSync("git", args, { cwd: root, env, encoding: "utf8", maxBuffer: 1e8 });
  // Files that `git update-index` marked with --assume-unchanged (a small letter) or --skip-worktree (S): their changes are not in the status.
  const hidden = git("ls-files", "-v").split("\n").filter(line => /^[a-zS] /.test(line)).map(line => line.slice(2));
  if (hidden.length) stop(`Git was told not to look at changes in: ${hidden.join(", ")}`);
  const changes = git("status", "--porcelain", "--untracked-files=all");
  if (changes) stop(`the working tree has changes that are not committed.\n${changes}`);
};

/** What cli/package.json has to say, word for word. A longer `prepublishOnly` could change the package after this check. */
const fixed = { name: "bambiui", bin: { bambiui: "dist/bambiui.mjs" }, "scripts.prepublishOnly": "node ../scripts/prepublish-cli.mjs" };
/** The published CLI is one file without dependencies: npm must install nothing with it and run nothing of it, neither at an install nor after this check. */
const requireAlone = () => {
  const manifest = JSON.parse(readFileSync(`${cli}package.json`, "utf8")), scripts = Object.keys(manifest.scripts ?? {});
  const fields = [...Object.keys(manifest).filter(field => /dependencies/i.test(field) && field !== "devDependencies"), ...scripts.filter(name => name !== "prepublishOnly").map(name => `scripts.${name}`)];
  if (fields.length) stop(`cli/package.json must not have: ${fields.join(", ")}`);
  const has = { ...manifest, "scripts.prepublishOnly": manifest.scripts?.prepublishOnly }, other = Object.entries(fixed).filter(([field, value]) => JSON.stringify(has[field]) !== JSON.stringify(value));
  if (other.length) stop(`cli/package.json must have: ${other.map(([field, value]) => `${field} ${JSON.stringify(value)}`).join(", ")}`);
  // With this file and no install script, npm publishes the package with "install": "node-gyp rebuild".
  if (existsSync(`${cli}binding.gyp`)) stop("cli/ must not have: binding.gyp");
};
/** What the package holds: docs/mvp/acceptance.md. */
const files = ["LICENSE", "README.md", "dist/bambiui.mjs", "package.json"];
/** Asks npm itself, since `files` in package.json is not all that decides. Nothing is removed here: what is too much may be somebody's work. */
const requireFiles = () => {
  let packed;
  // Newer versions of npm answer with an object by package name in place of a list.
  try { packed = Object.values(JSON.parse(execSync("npm pack --dry-run --ignore-scripts --json", { cwd: cli, env, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], maxBuffer: 1e8 })))[0].files.map(({ path }) => path); }
  catch (error) { stop(`npm did not say what it would pack: ${error?.stderr || error?.message || error}`); }
  const extra = packed.filter(path => !files.includes(path)), missing = files.filter(path => !packed.includes(path));
  if (extra.length) stop(`the package would also hold, from cli/: ${extra.join(", ")}`);
  if (missing.length) stop(`the package would lack, from cli/: ${missing.join(", ")}`);
};

/** How many families the published package promises: docs/mvp/contract.md. A new family raises it. */
const families = 52;
/** `add` refuses a family without a component, so a package with one is not complete. Whatever cannot be read counts as missing. This sees names, not whether they work: the tests that follow are the other half of the check, and they run always. */
const requireComponents = async () => {
  try {
    const source = name => new URL(`../app/token-studio/${name}`, import.meta.url);
    const [{ list }, { exportsOf }] = await Promise.all([import(source("core.ts")), import(source("sources.ts"))]);
    const ids = new Set(list.map(({ id }) => id));
    if (ids.size !== families || list.length !== families) stop(`the catalog has ${ids.size} families, not ${families}.`);
    const exported = path => { try { return exportsOf(readFileSync(source(`components/${path}`), "utf8")) ?? []; } catch { return []; } };
    // The component has the family's name: button-group.tsx exports ButtonGroup. An example has a Default.
    const name = id => id.split("-").map(word => word[0].toUpperCase() + word.slice(1)).join("").toLowerCase();
    const missing = [...ids].filter(id => !exported(`${id}.tsx`).some(one => one.toLowerCase() === name(id)) || !exported(`examples/${id}.tsx`).includes("Default"));
    if (missing.length) stop(`${missing.length} of ${families} families have no component, or no example of it, in app/token-studio/components:\n  ${missing.join(", ")}`);
  } catch (error) { stop(`the components could not be checked: ${error?.message ?? error}`); }
};

requireClean();
requireAlone();
await requireComponents();
run(["--test"], root, "a test failed.");
// The tests leave a bundle of their own. This one is built from cli/, since esbuild writes paths relative to the current folder into it.
run([fileURLToPath(new URL("build-cli.mjs", import.meta.url))], cli, "the bundle could not be built.");
requireClean();
requireFiles();
console.log("Clean tree, a component for each family, tests passed, bundle built.");
