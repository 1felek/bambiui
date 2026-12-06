import assert from "node:assert/strict";
import test from "node:test";

import { architectureProbeMetadata } from "../catalog/architecture-probes.ts";
import { editFoundation } from "../foundation/operations.ts";
import { resolveFoundation } from "../foundation/resolve.ts";
import { createFoundation } from "../foundation/schema.ts";
import { emitScopedCss, nativePartAttributes } from "./css.ts";
import { readStyleValue, styleFields } from "./fields.ts";
import { findNativeComponent, getStyleCapabilities, validateNativeMetadata } from "./metadata.ts";
import { createStyleOverrides, resetStyleOverride, setStyleOverride, validateStyleOverrides } from "./overrides.ts";
import { createStyleEngine } from "./resolve.ts";
import { StyleValidationError } from "./validation.ts";

const metadata = validateNativeMetadata(architectureProbeMetadata);
const foundation = resolveFoundation(createFoundation());
const literal = (value, unit) => unit === undefined ? { kind: "literal", value } : { kind: "literal", value, unit };
const token = ref => ({ kind: "token", ref });
const target = (overrides = {}) => ({ library: "base-ui", component: "switch", part: "root", state: "checked", mode: "all", field: "background-color", ...overrides });
const entry = (value, overrides) => ({ target: target(overrides), value });
const edit = (styles, value, overrides) => setStyleOverride(metadata, styles, entry(value, overrides));
const engine = (styles = createStyleOverrides(), resolver = foundation, catalog = metadata) => createStyleEngine(catalog, styles, resolver);
const selection = { library: "base-ui", component: "switch", scope: "preview-1" };
const resolve = (styleEngine, { library, component, part, state, field } = target(), mode = "light") => styleEngine.resolveComponent(library, component, mode)
  .find(rule => rule.part === part && rule.state === state)?.declarations.find(decl => decl.field === field);
const patch = (apply) => { const document = structuredClone(architectureProbeMetadata); apply(document); return document; };
const baseSwitch = document => document.libraries[0].components[0];
const baseDialog = document => document.libraries[0].components[2];

function rejects(action, message) {
  assert.throws(action, error => error instanceof StyleValidationError && message.test(error.message));
}

test("probe catalog preserves native anatomy, part-specific states and portal distinctions", () => {
  assert.deepEqual(metadata.libraries.map(library => [library.id, library.components.map(c => c.id)]), [
    ["base-ui", ["accordion", "dialog", "radio-group", "switch", "tabs"]], ["radix-primitives", ["accordion", "dialog", "switch"]],
  ]);
  const base = findNativeComponent(metadata, "base-ui", "accordion");
  const radix = findNativeComponent(metadata, "radix-primitives", "accordion");
  assert.deepEqual(base.parts.find(p => p.id === "trigger").states[0].when, [{ kind: "attribute", name: "data-panel-open" }]);
  assert.deepEqual(radix.parts.find(p => p.id === "trigger").states[0].when, [{ kind: "attribute", name: "data-state", equals: "open" }]);
  assert.ok(base.parts.some(p => p.id === "panel"));
  assert.ok(radix.parts.some(p => p.id === "content"));
  for (const [library, dialogPart] of [["base-ui", "popup"], ["radix-primitives", "content"]]) {
    const dialog = findNativeComponent(metadata, library, "dialog");
    assert.deepEqual(dialog.portal, { part: "portal", containerProp: "container" });
    assert.equal(dialog.parts.find(p => p.id === "root").render, "context");
    assert.equal(dialog.parts.find(p => p.id === "portal").attach, "none");
    assert.ok(getStyleCapabilities(dialog, dialogPart, "open")["border-color"] === null);
  }
});

test("metadata is canonically ordered, detached and frozen; precedence order is authored", () => {
  const raw = patch(doc => {
    doc.libraries.reverse();
    for (const library of doc.libraries) {
      library.components.reverse();
      for (const component of library.components) { component.parts.reverse(); component.props.reverse(); component.evidence.types.reverse(); }
    }
  });
  const canonical = validateNativeMetadata(raw);
  assert.equal(JSON.stringify(canonical), JSON.stringify(metadata));
  raw.libraries[0].components[0].name = "Changed";
  assert.equal(findNativeComponent(canonical, "radix-primitives", "dialog").name, "Dialog");
  assert.throws(() => canonical.libraries[0].components[0].parts[0].states.push({}));
  rejects(() => engine(createStyleOverrides(), foundation, JSON.parse(JSON.stringify(metadata))), /expected a validated metadata snapshot/);
});

