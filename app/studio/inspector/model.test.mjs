import assert from "node:assert/strict";
import test from "node:test";
import { architectureProbeMetadata } from "../catalog/architecture-probes.ts";
import { createFoundation } from "../foundation/schema.ts";
import { resolveFoundation } from "../foundation/resolve.ts";
import { compatibleStyleTokens, readStyleValue, styleFieldNames } from "../style/fields.ts";
import { findNativeComponent, validateNativeMetadata } from "../style/metadata.ts";
import { createStyleOverrides, resetStyleOverride, setStyleOverride } from "../style/overrides.ts";
import { createStyleEngine } from "../style/resolve.ts";
import { anatomyRows, authoredOverride, draftFor } from "./model.ts";

const library = "base-ui";
const metadata = validateNativeMetadata(architectureProbeMetadata);
const base = metadata.libraries.find(value => value.id === library);

test("the matrix traverses logical anatomy, companion exports and structural parts", () => {
  for (const component of base.components) {
    const rows = anatomyRows(component);
    assert.equal(rows.length, component.parts.length);
    for (const [index, row] of rows.entries()) {
      assert.equal(row.states[0].id, "base");
      assert.deepEqual(row.states.slice(1).map(s => s.id), row.part.states.map(s => s.id));
      if (row.part.parent) assert.ok(rows.slice(0, index).some(parent => parent.part.id === row.part.parent && parent.depth === row.depth - 1));
    }
  }
  const dialog = anatomyRows(findNativeComponent(metadata, library, "dialog"));
  assert.equal(dialog.find(x => x.part.id === "root").part.render, "context");
  assert.deepEqual(dialog.find(x => x.part.id === "portal").states[0].fields, []);
  assert.equal(anatomyRows(findNativeComponent(metadata, library, "radio-group")).find(x => x.part.id === "item").name, "Radio.Root");
});

test("token choices match the registry validator and literal drafts cannot bypass it", () => {
  const references = new Set(styleFieldNames.flatMap(field => compatibleStyleTokens(field)));
  for (const field of styleFieldNames) for (const ref of references) {
    const read = () => readStyleValue(field, { kind: "token", ref }, "value");
    if (compatibleStyleTokens(field).includes(ref)) assert.deepEqual(read(), { kind: "token", ref });
    else assert.throws(read, /incompatible reference/);
  }
  const target = { library, component: "switch", part: "root", state: "base", mode: "all", field: "width" };
  assert.deepEqual(authoredOverride(target, { ...draftFor(), literal: "42.5", unit: "%" }).value, { kind: "literal", value: 42.5, unit: "%" });
  for (const literal of ["101", "1e1", "", "var(--width)"]) assert.throws(() => authoredOverride(target, { ...draftFor(), literal, unit: "%" }));
  assert.throws(() => authoredOverride({ ...target, field: "font-weight" }, { ...draftFor(), literal: "400.5" }), /integer/);
  assert.throws(() => authoredOverride({ ...target, field: "outline-color" }, { ...draftFor(), literal: "transparent" }), /hex/);
});

test("a synthetic validated descriptor drives new rows, state fields and resolver provenance without inspector changes", () => {
  const sample = {
    ...base.components[0], id: "sample", name: "Fixture only", binding: "fixture-sample", portal: null, props: [], cssVariables: [],
    parts: [
      { id: "context", export: "Root", parent: null, render: "context", attach: "none", fields: {}, states: [] },
      { id: "surface", export: "Surface", parent: "context", render: "element", attach: "className", fields: { opacity: null }, states: [
        { id: "active", when: [{ kind: "pseudo", name: "active" }], fields: { gap: { kind: "token", ref: "spacing.md" } } },
      ] },
    ],
  };
  const fixture = validateNativeMetadata({ ...architectureProbeMetadata, libraries: [{ ...base, components: [sample] }] });
  const rows = anatomyRows(findNativeComponent(fixture, library, sample.id));
  assert.deepEqual(rows.map(row => [row.part.id, row.depth, row.states.map(({ id, fields }) => [id, fields])]), [
    ["context", 0, [["base", []]]], ["surface", 1, [["base", ["opacity"]], ["active", ["gap"]]]],
  ]);
  const target = { library, component: sample.id, part: "surface", state: "active", mode: "all", field: "gap" };
  const foundation = resolveFoundation(createFoundation());
  const rules = (overrides, mode) => createStyleEngine(fixture, overrides, foundation).resolveComponent(library, sample.id, mode);
  const empty = createStyleOverrides();
  const shared = setStyleOverride(fixture, empty, authoredOverride(target, { ...draftFor(), literal: "21" }));
  const dark = { ...target, mode: "dark" };
  const both = setStyleOverride(fixture, shared, authoredOverride(dark, { ...draftFor(), literal: "36" }));
  const active = (overrides, mode) => rules(overrides, mode).find(rule => rule.state === "active").declarations[0];
  assert.deepEqual(rules(empty, "light")[0].declarations, []);
  assert.deepEqual(active(empty, "light"), { field: "gap", cssValue: "8px", source: "default" });
  assert.deepEqual(active(both, "light"), { field: "gap", cssValue: "21px", source: "shared-override" });
  assert.deepEqual(active(both, "dark"), { field: "gap", cssValue: "36px", source: "mode-override" });
  assert.equal(active(resetStyleOverride(fixture, both, dark), "dark").cssValue, "21px");
});
