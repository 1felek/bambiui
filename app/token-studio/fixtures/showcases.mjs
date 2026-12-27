// Makes showcases.json again: node app/token-studio/fixtures/showcases.mjs <new file>
// For reviewers. No test runs it: it downloads the packages from the npm registry. It reads their bundles and does not run them.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import ts from "typescript";

/* The SHA-1 is the registry's `dist.shasum`. */
const releases = {
  "0.3.0": "9fb6dec1820db0b3bbd768692a16f0211cd533fe", "0.4.0": "1720266c94a77a9f4273056963bf60159bb51d3b",
  "0.5.0": "4248dc9e5d91d334b5b45c6153d8cce7f25cc46d", "0.5.1": "bf46a3629e0ab27156e9f7b1e39d23017c0e27ab",
};
const target = resolve(process.argv[2] ?? ""), all = {};
if (!process.argv[2]) throw new Error("Usage: node showcases.mjs <new file>");
for (const [release, sha1] of Object.entries(releases)) {
  const tarball = Buffer.from(await (await fetch(`https://registry.npmjs.org/bambiui/-/bambiui-${release}.tgz`)).arrayBuffer());
  assert.equal(createHash("sha1").update(tarball).digest("hex"), sha1);
  const work = mkdtempSync(join(tmpdir(), "bambiui-showcases-"));
  execFileSync("tar", ["-xz", "-C", work], { input: tarball });
  // The one object that holds many texts, each a file of React.
  let texts = {};
  const visit = node => {
    if (ts.isObjectLiteralExpression(node)) {
      const found = Object.fromEntries(node.properties.filter(one => ts.isPropertyAssignment(one) && ts.isStringLiteralLike(one.initializer) && one.initializer.text.startsWith('"use client";\n')).map(one => [one.name.text, one.initializer.text]));
      if (Object.keys(found).length > Object.keys(texts).length) texts = found;
    }
    ts.forEachChild(node, visit);
  };
  visit(ts.createSourceFile("bambiui.mjs", readFileSync(join(work, "package/dist/bambiui.mjs"), "utf8"), ts.ScriptTarget.Latest));
  console.log(`${release}: ${Object.keys(texts).length} examples`);
  for (const [id, text] of Object.entries(texts)) {
    // One text per family is enough while this holds.
    assert.equal(all[id] ?? text, text, `${id} changed in ${release}`);
    all[id] = text;
  }
}
writeFileSync(target, JSON.stringify(Object.fromEntries(Object.entries(all).sort(([a], [b]) => (a < b ? -1 : 1))), null, 2) + "\n");
