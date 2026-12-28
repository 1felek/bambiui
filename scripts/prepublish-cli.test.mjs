import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { copyFile, mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { delimiter, dirname, join } from "node:path";
import test from "node:test";

// Run from a Git hook or `git rebase --exec`, these name the real repository, and the commits below would land there.
const inherited = Object.fromEntries(Object.entries(process.env).filter(([name]) => !/^GIT_/i.test(name)));

// A small repository with the real package.json, README, LICENSE and gate, a stand-in for the build and one test.
test("publishing needs a clean tree, a component for each family, passing tests, and a package of four files that installs only itself", async t => {
  const dir = await mkdtemp(join(tmpdir(), "bambiui-publish-")), cli = join(dir, "cli"), bundle = join(cli, "dist/bambiui.mjs");
  t.after(() => rm(dir, { recursive: true, force: true }));
  const git = (...args) => execFileSync("git", ["-c", "user.name=Test", "-c", "user.email=test@example.com", "-c", "commit.gpgsign=false", ...args], { cwd: dir, env: inherited, stdio: "pipe" });
  const commit = () => { git("add", "-A"); git("commit", "-qm", "test"); };
  await mkdir(join(dir, "scripts")); await mkdir(cli);
  for (const name of ["package.json", "README.md", "LICENSE"]) await copyFile(new URL(`../cli/${name}`, import.meta.url), join(cli, name));
  await copyFile(new URL("prepublish-cli.mjs", import.meta.url), join(dir, "scripts/prepublish-cli.mjs"));
  await writeFile(join(dir, "scripts/build-cli.mjs"), `import { mkdirSync, writeFileSync } from "node:fs";
mkdirSync(new URL("../cli/dist/", import.meta.url), { recursive: true });
writeFileSync(new URL("../cli/dist/bambiui.mjs", import.meta.url), process.cwd());`);
  // The catalog and the components are stand-ins; what reads them is real.
  const studio = join(dir, "app/token-studio"), components = join(studio, "components"), ids = Array.from({ length: 52 }, (_, i) => `part-${String.fromCharCode(97 + i % 26)}${i}`);
  const catalog = names => writeFile(join(studio, "core.ts"), `export const list = ${JSON.stringify(names.map(id => ({ id })))};\n`);
  const component = id => writeFile(join(components, `${id}.tsx`), `export const P${id.slice(1).replace(/-./, letter => letter[1].toUpperCase())} = () => null;\n`), example = id => writeFile(join(components, "examples", `${id}.tsx`), "export const Default = () => null;\n");
  await mkdir(join(components, "examples"), { recursive: true });
  await copyFile(new URL("../app/token-studio/sources.ts", import.meta.url), join(studio, "sources.ts"));
  await catalog(ids);
  await Promise.all(ids.flatMap(id => [component(id), example(id)]));
  await writeFile(join(dir, ".gitignore"), "/cli/dist/\n");
  await writeFile(join(dir, "a.test.mjs"), `import test from "node:test"; test("passes", () => {});`);
  git("init", "-q"); git("config", "status.showUntrackedFiles", "no"); commit();

  const { prepublishOnly } = JSON.parse(await readFile(join(cli, "package.json"), "utf8")).scripts;
  const publish = async (env, left = []) => {
    await rm(join(cli, "dist"), { recursive: true, force: true });
    for (const path of left) { await mkdir(dirname(join(cli, path)), { recursive: true }); await writeFile(join(cli, path), "junk"); }
    const { status, stderr } = spawnSync(prepublishOnly, { cwd: cli, shell: true, encoding: "utf8", env: { ...inherited, ...env } });
    return { status, stderr, built: await readFile(bundle, "utf8").catch(() => null) };
  };
  const clean = await publish();
  assert.equal(clean.status, 0, clean.stderr);
  assert.match(clean.built, /cli$/, "the bundle is built from cli/");

  // Each of these is committed, so only the components can stop it.
  const [first, second] = ids, at = id => join(components, `${id}.tsx`), missing = names => new RegExp(`Not published: ${names.length} of 52 families have no component[^]*:\\n {2}${names.join(", ")}\\n$`);
  for (const [name, change, undo, message] of [
    ["two components are missing", () => Promise.all([rm(at(first)), rm(at(second))]), () => Promise.all([component(first), component(second)]), missing([first, second])],
    ["an example is missing", () => rm(join(components, "examples", `${first}.tsx`)), () => example(first), missing([first])],
    ["a component has another name", () => writeFile(at(first), "export const Default = () => null;\n"), () => component(first), missing([first])],
    ["a component is empty", () => writeFile(at(first), ""), () => component(first), missing([first])],
    ["exports cannot be told", () => writeFile(at(first), 'export * from "./other";\n'), () => component(first), missing([first])],
    ["a component cannot be read", async () => { await rm(at(first)); await mkdir(at(first)); await writeFile(join(at(first), "x"), ""); }, async () => { await rm(at(first), { recursive: true }); await component(first); }, missing([first])],
    ["the folder is missing", () => rm(components, { recursive: true }), async () => { await mkdir(join(components, "examples"), { recursive: true }); await Promise.all(ids.flatMap(id => [component(id), example(id)])); }, missing(ids)],
    ["a family is missing in the catalog", () => catalog(ids.slice(1)), () => catalog(ids), /Not published: the catalog has 51 families, not 52\./],
    ["a family is there twice", () => catalog([...ids, first]), () => catalog(ids), /Not published: the catalog has 52 families/],
    ["the catalog is empty", () => catalog([]), () => catalog(ids), /Not published: the catalog has 0 families, not 52\./],
    ["the catalog throws", () => writeFile(join(studio, "core.ts"), 'throw new Error("broken");\n'), () => catalog(ids), /Not published: the components could not be checked: broken/],
    ["the catalog is not there", () => rm(join(studio, "core.ts")), () => catalog(ids), /Not published: the components could not be checked: /],
  ]) {
    await change(); commit();
    const { status, stderr, built } = await publish();
    assert.deepEqual([status, built], [1, null], name); assert.match(stderr, message, name);
    await undo(); commit();
  }
  // Git ignores cli/dist/, so only the list of npm shows what an earlier build or a person left there.
  for (const left of [["dist/notes.txt"], ["dist/old/bambiui.mjs", "dist/bambiui.mjs.map"]]) {
    const { status, stderr } = await publish({}, left);
    assert.equal(status, 1, `left there: ${left}`); assert.match(stderr, /Not published: the package would also hold, from cli\/: [^\n]+\n$/);
    for (const path of left) { assert.ok(stderr.includes(path), path); assert.equal(await readFile(join(cli, path), "utf8"), "junk", "nothing is removed"); }
  }
  const manifest = await readFile(join(cli, "package.json"), "utf8"), license = await readFile(join(cli, "LICENSE"), "utf8");
  const having = extra => () => writeFile(join(cli, "package.json"), JSON.stringify({ ...JSON.parse(manifest), ...extra })), whole = () => writeFile(join(cli, "package.json"), manifest);
  // The message names every one of them, so one candidate shows that each is refused. `prepare` and `prepack` run after this check, before npm packs.
  const fields = ["dependencies", "optionalDependencies", "peerDependencies", "bundledDependencies", "bundleDependencies"], scripts = ["preinstall", "install", "postinstall", "prepare", "prepack"];
  const unwanted = having({ ...Object.fromEntries(fields.map(field => [field, field.startsWith("bundle") ? ["left-pad"] : { "left-pad": "1.3.0" }])), scripts: { prepublishOnly, ...Object.fromEntries(scripts.map(script => [script, "node x.mjs"])) } });
  const changed = having({ name: "bambi", bin: { bambiui: "README.md" }, scripts: { prepublishOnly: `${prepublishOnly} && echo x > dist/late.txt` } });
  for (const [name, change, undo, message] of [
    ["dependencies and scripts", unwanted, whole, `Not published: cli/package.json must not have: ${[...fields, ...scripts.map(script => `scripts.${script}`)].join(", ")}\n`],
    ["another name, program and check", changed, whole, 'Not published: cli/package.json must have: name "bambiui", bin {"bambiui":"dist/bambiui.mjs"}, scripts.prepublishOnly "node ../scripts/prepublish-cli.mjs"\n'],
    ["a file for which npm adds an install script", () => writeFile(join(cli, "binding.gyp"), "{}"), () => rm(join(cli, "binding.gyp")), "Not published: cli/ must not have: binding.gyp\n"],
    ["a file that npm adds by itself", () => writeFile(join(cli, "README.txt"), ""), () => rm(join(cli, "README.txt")), "Not published: the package would also hold, from cli/: README.txt\n"],
    ["more files by name", async () => { await having({ files: ["dist", "notes.md"] })(); await writeFile(join(cli, "notes.md"), ""); }, async () => { await whole(); await rm(join(cli, "notes.md")); }, "Not published: the package would also hold, from cli/: notes.md\n"],
    ["no license", () => rm(join(cli, "LICENSE")), () => writeFile(join(cli, "LICENSE"), license), "Not published: the package would lack, from cli/: LICENSE\n"],
  ]) {
    await change(); commit();
    const { status, stderr } = await publish();
    assert.equal(status, 1, name); assert.ok(stderr.endsWith(message), `${name}: ${stderr}`);
    await undo(); commit();
  }
  for (const [mark, unmark] of [["--assume-unchanged", "--no-assume-unchanged"], ["--skip-worktree", "--no-skip-worktree"]]) {
    git("update-index", mark, "cli/README.md"); await writeFile(join(cli, "README.md"), "changed");
    const { status, stderr } = await publish();
    assert.equal(status, 1, mark); assert.match(stderr, /Not published: Git was told not to look at changes in: cli\/README\.md\n$/);
    git("update-index", unmark, "cli/README.md"); git("checkout", "--", "cli/README.md");
  }
  // An npm that fails, and one that says nothing of use, stand in for the real one.
  const bin = await mkdtemp(join(tmpdir(), "bambiui-npm-"));
  t.after(() => rm(bin, { recursive: true, force: true }));
  for (const [says, code, message] of [["npm is broken", 1, /npm did not say what it would pack: npm is broken/], ["", 0, /npm did not say what it would pack: /]]) {
    await writeFile(join(bin, "npm"), `#!/bin/sh\necho "${says}" >&2\nexit ${code}\n`, { mode: 0o755 });
    const { status, stderr } = await publish({ PATH: `${bin}${delimiter}${process.env.PATH}` });
    assert.equal(status, 1, `npm exits ${code} without a list`); assert.match(stderr, message);
  }
  // As npm runs it, with its own settings in the environment.
  assert.equal((await publish({ npm_config_dry_run: "true", npm_config_local_prefix: dir, npm_command: "publish" })).status, 0, "everything is back");

  await writeFile(join(dir, "new.txt"), "");
  const untracked = await publish();
  assert.equal(untracked.status, 1, "an untracked file stops publishing"); assert.match(untracked.stderr, /new\.txt/); assert.equal(untracked.built, null);
  // A clean repository named by the environment must not stand in for this one.
  const decoy = await mkdtemp(join(tmpdir(), "bambiui-decoy-"));
  t.after(() => rm(decoy, { recursive: true, force: true }));
  git("init", "-q", decoy);
  const elsewhere = await publish({ GIT_DIR: join(decoy, ".git"), GIT_WORK_TREE: decoy });
  assert.equal(elsewhere.status, 1, "an inherited GIT_DIR does not hide a dirty tree"); assert.match(elsewhere.stderr, /new\.txt/);
  await rm(join(dir, "new.txt"));

  await writeFile(join(dir, "a.test.mjs"), `import test from "node:test"; import { writeFileSync } from "node:fs"; test("writes", () => writeFileSync("late.txt", ""));`);
  commit();
  const late = await publish();
  assert.equal(late.status, 1, "a file that appears during the tests stops publishing"); assert.match(late.stderr, /late\.txt/);
  await rm(join(dir, "late.txt"));

  await writeFile(join(dir, "a.test.mjs"), `import test from "node:test"; test("fails", () => { throw new Error("no"); });`);
  const modified = await publish();
  assert.equal(modified.status, 1, "a changed file stops publishing"); assert.match(modified.stderr, /a\.test\.mjs/);

  commit();
  for (const env of [{}, { NODE_TEST_CONTEXT: "child-v8" }, { NODE_OPTIONS: "--test-name-pattern=nothing" }]) {
    const failing = await publish(env);
    assert.equal(failing.status, 1, `a failing test stops publishing ${JSON.stringify(env)}`); assert.match(failing.stderr, /a test failed/); assert.equal(failing.built, null);
  }
});
