import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { editFoundation } from "../foundation/operations.ts";
import { foundationTokenReferences, resolveFoundation } from "../foundation/resolve.ts";
import { createFoundation } from "../foundation/schema.ts";
import { parseFoundation } from "../foundation/serialization.ts";
import { baseDeliveries } from "../preview/base-delivery.ts";
import { createBindingRegistry, nativeBinding } from "../preview/binding.ts";
import { emitScopedCss, nativePartAttributes } from "../style/css.ts";
import { validateNativeMetadata } from "../style/metadata.ts";
import { createStyleOverrides, setStyleOverride } from "../style/overrides.ts";
import { createStyleEngine } from "../style/resolve.ts";
import { componentArtifacts, foundationArtifacts } from "./artifacts.ts";

const data = JSON.parse(readFileSync(new URL("../catalog/generated/metadata.json", import.meta.url), "utf8"));
const metadata = validateNativeMetadata(data);
const library = "base-ui";
const base = metadata.libraries.find(item => item.id === library);
const makeBinding = (item, delivery = baseDeliveries[item.binding]) => nativeBinding(library, item.binding,
  item.parts.filter(part => part.attach === "className").map(part => part.id), Boolean(item.portal), () => null, [], delivery);
const registry = createBindingRegistry(base.components.map(item => makeBinding(item)));
const foundation = editFoundation(createFoundation(), { kind: "set-color-override", mode: "dark", token: "primary", value: "#123456" });
const overrides = setStyleOverride(metadata, createStyleOverrides(), { target: { library, component: "switch", part: "root", state: "checked", mode: "all", field: "background-color" }, value: { kind: "token", ref: "color.primary" } });

test("foundation CSS and canonical JSON are byte stable and contain both modes", () => {
  const files = foundationArtifacts(foundation);
  assert.deepEqual(foundationArtifacts(parseFoundation(files.json.text)), files);
  const [light, dark] = files.css.text.split("\n\n");
  for (const block of [light, dark]) {
    const names = [...block.matchAll(/(--bui-[a-z0-9-]+):/g)].map(match => match[1]);
    assert.equal(new Set(names).size, foundationTokenReferences.length);
  }
  assert.match(light, /^:root, \[data-bui-mode="light"\]/);
  assert.match(dark, /--bui-color-primary: #123456;/);
  assert.doesNotMatch(files.json.text, /colorScale|history|playground/);
});

test("every export uses the exact preview class mapping and editable stylesheet, after scoped structure", () => {
  const engine = createStyleEngine(metadata, overrides, resolveFoundation(foundation));
  for (const descriptor of base.components) {
    const input = { metadata, registry, library, component: descriptor.id, scope: "sample-one", foundation, overrides };
    const files = componentArtifacts(input);
    assert.deepEqual(componentArtifacts({ ...input, foundation: structuredClone(foundation), overrides: structuredClone(overrides) }), files);
    assert.equal(files.css.text, baseDeliveries[descriptor.binding].structuralCss(input.scope) + emitScopedCss(engine, input));
    for (const part of descriptor.parts.filter(item => item.attach === "className")) {
      assert.ok(files.tsx.text.includes(nativePartAttributes(engine, input, part.id, "dark").className));
    }
    assert.ok(files.tsx.text.includes(`import "./${files.css.filename}";`));
    assert.doesNotMatch(files.tsx.text, /playground|bambiui\/|radix-ui/);
  }
  const dialog = componentArtifacts({ metadata, registry, library, component: "dialog", foundation, overrides });
  assert.match(dialog.tsx.text, /portal && <Dialog\.Portal container=\{portal\}/);
  assert.match(dialog.tsx.text, /\{\.\.\.structure\("portal"\)\}.*ref=\{setPortal\}/);
});

test("authored and selector input cannot escape CSS or leak into reviewed TSX", () => {
  const input = { metadata, registry, library, component: "switch", foundation, overrides };
  for (const scope of ['x"]} body{color:red}', "x\n", "</style>"]) assert.throws(() => componentArtifacts({ ...input, scope }), /scope.id/);
  assert.throws(() => componentArtifacts({ ...input, overrides: { ...overrides, overrides: [
    { ...overrides.overrides[0], value: { kind: "literal", value: "</style><script>" } },
  ] } }), /hex color/);
  assert.equal(componentArtifacts({ ...input, library: "radix-primitives" }), null);
});

test("an additional verified descriptor and trusted binding supply a native example without exporter changes", () => {
  const copy = structuredClone(data);
  const lib = copy.libraries.find(item => item.id === library);
  const descriptor = { ...lib.components.find(item => item.id === "switch"), id: "export-fixture", binding: "export-fixture" };
  lib.components.push(descriptor);
  const fixtureRegistry = createBindingRegistry([makeBinding(descriptor, baseDeliveries["base-switch"])]);
  const result = componentArtifacts({ metadata: validateNativeMetadata(copy), registry: fixtureRegistry, library, component: descriptor.id, foundation, overrides });
  assert.match(result.css.text, /bui-base-ui_export-fixture_root/);
  assert.match(result.tsx.text, /import \{ Switch \} from "@base-ui\/react\/switch";/);
});
