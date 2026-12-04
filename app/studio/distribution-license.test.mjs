import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import test from "node:test";

const root = new URL("../../", import.meta.url);
const sha256 = (bytes) => createHash("sha256").update(bytes).digest("hex");

test("retirement preserves the baseline per-file MIT grant and preserves the exact distribution terms", async () => {
  const scope = JSON.parse(await readFile(new URL("distribution-license.json", root), "utf8"));
  assert.equal(scope.license, "MIT");
  assert.equal(scope.licenseFile, "licenses/legacy-distribution/LICENSE");
  assert.equal(scope.scopeBaseline, "1860c13c1ff0d3567829a51fc6dc62a43fc86656");
  assert.equal(sha256(JSON.stringify(scope.sources)), "8e712c162c591512735ef534f89b29b5fac2e5d4e1a012285aec6e10ef046788");
  assert.equal(sha256(await readFile(new URL(scope.licenseFile, root))), "cb6af37df141ee12e43e0b0ed23c7a607b00a9de7b31832ad8728a6535b27ffa");
  assert.equal(sha256(await readFile(new URL("licenses/legacy-distribution/NOTICE.md", root))), "f7f674791b5f7f20a7d010c4107e6f8b7073def0670e4b208cef81c3d3943177");
  const notice = await readFile(new URL("LICENSE", root), "utf8");
  assert.match(notice, /No license to other repository files is granted/);
  assert.ok(notice.includes(scope.licenseFile));
  assert.ok(notice.includes("licenses/legacy-distribution/NOTICE.md"));
});
