import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { architectureProbeMetadata } from "../catalog/architecture-probes.ts";
import { validateNativeMetadata } from "../style/metadata.ts";
import { workspaceCatalog } from "./catalog-selection.ts";
import { createWorkspace, workspaceCodec } from "./document.ts";
import { createWorkspaceSession, workspaceStorageKey as key } from "./session.ts";

const base = "base-ui";
const metadata = validateNativeMetadata({ ...architectureProbeMetadata, libraries: architectureProbeMetadata.libraries.filter(library => library.id === base) });
const codec = workspaceCodec(metadata);
const clean = codec.serialize(createWorkspace());
const override = { target: { library: base, component: "switch", part: "root", state: "checked", mode: "dark", field: "background-color" }, value: { kind: "literal", value: "#123456" } };
const record = entry => ({ ...createWorkspace(), styles: { ...createWorkspace().styles, overrides: [entry] } });

function harness(raw = null, initialFailure = "") {
  let failure = initialFailure;
  const calls = [];
  const port = {
    getItem(name) { assert.equal(name, key); calls.push("get"); if (failure === "read") throw Error("blocked"); return raw; },
    setItem(name, value) { assert.equal(name, key); calls.push("set"); if (failure === "quota") throw Error("quota"); raw = value; },
    removeItem(name) { assert.equal(name, key); calls.push("remove"); if (failure === "remove") throw Error("blocked"); raw = null; },
  };
  function start() {
    const session = createWorkspaceSession(metadata, () => { if (failure === "access") throw Error("blocked"); return port; });
    assert.equal(session.getServerSnapshot().persistence.status, "loading");
    session.subscribe(() => {});
    return session;
  }
  return { start, calls, raw: () => raw, replace: next => { raw = next; }, fail: next => { failure = next; } };
}

const spacing = { kind: "set-value", domain: "spacing", token: "md", value: 19 };

test("workspace JSON is canonical, strict and library-scoped", () => {
  const input = record({ ...override, value: { kind: "literal", value: "#AABBCC" } });
  const canonical = codec.serialize(input);
  assert.equal(codec.serialize(codec.parse(canonical)), canonical);
  assert.match(canonical, /#aabbcc/);
  assert.throws(() => codec.parse(clean.replace('"version":1', '"version":1,"versi\\u006fn":1')), /duplicate/);
  assert.throws(() => codec.parse(clean.replace('"version":1', '"version":2')), /unsupported workspace version/);
  assert.throws(() => codec.parse(" ".repeat(4 * 1024 * 1024 + 1)), /at most/);
  assert.throws(() => codec.parse(JSON.stringify({ ...input, mode: "dark" })), /unknown field/);
  assert.throws(() => codec.parse(JSON.stringify(record({ ...override, target: { ...override.target, library: "radix-primitives" } }))), /library/);
});

test("authored edits, exact override reset and import are immutable transactions", () => {
  const store = harness();
  const session = store.start();
  const first = session.getSnapshot().document;
  assert.deepEqual(store.calls, ["get"]);
  session.edit(spacing);
  session.setOverride(override);
  assert.equal(first.foundation.spacing.md, 8);
  assert.equal(session.getSnapshot().document.foundation.spacing.md, 19);
  assert.deepEqual(session.getSnapshot().document.styles.overrides, [override]);
  const before = session.exportJson();
  const calls = store.calls.length;
  assert.throws(() => session.importJson(before.replace('"checked"', '"not-a-state"')));
  assert.equal(session.exportJson(), before);
  assert.equal(store.calls.length, calls);
  session.edit({ kind: "reset-document" });
  assert.deepEqual(session.getSnapshot().document.styles.overrides, [override]);
  session.resetOverride(override.target);
  assert.equal(session.exportJson(), clean);
  session.importJson(before);
  assert.equal(session.exportJson(), before);
  session.undo();
  assert.equal(session.exportJson(), clean);
  session.importJson(clean);
  assert.equal(session.getSnapshot().canRedo, true);
  session.redo();
  assert.equal(store.raw(), before);
  const restored = store.start();
  assert.equal(restored.exportJson(), before);
  assert.equal(restored.getSnapshot().canUndo, false);
  assert.equal(store.calls.at(-1), "get");
});

test("invalid and unsupported stored data stays intact until explicit removal", () => {
  const wrongLibrary = JSON.stringify(record({ ...override, target: { ...override.target, library: "radix-primitives" } }));
  for (const raw of ["{broken", clean.replace('"version":1', '"version":2'), wrongLibrary]) {
    const store = harness(raw);
    const session = store.start();
    assert.equal(session.getSnapshot().persistence.status, "invalid");
    session.edit(spacing);
    session.save();
    assert.equal(session.recoveryCopy(), raw);
    assert.equal(store.raw(), raw);
    assert.deepEqual(store.calls, ["get"]);
    store.fail("remove");
    session.removeInvalidRecord();
    assert.equal(store.raw(), raw);
    assert.equal(session.recoveryCopy(), raw);
    store.fail("");
    session.removeInvalidRecord();
    assert.equal(store.raw(), null);
    assert.equal(session.getSnapshot().document.foundation.spacing.md, 19);
    session.save();
    assert.equal(store.raw(), session.exportJson());
  }
});

test("storage read and quota failures preserve in-memory edits and previous bytes", () => {
  for (const error of ["read", "access"]) {
    const store = harness(clean, error);
    const session = store.start();
    session.edit(spacing);
    session.save();
    assert.equal(session.getSnapshot().persistence.status, "read-failed");
    assert.equal(store.raw(), clean);
    assert.equal(session.getSnapshot().document.foundation.spacing.md, 19);
  }
  const store = harness(clean, "quota");
  const session = store.start();
  session.edit(spacing);
  assert.equal(store.raw(), clean);
  assert.equal(session.getSnapshot().persistence.status, "write-failed");
  store.fail("");
  session.save();
  assert.equal(store.raw(), session.exportJson());
  store.replace("another tab");
  session.undo();
  assert.equal(session.getSnapshot().persistence.status, "conflict");
  assert.equal(store.raw(), "another tab");
});

test("catalog selection joins eligible evidence and bindings without family branches", () => {
  const inventory = JSON.parse(readFileSync(new URL("../catalog/generated/inventory.json", import.meta.url), "utf8"));
  const previews = architectureProbeMetadata.libraries.flatMap(library => library.components.map(({ id, name }) => ({ id, name, library: library.id })));
  let result = workspaceCatalog(inventory, previews, base);
  assert.equal(result.length, 37);
  assert.deepEqual(result.filter(entry => entry.available).map(entry => entry.id), ["accordion", "dialog", "radio-group", "switch", "tabs"]);
  assert.equal(result.filter(entry => entry.coverage === "discovered").length, 32);
  const example = { library: base, id: "button", name: "Button" };
  assert.equal(workspaceCatalog(inventory, [...previews, example], base).find(entry => entry.id === "button").available, false);
  inventory.libraries.find(library => library.id === base).entries.find(entry => entry.id === "button").coverage = "preview-ready";
  assert.equal(workspaceCatalog(inventory, previews, base).find(entry => entry.id === "button").available, false);
  result = workspaceCatalog(inventory, [...previews, example], base);
  assert.equal(result.find(entry => entry.id === "button").available, true);
});
