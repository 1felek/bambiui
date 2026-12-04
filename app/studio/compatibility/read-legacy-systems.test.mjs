import assert from "node:assert/strict";
import test, { after } from "node:test";
import { installParityLoader } from "../page-document/parity-loader.mjs";
import { defaultSystem, STORAGE_KEY } from "../tokens.ts";
import { LEGACY_SYSTEM_KEY, LEGACY_SYSTEMS_KEY } from "./legacy-keys.ts";
import { readLegacySystems } from "./read-legacy-systems.ts";

const loader = installParityLoader();
const { SYSTEMS_KEY, loadSystems } = await import("../systems.ts");
after(() => loader.cleanup());

const singleton = JSON.stringify({ ...defaultSystem, name: "Mirror" });
const stored = { version: 1, activeId: "main", systems: [{ id: "main", system: defaultSystem }] };
const legacy = { version: 2, name: "Old format", global: defaultSystem.themes.light.global, components: defaultSystem.themes.light.components };
const read = (values) => ({ getItem: key => values.get(key) ?? null });

test("read-only view preserves precedence and normalization in memory without changing raw strings", () => {
  assert.equal(LEGACY_SYSTEMS_KEY, SYSTEMS_KEY);
  assert.equal(LEGACY_SYSTEM_KEY, STORAGE_KEY);
  for (const [raw, source] of [[JSON.stringify(stored), "collection"], ["", "singleton"], [null, "singleton"]]) {
    const data = new Map([[STORAGE_KEY, ` \n${singleton} `]]);
    if (raw !== null) data.set(SYSTEMS_KEY, raw);
    const before = [...data];
    assert.deepEqual(readLegacySystems(read(data)), { kind: "available", source, collection: loadSystems(read(data)) });
    assert.deepEqual([...data], before);
  }
  const raw = ` ${JSON.stringify(legacy)}\n`;
  const data = new Map([[STORAGE_KEY, raw]]);
  const result = readLegacySystems(read(data));
  assert.equal(result.kind, "available");
  assert.equal(result.collection.systems[0].system.version, 3);
  assert.equal(data.get(STORAGE_KEY), raw);
});

test("missing, invalid and inaccessible Systems do not yield an editable fallback", () => {
  assert.deepEqual(readLegacySystems(read(new Map())), { kind: "missing" });
  assert.deepEqual(readLegacySystems({ getItem() { throw new Error("denied"); } }), { kind: "blocked" });
  for (const invalid of ["{", '{"version":999}', JSON.stringify({ ...stored, activeId: "missing" }), JSON.stringify({ ...stored, systems: [...stored.systems, ...stored.systems] }), JSON.stringify({ ...stored, systems: [{ id: "main", system: { version: 999 } }] })]) {
    const data = new Map([[SYSTEMS_KEY, invalid], [STORAGE_KEY, singleton]]);
    assert.deepEqual(readLegacySystems(read(data)), { kind: "blocked" }, invalid);
  }
  assert.deepEqual(readLegacySystems(read(new Map([[STORAGE_KEY, '{"version":999}']]))), { kind: "blocked" });
});
