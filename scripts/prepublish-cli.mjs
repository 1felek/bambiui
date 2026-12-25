// Runs before `npm publish` in cli/, also with --dry-run: a clean tree, passing tests, then the bundle. Any failure stops npm.
import { execFileSync } from "node:child_process";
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

requireClean();
run(["--test"], root, "a test failed.");
// The tests leave a bundle of their own. This one is built from cli/, since esbuild writes paths relative to the current folder into it.
run([fileURLToPath(new URL("build-cli.mjs", import.meta.url))], cli, "the bundle could not be built.");
requireClean();
console.log("Clean tree, tests passed, bundle built.");