test("metadata rejects versions, unknown fields, duplicate identities and invalid references", () => {
  for (const [mutate, error] of [
    [doc => { doc.version = 2; }, /metadata.version/],
    [doc => { doc.coverage = []; }, /metadata: unknown field/],
    [doc => { doc.libraries[1].id = doc.libraries[0].id; }, /duplicate base-ui/],
    [doc => { doc.libraries[0].version = "^1.8.0"; }, /version: invalid string/],
    [doc => { doc.libraries[0].components.push(baseSwitch(doc)); }, /duplicate switch/],
    [doc => { baseDialog(doc).binding = baseSwitch(doc).binding; }, /duplicate base-switch/],
    [doc => { baseSwitch(doc).parts.push(baseSwitch(doc).parts[0]); }, /duplicate root/],
    [doc => { baseSwitch(doc).parts[0].id = "root\n"; }, /id: invalid string/],
    [doc => { baseSwitch(doc).parts[0].parent = "thumb"; }, /cyclic anatomy/],
    [doc => { baseSwitch(doc).parts[1].parent = "portal"; }, /unknown parent/],
    [doc => { baseSwitch(doc).parts[1].parent = null; }, /single anatomy root/],
    [doc => { baseSwitch(doc).import.from = "other-lib/switch"; }, /pinned package/],
    [doc => { baseSwitch(doc).evidence.docs = "javascript:unexpected"; }, /docs: invalid string/],
    [doc => { baseSwitch(doc).props[0].name = "onChange"; }, /composition-owned prop/],
    [doc => { baseSwitch(doc).props[0].part = "missing"; }, /unknown part/],
    [doc => { baseSwitch(doc).parts[0].states[0].id = "base"; }, /base is reserved/],
    [doc => { baseSwitch(doc).parts[0].states[1].id = "checked"; }, /duplicate checked/],
    [doc => { baseSwitch(doc).parts[0].states[1].when = baseSwitch(doc).parts[0].states[0].when; }, /selectors.*duplicate/],
  ]) rejects(() => validateNativeMetadata(patch(mutate)), error);
});

test("portal/control parts cannot receive editable classes and need a scoped policy", () => {
  for (const [mutate, error] of [
    [doc => { baseDialog(doc).portal = null; }, /explicit scoped container policy/],
    [doc => { baseDialog(doc).portal.part = "root"; }, /single native portal part/],
    [doc => { baseDialog(doc).props.push({ part: "portal", name: "container", kind: "string" }); }, /binding-owned/],
    [doc => { baseDialog(doc).parts.find(p => p.id === "portal").attach = "className"; }, /not editable elements/],
    [doc => { baseDialog(doc).parts.find(p => p.id === "root").fields.width = literal(10, "px"); }, /require a className target/],
  ]) rejects(() => validateNativeMetadata(patch(mutate)), error);
});

test("field policies accept only their own token category even when units match", () => {
  const examples = [
    ["background-color", "colorScale.neutral.950", "spacing.sm"], ["border-color", "color.border", "color.source"],
    ["padding-inline", "spacing.md", "shape.md"], ["width", "spacing.sm", "typography.fontSize"],
    ["border-radius", "shape.md", "spacing.md"], ["font-family", "typography.fontFamily", "color.primary"],
    ["font-size", "typography.fontSize", "spacing.md"], ["font-weight", "typography.fontWeight", "typography.lineHeight"],
    ["line-height", "typography.lineHeight", "typography.fontWeight"], ["letter-spacing", "typography.letterSpacing", "typography.fontSize"],
  ];
  for (const [field, valid, invalid] of examples) {
    assert.deepEqual(readStyleValue(field, token(valid), "test"), token(valid));
    rejects(() => readStyleValue(field, token(invalid), "test"), /incompatible reference/);
  }
  for (const field of ["border-width", "border-style", "opacity", "outline-width"]) {
    rejects(() => readStyleValue(field, token("spacing.sm"), "test"), /incompatible reference/);
  }
  rejects(() => readStyleValue("color", { ...token("color.primary"), value: "red" }, "test"), /only take a reference/);
  rejects(() => readStyleValue("color", Object.defineProperty({ kind: "literal" }, "value", { enumerable: true, get() { assert.fail("must not invoke getter"); } }), "test"), /data field/);
});

