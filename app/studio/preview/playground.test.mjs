import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { findNativeComponent, validateNativeMetadata } from "../style/metadata.ts";
import { createBindingRegistry, nativeBinding, playgroundControls, resolveNativePreview, resolvePlaygroundConfig } from "./binding.ts";

const data = JSON.parse(readFileSync(new URL("../catalog/generated/metadata.json", import.meta.url), "utf8"));
const switchDescriptor = input => input.libraries.find(library => library.id === "base-ui").components.find(component => component.id === "switch");

for (const [label, edit, error] of [
  ["non-boolean default", prop => { prop.control.default = "false"; }, /control.default/],
  ["missing default", prop => { delete prop.control.default; }, /control.default/],
  ["empty label", prop => { prop.control.label = ""; }, /control.label/],
  ["unknown field", prop => { prop.control.override = true; }, /unknown field/],
  ["reserved prop", prop => { prop.name = "onChange"; }, /composition-owned/],
]) {
  test(`playground validation rejects ${label}`, () => {
    const copy = structuredClone(data);
    edit(switchDescriptor(copy).props.find(prop => prop.name === "disabled"));
    assert.throws(() => validateNativeMetadata(copy), error);
  });
}

test("configuration is detached and limited to validated metadata plus the binding allowlist", () => {
  const metadata = validateNativeMetadata(data);
  const component = findNativeComponent(metadata, "base-ui", "switch");
  const binding = nativeBinding("base-ui", "base-switch", ["root", "thumb"], false, () => null, ["root.disabled", "root.name", "root.defaultChecked"]);
  const controls = playgroundControls(component, binding);
  const changes = new Map([["root.disabled", true], ["root.name", "alerts_1"]]);
  const config = resolvePlaygroundConfig(controls, changes);
  assert.deepEqual([...config], [...changes]);
  changes.set("root.disabled", false);
  assert.equal(config.get("root.disabled"), true);
  assert.deepEqual([...resolvePlaygroundConfig(controls, new Map())], [["root.disabled", false], ["root.name", "notifications"]]);
  for (const key of ["root.defaultChecked", "root.readOnly", "root.onChange"]) {
    assert.throws(() => resolvePlaygroundConfig(controls, new Map([[key, true]])), /Unsupported playground control/);
  }
  assert.throws(() => resolvePlaygroundConfig(controls, new Map([["root.name", "a b"]])), /invalid string/);
  assert.throws(() => resolvePlaygroundConfig(controls, new Map([["root.disabled", "true"]])), /expected one of/);
});

test("a test-only descriptor and binding opt in to a new enum control without shared branches", () => {
  const copy = structuredClone(data);
  const library = copy.libraries.find(item => item.id === "base-ui");
  const fixture = { ...switchDescriptor(copy), id: "fixture", binding: "fixture-binding", props: [
    { part: "root", name: "orientation", kind: "enum", choices: ["vertical", "horizontal"], control: { label: "Fixture orientation", default: "vertical" } },
  ] };
  library.components.push(fixture);
  const registry = createBindingRegistry([nativeBinding("base-ui", "fixture-binding", ["root", "thumb"], false, () => null, ["root.orientation"])]);
  const selected = resolveNativePreview(validateNativeMetadata(copy), registry, "base-ui", "fixture");
  assert.equal(selected.status, "ready");
  const controls = playgroundControls(selected.component, selected.binding);
  assert.equal(controls[0].control.label, "Fixture orientation");
  assert.equal(resolvePlaygroundConfig(controls, new Map()).get("root.orientation"), "vertical");
  assert.equal(resolvePlaygroundConfig(controls, new Map([["root.orientation", "horizontal"]])).get("root.orientation"), "horizontal");
  assert.throws(() => resolvePlaygroundConfig(controls, new Map([["root.orientation", "diagonal"]])), /expected one of/);
  fixture.props[0].control.default = "diagonal";
  assert.throws(() => validateNativeMetadata(copy), /control.default/);
});
