import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const { packages } = JSON.parse(readFileSync(join(root, "scripts/react-18/package-lock.json"), "utf8"));

test("the React 18 run stops before any test when BAMBIUI_REACT does not lead to the pinned packages", () => {
  const temp = mkdtempSync(join(tmpdir(), "bambiui-react-18-"));
  const refused = (folder, reason) => {
    const env = { ...process.env, BAMBIUI_REACT: folder };
    if (folder === undefined) delete env.BAMBIUI_REACT;
    const { status, stdout, stderr } = spawnSync(process.execPath, [join(root, "scripts/react-18/run.mjs")], { env, encoding: "utf8" });
    assert.match(stderr, reason);
    assert.deepEqual([status, stdout], [1, ""], String(reason));
  };
  /** A folder with the names and versions of the lock file, without code. */
  const installed = (name, change = {}) => {
    for (const [path, { version }] of Object.entries(packages)) if (path) {
      mkdirSync(join(temp, name, path), { recursive: true });
      writeFileSync(join(temp, name, path, "package.json"), JSON.stringify({ version: change[path.replace("node_modules/", "")] ?? version }));
    }
    return join(temp, name);
  };
  try {
    for (const folder of [undefined, "", " "]) refused(folder, /BAMBIUI_REACT is missing or empty/);
    refused(join(temp, "nowhere"), /has no node_modules/);
    refused(root, /leads into the repository/);
    mkdirSync(join(temp, "linked"));
    symlinkSync(join(root, "node_modules"), join(temp, "linked/node_modules"), "junction");
    refused(join(temp, "linked"), /leads into the repository/);
    for (const name of ["react", "react-dom", "scheduler", "@types/react", "@types/react-dom"]) refused(installed(`other-${name.replace("/", "-")}`, { [name]: "19.2.8" }), new RegExp(`: ${name} is 19\\.2\\.8 in `));
    const one = installed("one-link");
    rmSync(join(one, "node_modules/react"), { recursive: true });
    symlinkSync(join(installed("elsewhere"), "node_modules/react"), join(one, "node_modules/react"), "junction");
    refused(one, /react in .* is a link to another folder/);
  } finally { rmSync(temp, { recursive: true, force: true }); }
});