test("literals enforce units, bounds and safe value grammars", () => {
  for (const [field, value, expected = value] of [
    ["width", literal(100, "%")], ["max-height", literal(2048, "px")], ["border-radius", literal(50, "%")],
    ["font-weight", literal(575)], ["line-height", literal(0.8)], ["letter-spacing", literal(-5, "px")],
    ["color", literal("#ABCDEF"), literal("#abcdef")], ["background-color", literal("transparent")],
    ["font-family", literal("mono")], ["border-style", literal("dashed")], ["opacity", literal(-0), literal(0)],
  ]) assert.deepEqual(readStyleValue(field, value, "test"), expected);
  for (const [field, value] of [
    ["width", literal(100.01, "%")], ["width", literal(2048.01, "px")], ["height", literal(12, "em")],
    ["height", literal(Infinity, "px")], ["height", literal(NaN, "px")], ["height", literal("10", "px")],
    ["gap", literal(25, "%")], ["margin-inline", literal(-1, "px")], ["font-weight", literal(575.25)],
    ["font-weight", literal(500, "px")], ["letter-spacing", literal(-5.1, "px")], ["opacity", literal(1.01)],
    ["outline-width", literal(0, "px")], ["outline-color", literal("transparent")], ["font-family", literal("url(x)")],
    ["border-style", literal("hidden")], ["color", literal("red")], ["color", literal("#112233\n")],
    ["color", literal("#fff; display:none")], ["color", literal("</style>")],
  ]) rejects(() => readStyleValue(field, value, "test"), /^test/);
  assert.ok(Object.isFrozen(styleFields.width));
});

test("only declared eligible part/state fields can be edited; unset fields remain sparse", () => {
  const empty = createStyleOverrides();
  for (const [overrides, message] of [
    [{ part: "imaginary" }, /not an editable class target/], [{ state: "hover" }, /unknown native state/],
    [{ field: "transform" }, /unsupported style field/], [{ field: "width" }, /not eligible/],
    [{ mode: "auto" }, /expected one of/], [{ library: "other" }, /unknown native library/],
  ]) rejects(() => edit(empty, literal("#ffffff"), overrides), message);
  rejects(() => validateNativeMetadata(patch(doc => { baseSwitch(doc).parts[0].fields["outline-width"] = literal(2, "px"); })), /require a focus-visible state/);
  rejects(() => validateNativeMetadata(patch(doc => { baseSwitch(doc).parts[0].fields["--background"] = null; })), /unknown field/);
  const target = { library: "base-ui", component: "dialog", part: "popup", state: "open", field: "border-color" };
  assert.equal(resolve(engine(), target), undefined);
  assert.equal(resolve(engine(edit(empty, literal("#123456"), target)), target).cssValue, "#123456");
});

test("literal defaults, foundation mode, shared override and mode override resolve in order", () => {
  assert.deepEqual(resolve(engine()), { field: "background-color", cssValue: "#e8673c", source: "default" });
  assert.equal(resolve(engine(), target(), "dark").cssValue, "#f47247");
  assert.deepEqual(resolve(engine(), target({ state: "base", field: "width" })), { field: "width", cssValue: "44px", source: "default" });
  const source = editFoundation(createFoundation(), { kind: "set-color-override", token: "success", mode: "dark", value: "#005500" });
  const shared = edit(createStyleOverrides(), token("color.success"));
  const resolved = engine(shared, resolveFoundation(source));
  assert.equal(resolve(resolved, target(), "dark").cssValue, "#005500");
  assert.notEqual(resolve(resolved, target()).cssValue, "#005500");
  assert.equal(resolve(resolved).source, "shared-override");
  const isolated = edit(shared, literal("#abcdef"), { mode: "light" });
  assert.deepEqual(resolve(engine(isolated)), { field: "background-color", cssValue: "#abcdef", source: "mode-override" });
  assert.notEqual(resolve(engine(isolated), target(), "dark").cssValue, "#abcdef");
});

