import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { validateNativeMetadata } from "../style/metadata.ts";
import { availableNativePreviews, createBindingRegistry, nativeBinding, nativePreviewScope, resolveNativePreview } from "./binding.ts";

const data = JSON.parse(readFileSync(new URL("../catalog/generated/metadata.json", import.meta.url), "utf8"));
const metadata = validateNativeMetadata(data);
const View = () => null;
const sample = nativeBinding("base-ui", "base-switch", ["root", "thumb"], false, View);

test("bindings are resolved from validated metadata, not by family name or executing native code", () => {
  const registry = createBindingRegistry([sample, { ...sample, library: "radix-primitives" }]);
  const resolved = resolveNativePreview(metadata, registry, "base-ui", "switch");
  assert.equal(resolved.status, "ready");
  assert.equal(resolved.binding.View, View);
  assert.equal(resolved.binding.binding, "base-switch");
  assert.deepEqual(availableNativePreviews(metadata, registry).map(({ library, id }) => [library, id]), [["base-ui", "switch"]]);
  assert.throws(() => resolveNativePreview(data, registry, "base-ui", "switch"), /validated metadata snapshot/);
  assert.deepEqual(resolveNativePreview(metadata, registry, "base-ui", "missing"), { status: "unavailable", reason: "No verified native metadata." });
  assert.deepEqual(resolveNativePreview(metadata, registry, "radix-primitives", "switch"), { status: "unavailable", reason: "No native specimen binding." });
});

test("rejects invalid registration and reports stale binding targets or portal requirements", () => {
  assert.throws(() => createBindingRegistry([sample, sample]), /Duplicate native binding/);
  assert.throws(() => createBindingRegistry([{ ...sample, parts: ["root", "root"] }]), /Duplicate native part/);
  assert.throws(() => createBindingRegistry([{ ...sample, binding: "base/switch" }]), /invalid string/);
  assert.throws(() => createBindingRegistry([{ ...sample, View: "span" }]), /Invalid native binding/);
  for (const bad of [{ ...sample, parts: ["root", "other"] }, { ...sample, portal: true }]) {
    assert.deepEqual(resolveNativePreview(metadata, createBindingRegistry([bad]), "base-ui", "switch"), { status: "unavailable", reason: "Native binding does not match verified anatomy." });
  }
  const supplied = { ...sample, parts: [...sample.parts] };
  const registry = createBindingRegistry([supplied]);
  supplied.parts.push("later");
  assert.deepEqual(registry.get("base-ui", "base-switch").parts, ["root", "thumb"]);
});

test("scope encoding is stable and does not merge punctuated, uppercase or nested React identities", () => {
  const ids = ["_R_0_", "_r_0_", "_R_a_", "_R_aH1_", "_R-aH1_", "-2m-", "R", "r"];
  const scopes = ids.map(nativePreviewScope);
  assert.equal(new Set(scopes).size, ids.length);
  assert.deepEqual(ids.map(nativePreviewScope), scopes);
  for (const scope of scopes) assert.match(scope, /^[a-z][a-z0-9-]{0,47}$/);
  assert.throws(() => nativePreviewScope(""), /Missing React preview identity/);
});

test("bounded companion imports keep old descriptors while rejecting malformed multi-import anatomy", () => {
  const base = metadata.libraries.find(library => library.id === "base-ui");
  assert.deepEqual(base.components.find(c => c.id === "radio-group").parts.map(p => [p.id, p.importId ?? null, p.export]), [
    ["group", null, null], ["indicator", "radio", "Indicator"], ["item", "radio", "Root"],
  ]);
  assert.ok(!Object.hasOwn(base.components.find(c => c.id === "switch"), "imports"));
  for (const [change, expected] of [
    [d => { d.imports[0].from = "other-package/radio"; }, /pinned package/],
    [d => { d.imports[0].id = "missing"; }, /unknown companion import/],
    [d => { d.imports.push(d.imports[0]); }, /duplicate radio/],
    [d => { d.imports.push({ id: "extra", ...d.import }); }, /duplicate @base-ui/],
    [d => { d.imports.push({ id: "extra", from: "@base-ui/react/button", name: "Button" }); }, /must supply a native part/],
    [d => { d.parts.find(p => p.id === "item").export = null; }, /direct import supplies exactly one part/],
  ]) {
    const clone = structuredClone(data);
    change(clone.libraries.find(l => l.id === "base-ui").components.find(c => c.id === "radio-group"));
    assert.throws(() => validateNativeMetadata(clone), expected);
  }
});
