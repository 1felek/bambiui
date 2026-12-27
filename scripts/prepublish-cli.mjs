// Runs before `npm publish` in cli/, also with --dry-run: a clean tree, a component for each family, passing tests, then the bundle. Any failure stops npm.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url)), cli = fileURLToPath(new URL("../cli/", import.meta.url));
// Git variables, set inside hooks and `git rebase --exec`, can point at another repository. The other two can make `node --test` skip tests and still exit 0.
const env = Object.fromEntries(Object.entries(process.env).filter(([name]) => !/^(GIT_.*|NODE_OPTIONS|NODE_TEST_CONTEXT)$/i.test(name)));
const stop = message => { console.error(`Not published: ${message}`); process.exit(1); };
const run = (args, cwd, failed) => { try { execFileSync(process.execPath, args, { cwd, env, stdio: "inherit" }); } catch { stop(failed); } };
const requireClean = () => {
  const changes = execFileSync("git", ["status", "--porcelain", "--untracked-files=all"], { cwd: root, env, encoding: "utf8" });
  if (changes) stop(`the working tree has changes that are not committed.\n${changes}`);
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
await requireComponents();
run(["--test"], root, "a test failed.");
// The tests leave a bundle of their own. This one is built from cli/, since esbuild writes paths relative to the current folder into it.
run([fileURLToPath(new URL("build-cli.mjs", import.meta.url))], cli, "the bundle could not be built.");
requireClean();
console.log("Clean tree, a component for each family, tests passed, bundle built.");