test("override reset is immutable and isolated by library, component, part, state and mode", () => {
  let authored = edit(createStyleOverrides(), literal("#334455"));
  for (const patch of [{ library: "radix-primitives" }, { part: "thumb" }, { state: "base" }, { component: "dialog", part: "trigger", state: "open" }]) {
    authored = edit(authored, literal("#223344"), patch);
  }
  const next = edit(authored, literal("#abcdef"), { mode: "dark" });
  assert.equal(resolve(engine(next), target(), "dark").cssValue, "#abcdef");
  const reset = resetStyleOverride(metadata, next, target({ mode: "dark" }));
  assert.deepEqual(reset, authored);
  assert.equal(resolve(engine(reset), target(), "dark").cssValue, "#334455");
  const withoutShared = resetStyleOverride(metadata, reset, target());
  assert.equal(withoutShared.overrides.length, 4);
  assert.equal(resolve(engine(withoutShared), target(), "dark").cssValue, "#f47247");
  assert.equal(resolve(engine(withoutShared), target({ library: "radix-primitives" })).cssValue, "#223344");
  assert.equal(resolve(engine(withoutShared), target({ part: "thumb" })).cssValue, "#223344");
  assert.equal(resolve(engine(withoutShared), target({ state: "base" })).cssValue, "#223344");
  assert.equal(resolve(engine(withoutShared), target({ component: "dialog", part: "trigger", state: "open" })).cssValue, "#223344");
  assert.deepEqual(resetStyleOverride(metadata, withoutShared, target()), withoutShared);
});

test("override JSON has canonical order and rejects duplicates, unsupported versions and draft keys", () => {
  const a = edit(edit(createStyleOverrides(), literal("#ABCDEF"), { mode: "dark" }), literal("#123456"), { part: "thumb" });
  const b = edit(edit(createStyleOverrides(), literal("#123456"), { part: "thumb" }), literal("#abcdef"), { mode: "dark" });
  assert.equal(JSON.stringify(a), JSON.stringify(b));
  assert.deepEqual(a, validateStyleOverrides(metadata, JSON.parse(JSON.stringify(a))));
  rejects(() => validateStyleOverrides(metadata, { ...a, active: true }), /unknown field/);
  rejects(() => validateStyleOverrides(metadata, { ...a, version: 2 }), /unsupported style override version/);
  rejects(() => validateStyleOverrides(metadata, { ...a, overrides: [entry(literal("#123456")), entry(literal("#000000"))] }), /duplicate base-ui/);
});

