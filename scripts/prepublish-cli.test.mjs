import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { copyFile, mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";

// A small repository with the real package.json and gate, a stand-in for the build and one test.
test("publishing needs a clean tree and passing tests", async t => {
  const dir = await mkdtemp(join(tmpdir(), "bambiui-publish-")), cli = join(dir, "cli"), bundle = join(cli, "dist/bambiui.mjs");
  t.after(() => rm(dir, { recursive: true, force: true }));
  const git = (...args) => execFileSync("git", ["-c", "user.name=Test", "-c", "user.email=test@example.com", "-c", "commit.gpgsign=false", ...args], { cwd: dir, stdio: "pipe" });
  const commit = () => { git("add", "-A"); git("commit", "-qm", "test"); };
  await mkdir(join(dir, "scripts")); await mkdir(cli);
  await copyFile(new URL("../cli/package.json", import.meta.url), join(cli, "package.json"));
  await copyFile(new URL("prepublish-cli.mjs", import.meta.url), join(dir, "scripts/prepublish-cli.mjs"));
  await writeFile(join(dir, "scripts/build-cli.mjs"), `import { mkdirSync, writeFileSync } from "node:fs";
mkdirSync(new URL("../cli/dist/", import.meta.url), { recursive: true });
writeFileSync(new URL("../cli/dist/bambiui.mjs", import.meta.url), process.cwd());`);
  await writeFile(join(dir, ".gitignore"), "/cli/dist/\n");
  await writeFile(join(dir, "a.test.mjs"), `import test from "node:test"; test("passes", () => {});`);
  git("init", "-q"); commit();

  const { prepublishOnly } = JSON.parse(await readFile(join(cli, "package.json"), "utf8")).scripts;
  const publish = async env => {
    await rm(join(cli, "dist"), { recursive: true, force: true });
    const { status, stderr } = spawnSync(prepublishOnly, { cwd: cli, shell: true, encoding: "utf8", env: { ...process.env, ...env } });
    return { status, stderr, built: await readFile(bundle, "utf8").catch(() => null) };
  };
  const clean = await publish();
  assert.equal(clean.status, 0, clean.stderr);
  assert.match(clean.built, /cli$/, "the bundle is built from cli/");

  await writeFile(join(dir, "new.txt"), "");
  const untracked = await publish();
  assert.equal(untracked.status, 1, "an untracked file stops publishing"); assert.match(untracked.stderr, /new\.txt/); assert.equal(untracked.built, null);
  await rm(join(dir, "new.txt"));

  await writeFile(join(dir, "a.test.mjs"), `import test from "node:test"; test("fails", () => { throw new Error("no"); });`);
  const modified = await publish();
  assert.equal(modified.status, 1, "a changed file stops publishing"); assert.match(modified.stderr, /a\.test\.mjs/);

  commit();
  for (const env of [{}, { NODE_TEST_CONTEXT: "child-v8" }, { NODE_OPTIONS: "--test-name-pattern=nothing" }]) {
    const failing = await publish(env);
    assert.equal(failing.status, 1, `a failing test stops publishing ${JSON.stringify(env)}`); assert.match(failing.stderr, /a test failed/); assert.equal(failing.built, null);
  }
});
