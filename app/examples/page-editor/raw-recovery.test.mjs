import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { COMPOSER_DOCUMENT_PREFIX, COMPOSER_INDEX_KEY, LEGACY_PAGE_EDITOR_KEY, LEGACY_SYSTEM_KEY, LEGACY_SYSTEMS_KEY, ROADMAP_KEY, WORKSPACE_KEY } from "./legacy-keys.ts";
import { captureLocalRecovery, LocalRecoveryError, RECOVERY_LIMITS } from "./raw-recovery.ts";

const documentKey = id => COMPOSER_DOCUMENT_PREFIX + id;
const project = (id, systemId) => JSON.stringify({ version: 1, revision: 1, document: { version: 1, id, name: id, systemId, pages: [] } });
const storage = (data) => ({
  get length() { return data.size; },
  key(index) { return [...data.keys()][index] ?? null; },
  getItem(key) { return data.get(key) ?? null; },
  setItem() { assert.fail("unexpected write"); },
  removeItem() { assert.fail("unexpected delete"); },
  clear() { assert.fail("unexpected clear"); },
});

test("recovers both System keys, linked and inactive Projects and a standalone Page Bundle at exact raw values", () => {
  const bareBundle = readFileSync(new URL("./saved-page.fixture.json", import.meta.url), "utf8");
  const system = JSON.parse(bareBundle).designSystem;
  const included = new Map([
    [LEGACY_SYSTEMS_KEY, JSON.stringify({ version: 1, activeId: "main", systems: [{ id: "main", system }] })],
    [LEGACY_SYSTEM_KEY, JSON.stringify({ ...system, name: "Distinct old mirror" }, null, 2)],
    [COMPOSER_INDEX_KEY, ' {"version":1,"activeProjectId":"shown","projectIds":["shown","hidden","missing"]}\n'],
    [documentKey("shown"), project("shown", "main")],
    [documentKey("hidden"), project("hidden", "another-system")],
    [documentKey("orphan"), ' \r\n\tbad JSON\u0000 🌿 é \ud800  '],
    [LEGACY_PAGE_EDITOR_KEY, `\r\n${bareBundle}\n `],
    [WORKSPACE_KEY, '{"format":"workspace"}'],
    [ROADMAP_KEY, "suggestions"],
  ]);
  const data = new Map([...included, [COMPOSER_DOCUMENT_PREFIX, "bare"], ["bambiui.token-studio.v1", "current design"], ["auth.secret", "unrelated"], [LEGACY_SYSTEMS_KEY + ".other", "out of scope"]]);
  const before = [...data];
  const capture = captureLocalRecovery(storage(data));
  assert.deepEqual(JSON.parse(capture), {
    format: "bambiui.local-recovery", version: 1,
    records: [...included.keys()].sort().map(key => ({ key, raw: included.get(key) })),
  });
  assert.deepEqual([...data], before);
  assert.equal(captureLocalRecovery(storage(new Map(before.reverse()))), capture);
});

test("malformed and future payloads, empty raw records and unsupported project document names are not parsed", () => {
  for (const index of ["{", '{"version":999}', ""]) {
    const entries = [[COMPOSER_INDEX_KEY, index], [documentKey("%ZZ"), '{"version":999}'], [LEGACY_SYSTEMS_KEY, '{"version":999}'], [LEGACY_SYSTEM_KEY, "broken"]];
    const records = JSON.parse(captureLocalRecovery(storage(new Map(entries)))).records;
    assert.equal(records.length, entries.length);
    assert.deepEqual(new Map(records.map(({ key, raw }) => [key, raw])), new Map(entries));
  }
});

test("storage failures and detectable races fail without a result", () => {
  for (const failure of ["length", "key", "getItem"]) {
    const local = storage(new Map([[LEGACY_SYSTEMS_KEY, "stored"]]));
    Object.defineProperty(local, failure, { get() { throw new Error("storage unavailable"); } });
    assert.throws(() => captureLocalRecovery(local), /unavailable/);
  }
  for (const mutation of ["change", "remove", "add", "replaceKey"]) {
    const data = new Map([[LEGACY_SYSTEMS_KEY, "stored"]]);
    const local = storage(data);
    local.getItem = key => {
      const value = data.get(key) ?? null;
      if (mutation === "change") data.set(key, "changed");
      if (mutation === "remove") data.delete(key);
      if (mutation === "add") data.set(LEGACY_SYSTEM_KEY, "new");
      if (mutation === "replaceKey") { data.delete(key); data.set(LEGACY_SYSTEM_KEY, value); }
      return value;
    };
    assert.throws(() => captureLocalRecovery(local), /changed|disappeared/);
  }
  assert.throws(() => captureLocalRecovery({ length: 1, key: () => null, getItem: () => null }), /enumeration/);
  assert.throws(() => captureLocalRecovery(storage(new Map([["bambiui.token-studio.v1", "current design"]]))), /No local records/);
});

test("exact record and combined UTF-8 byte limits accept at the cap and reject one over", () => {
  const count = 1007;
  const recordBytes = 8 * 1024 * 1024;
  assert.deepEqual(RECOVERY_LIMITS, { records: count, recordBytes, jsonBytes: 64 * 1024 * 1024 });
  const records = new Map(Array.from({ length: count }, (_, i) => [documentKey(i), ""]));
  assert.equal(JSON.parse(captureLocalRecovery(storage(records))).records.length, count);
  records.set(documentKey(count), "");
  assert.throws(() => captureLocalRecovery(storage(records)), error => error instanceof LocalRecoveryError && /Too many/.test(error.message));

  const key = LEGACY_SYSTEM_KEY;
  const budget = recordBytes - Buffer.byteLength(key);
  const unicode = "🌿".repeat(Math.floor(budget / 4)) + " ".repeat(budget % 4);
  assert.equal(JSON.parse(captureLocalRecovery(storage(new Map([[key, unicode]])))).records[0].raw, unicode);
  assert.throws(() => captureLocalRecovery(storage(new Map([[key, unicode + " "]]))), /8 MiB/);
});

test("escaped JSON size accepts at exactly 64 MiB and rejects one byte over", () => {
  const limit = 64 * 1024 * 1024;
  const keys = [LEGACY_SYSTEM_KEY, LEGACY_SYSTEMS_KEY];
  const overhead = Buffer.byteLength(JSON.stringify({ format: "bambiui.local-recovery", version: 1, records: keys.map(key => ({ key, raw: "" })) }));
  // Each NUL contributes six JSON bytes, but only one byte toward each raw record limit.
  const nuls = Math.floor((limit - overhead) / 6);
  const first = "\u0000".repeat(Math.floor(nuls / 2));
  const second = "\u0000".repeat(nuls - first.length) + " ".repeat((limit - overhead) % 6);
  assert.equal(captureLocalRecovery(storage(new Map([[keys[0], first], [keys[1], second]]))).length, limit);
  assert.throws(() => captureLocalRecovery(storage(new Map([[keys[0], first], [keys[1], second + " "]]))), /64 MiB/);
});