test("overlapping states preserve equal specificity, metadata order and sparse declarations", () => {
  const raw = patch(doc => {
    const root = baseSwitch(doc).parts[0];
    root.states.push({ id: "checked-hover", when: [{ kind: "pseudo", name: "hover" }, { kind: "attribute", name: "data-checked" }], fields: { "background-color": literal("#aabbcc") } });
  });
  const styleEngine = engine(edit(createStyleOverrides(), literal("#000000"), { mode: "light", state: "base" }), foundation, validateNativeMetadata(raw));
  const css = emitScopedCss(styleEngine, selection);
  const selectors = [...css.matchAll(/^(\.[^\n]+) \{\n([^}]+)\}$/gm)];
  const lightRoot = selectors.filter(([, selector]) => selector.startsWith('.bui-base-ui_switch_root:where([data-bui-scope="preview-1"][data-bui-mode="light"]'));
  assert.deepEqual(lightRoot.map(([, selector]) => selector.split('[data-bui-mode="light"]')[1]), [")", "[data-checked])", ":focus-visible)", "[data-disabled])", "[data-checked]:hover)"]);
  assert.deepEqual(lightRoot.flatMap(([, , body]) => [...body.matchAll(/^  background-color: (#[a-f0-9]{6});$/gm)].map(match => match[1])), ["#000000", "#e8673c", "#aabbcc"]);
  assert.ok(lightRoot.every(([, selector]) => /^\.[a-z0-9_-]+:where\([^)]*\)$/.test(selector)));
  assert.doesNotMatch(css, /!important|:is\(/);
});

test("CSS is deterministic with direct scope/mode guards, including portaled descendants", () => {
  const styleEngine = engine();
  const dialog = { library: "radix-primitives", component: "dialog", scope: "sheet-a" };
  const attrs = nativePartAttributes(styleEngine, dialog, "content", "dark");
  assert.deepEqual(attrs, { className: "bui-radix-primitives_dialog_content", "data-bui-scope": "sheet-a", "data-bui-mode": "dark" });
  const css = emitScopedCss(styleEngine, dialog);
  assert.equal(css, emitScopedCss(engine(), dialog));
  assert.match(css, /\.bui-radix-primitives_dialog_content:where\(\[data-bui-scope="sheet-a"\]\[data-bui-mode="dark"\]\) \{\n  background-color: #0e0706;/);
  const selectors = css.split("\n").filter(line => line.endsWith(" {")).map(line => line.slice(0, -2));
  assert.ok(selectors.length > 0 && selectors.every(selector => selector.includes('[data-bui-scope="sheet-a"]') && !selector.includes(" ")));
  const alternate = { ...dialog, scope: "sheet-b" };
  assert.doesNotMatch(emitScopedCss(styleEngine, alternate), /sheet-a/);
  assert.equal(nativePartAttributes(styleEngine, alternate, "content", "light")["data-bui-mode"], "light");
  assert.doesNotMatch(css, /dialog_(?:portal|root):/);
  rejects(() => nativePartAttributes(styleEngine, dialog, "portal", "dark"), /not an editable class target/);
  rejects(() => styleEngine.resolveComponent(dialog.library, dialog.component, "system"), /mode/);
});

test("selector input rejects quotes, separators, arbitrary pseudos and reserved attributes", () => {
  const styleEngine = engine();
  for (const scope of ["a b", 'a"', "a/b", "a_b", "a\\b", "a\n", "1-leading", "</style>", "a".repeat(49)]) {
    rejects(() => emitScopedCss(styleEngine, { ...selection, scope }), /scope.id/);
  }
  for (const testCondition of [
    { kind: "raw", name: ".target ~ *" }, { kind: "pseudo", name: "not(*)" }, { kind: "pseudo", name: "before" },
    { kind: "pseudo", name: "checked", equals: "bad" }, { kind: "attribute", name: "data-bui-scope" },
    { kind: "attribute", name: "data-pin]" }, { kind: "attribute", name: "data-x", equals: 'a"] , *' },
    { kind: "attribute", name: "data-x", equals: "foo\\" }, { kind: "attribute", name: "style" },
  ]) rejects(() => validateNativeMetadata(patch(doc => { baseSwitch(doc).parts[0].states[0].when = [testCondition]; })), /when/);
  rejects(() => emitScopedCss(engine(createStyleOverrides(), { get: () => ({ kind: "color", value: "#000;display:none" }) }), selection), /resolved.color.border/);
});

test("new library and component identities use the same resolver without engine changes", () => {
  const raw = patch(doc => doc.libraries.push({
    id: "synthetic", package: "synthetic-ui", version: "1.2.3", components: [{
      id: "status--chip", name: "Status Chip", category: "feedback", import: { from: "synthetic-ui", name: "StatusChip" },
      parts: [{ id: "node", export: null, parent: null, render: "element", attach: "className", fields: { "font-family": literal("serif"), color: token("color.info") }, states: [{ id: "busy", when: [{ kind: "attribute", name: "aria-busy", equals: "true" }], fields: { opacity: literal(0.5) } }] }],
      props: [], cssVariables: [], portal: null, binding: "synthetic-chip", structural: [], example: "Show a status chip.", unsupported: [],
      evidence: { docs: "https://example.invalid/status-chip", types: ["synthetic-ui/dist/index.d.ts"] },
    }],
  }));
  const extended = engine(createStyleOverrides(), foundation, validateNativeMetadata(raw));
  const sample = { library: "synthetic", component: "status--chip", scope: "example" };
  assert.equal(nativePartAttributes(extended, sample, "node", "light").className, "bui-synthetic_status--chip_node");
  assert.match(emitScopedCss(extended, sample), /\[aria-busy="true"\]\) \{\n  opacity: 0\.5;/);
  assert.match(emitScopedCss(extended, sample), /  font-family: serif;/);
});
