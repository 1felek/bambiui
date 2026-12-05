import assert from "node:assert/strict";
import test from "node:test";
import { commitSnapshot, createSnapshotHistory, redoSnapshot, undoSnapshot } from "../editor/snapshot-history.ts";
import { contrastRatio } from "./color-math.ts";
import { editFoundation } from "./operations.ts";
import { isTokenReference, resolveFoundation, tokenToCss } from "./resolve.ts";
import { createFoundation, FoundationValidationError, UnsupportedFoundationVersionError, validateFoundation } from "./schema.ts";
import { parseFoundation, serializeFoundation } from "./serialization.ts";

const defaults = {
  format: "bambiui.foundation", version: 1,
  color: { source: "#e8673c", overrides: { light: {}, dark: {} } },
  spacing: { sm: 4, md: 8, lg: 16 },
  shape: { sm: 4, md: 12, lg: 24 },
  typography: { fontFamily: "system", fontSize: 16, fontWeight: 400, lineHeight: 1.5, letterSpacing: 0 },
};
const setValue = (foundation, domain, token, value) => editFoundation(foundation, { kind: "set-value", domain, token, value });
const override = (foundation, mode, token, value) => editFoundation(foundation, { kind: "set-color-override", mode, token, value });
const modeColors = (foundation, mode) => {
  const resolver = resolveFoundation(foundation);
  return ["background", "foreground", "primary", "onPrimary"].map(key => resolver.get(`color.${key}`, mode).value);
};

function invalidAt(fn, path) {
  assert.throws(fn, error => error instanceof FoundationValidationError && error.message.startsWith(`${path}:`));
}

function deepFreeze(value) {
  if (value && typeof value === "object") {
    for (const child of Object.values(value)) deepFreeze(child);
    Object.freeze(value);
  }
  return value;
}

test("defaults are valid, JSON-shaped and independently allocated", () => {
  const first = createFoundation();
  const second = createFoundation();
  assert.deepEqual(first, defaults);
  assert.deepEqual(validateFoundation(deepFreeze(second)), defaults);
  first.color.overrides.light.primary = "#010203";
  first.spacing.md = 62;
  assert.deepEqual(second, defaults);
  assert.deepEqual(createFoundation(), defaults);
});

test("requires the v1 format and reports unsupported integer versions separately", () => {
  for (const value of [null, [], 1, "foundation", new Map()]) invalidAt(() => validateFoundation(value), "foundation");
  for (const format of [undefined, "bambiui.system", "bambiui.local-recovery", "bambiui.color-recipe"]) {
    invalidAt(() => validateFoundation({ ...defaults, format }), "foundation.format");
  }
  for (const version of [undefined, "1", 1.5, NaN, Infinity]) invalidAt(() => validateFoundation({ ...defaults, version }), "foundation.version");
  for (const version of [-1, 0, 2]) {
    assert.throws(() => validateFoundation({ format: defaults.format, version, future: 1 }), UnsupportedFoundationVersionError);
  }
});

test("rejects extra fields, missing fields and malformed domain or mode objects", () => {
  for (const [value, path] of [
    [{ ...defaults, draft: true }, "foundation.draft"],
    [{ ...defaults, shape: undefined }, "foundation.shape"],
    [{ ...defaults, color: { source: "#112233" } }, "foundation.color.overrides"],
    [{ ...defaults, color: { ...defaults.color, scales: [] } }, "foundation.color.scales"],
    [{ ...defaults, spacing: { sm: 4, md: 8 } }, "foundation.spacing.lg"],
    [{ ...defaults, shape: { ...defaults.shape, borderWidth: 1 } }, "foundation.shape.borderWidth"],
    [{ ...defaults, typography: { ...defaults.typography, style: "normal" } }, "foundation.typography.style"],
    [{ ...defaults, color: { ...defaults.color, overrides: { light: {} } } }, "foundation.color.overrides.dark"],
    [{ ...defaults, color: { ...defaults.color, overrides: { light: [], dark: {} } } }, "foundation.color.overrides.light"],
    [{ ...defaults, color: { ...defaults.color, overrides: { light: {}, dark: {}, auto: {} } } }, "foundation.color.overrides.auto"],
  ]) invalidAt(() => validateFoundation(value), path);
});

test("rejects non-JSON properties without invoking getters or inherited fields", () => {
  const bad = Object.defineProperty({ ...defaults.spacing }, "md", {
    enumerable: true, get() { assert.fail("getter must not run"); },
  });
  invalidAt(() => validateFoundation({ ...defaults, spacing: bad }), "foundation.spacing.md");
  invalidAt(() => validateFoundation({ ...defaults, spacing: Object.create(defaults.spacing) }), "foundation.spacing");
  invalidAt(() => validateFoundation({ ...defaults, shape: Object.defineProperty({ ...defaults.shape }, "lg", { enumerable: false }) }), "foundation.shape.lg");
  invalidAt(() => validateFoundation({ ...defaults, [Symbol()]: 1 }), "foundation");
  invalidAt(() => parseFoundation(serializeFoundation(defaults).replace('"sm":4', '"__proto__":{},"sm":4')), "foundation.spacing.__proto__");
});

test("accepts inclusive numeric bounds and preserves fractional literals", () => {
  const foundation = validateFoundation({
    ...defaults,
    spacing: { sm: 64, md: -0, lg: 10.125 },
    shape: { sm: 0, md: 23.75, lg: 48 },
    typography: { fontFamily: "mono", fontSize: 10, fontWeight: 900, lineHeight: 0.8, letterSpacing: -5 },
  });
  assert.deepEqual(foundation.spacing, { sm: 64, md: 0, lg: 10.125 });
  assert.deepEqual(foundation.shape, { sm: 0, md: 23.75, lg: 48 });
  assert.deepEqual(foundation.typography, { fontFamily: "mono", fontSize: 10, fontWeight: 900, lineHeight: 0.8, letterSpacing: -5 });
  const opposite = { ...foundation, typography: { fontFamily: "serif", fontSize: 32, fontWeight: 100, lineHeight: 3, letterSpacing: 10 } };
  assert.deepEqual(validateFoundation(opposite), opposite);
});

test("rejects units, non-finite numbers and out-of-range or fractional weights", () => {
  for (const [domain, key, values] of [
    ["spacing", "sm", [-0.01, 64.01, Infinity, NaN, "4px", "4", null, false]],
    ["shape", "md", [-1, 48.01, "10%", { value: 10, unit: "px" }]],
    ["typography", "fontSize", [9.99, 32.01, "1rem"]],
    ["typography", "lineHeight", [0.79, 3.01, "1.5", "150%"]],
    ["typography", "fontWeight", [99, 901, 350.5, "bold"]],
    ["typography", "letterSpacing", [-5.01, 10.01, "normal"]],
    ["typography", "fontFamily", ["system-ui", "Arial; color:red", " url(foo)", "toString", []]],
  ]) for (const value of values) {
    invalidAt(() => setValue(defaults, domain, key, value), `foundation.${domain}.${key}`);
  }
});

test("validates color sources and overrides, canonicalizing only valid hex", () => {
  for (const value of [null, 123, "#fff", "#00112233", "red", "oklch(50% .2 120)", "#123456\n", " #123456", "#fffffg", "color.primary"]) {
    invalidAt(() => editFoundation(defaults, { kind: "set-color-source", value }), "foundation.color.source");
    invalidAt(() => override(defaults, "dark", "background", value), "foundation.color.overrides.dark.background");
  }
  const source = editFoundation(defaults, { kind: "set-color-source", value: "#A1b2C3" });
  assert.equal(source.color.source, "#a1b2c3");
  assert.deepEqual(override(source, "dark", "primary", "#AABBCC").color.overrides, { light: {}, dark: { primary: "#aabbcc" } });
  invalidAt(() => validateFoundation({ ...defaults, color: { ...defaults.color, overrides: { light: { hover: "#123456" }, dark: {} } } }), "foundation.color.overrides.light.hover");
  invalidAt(() => override(defaults, "light", "primary", undefined), "foundation.color.overrides.light.primary");
});

test("generated semantic colors preserve the existing palette in both modes", () => {
  assert.deepEqual(modeColors(defaults, "light"), ["#fff8f6", "#201916", "#e8673c", "#291b15"]);
  assert.deepEqual(modeColors(defaults, "dark"), ["#0e0706", "#ede2de", "#f47247", "#000000"]);
  const saturated = editFoundation(defaults, { kind: "set-color-source", value: "#0000FF" });
  for (const mode of ["light", "dark"]) {
    assert.deepEqual(modeColors(saturated, mode), modeColors(parseFoundation(serializeFoundation(saturated)), mode));
    assert.notEqual(modeColors(saturated, mode)[2], modeColors(defaults, mode)[2]);
  }
});

test("scale references preserve ordered shared gamut-mapped positions", () => {
  const resolver = resolveFoundation(defaults);
  assert.equal(resolver.get("colorScale.primary.950", "light").value, "#441000");
  assert.equal(resolver.get("colorScale.primary.1000", "dark").value, "#1f0400");
  const green = resolveFoundation(editFoundation(defaults, { kind: "set-color-source", value: "#00ff00" }));
  for (const family of ["neutral", "primary", "secondary", "success", "warning", "danger", "info"]) {
    let previous = Infinity;
    for (const stop of [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950, 1000]) {
      const ref = `colorScale.${family}.${stop}`;
      const light = green.get(ref, "light");
      assert.deepEqual(light, green.get(ref, "dark"));
      assert.match(light.value, /^#[0-9a-f]{6}$/);
      const onBlack = contrastRatio(light.value, "#000000");
      assert.ok(onBlack < previous);
      previous = onBlack;
    }
  }
});

test("contrast covers explicit resolved pairs without correcting overrides", () => {
  for (const mode of ["light", "dark"]) {
    const [background, foreground, primary, onPrimary] = modeColors(defaults, mode);
    assert.ok(contrastRatio(foreground, background) >= 4.5);
    assert.ok(contrastRatio(onPrimary, primary) >= 4.5);
  }
  const manual = override(override(defaults, "dark", "primary", "#777777"), "dark", "onPrimary", "#888888");
  const [, , primary, onPrimary] = modeColors(manual, "dark");
  assert.deepEqual([primary, onPrimary], ["#777777", "#888888"]);
  assert.ok(contrastRatio(onPrimary, primary) < 1.3);
});

test("sparse overrides do not change the other mode, ink, or scales", () => {
  const manual = override(deepFreeze(createFoundation()), "dark", "primary", "#010203");
  assert.deepEqual(modeColors(manual, "light"), modeColors(defaults, "light"));
  assert.deepEqual(modeColors(manual, "dark"), ["#0e0706", "#ede2de", "#010203", "#000000"]);
  assert.equal(resolveFoundation(manual).get("colorScale.primary.950", "dark").value, "#441000");
  const withBoth = override(manual, "light", "primary", "#abcdef");
  assert.deepEqual(withBoth.color.overrides, { light: { primary: "#abcdef" }, dark: { primary: "#010203" } });
});

test("override removal and token reset reveal the current seed and preserve unrelated overrides", () => {
  const sameAsGenerated = override(defaults, "light", "primary", "#E8673C");
  const manual = override(sameAsGenerated, "dark", "foreground", "#FFFFFF");
  const seeded = editFoundation(manual, { kind: "set-color-source", value: "#0044cc" });
  assert.equal(resolveFoundation(seeded).get("color.primary", "light").value, "#e8673c");
  const removed = editFoundation(seeded, { kind: "remove-color-override", mode: "light", token: "primary" });
  const reset = editFoundation(seeded, { kind: "reset-token", domain: "color", mode: "light", token: "primary" });
  assert.deepEqual(removed, reset);
  assert.deepEqual(reset.color.overrides, { light: {}, dark: { foreground: "#ffffff" } });
  const newSeed = { ...defaults, color: { ...defaults.color, source: "#0044cc" } };
  assert.deepEqual(modeColors(reset, "light"), modeColors(newSeed, "light"));
  assert.notEqual(modeColors(reset, "light")[2], "#e8673c");
  assert.deepEqual(editFoundation(reset, { kind: "remove-color-override", mode: "light", token: "primary" }), reset);
  const resetSource = editFoundation(seeded, { kind: "reset-token", domain: "color", token: "source" });
  assert.equal(resetSource.color.source, "#e8673c");
  assert.deepEqual(resetSource.color.overrides, seeded.color.overrides);
});

test("resolves shared tokens with explicit units and formats single CSS values", () => {
  const changed = setValue(setValue(defaults, "typography", "fontFamily", "mono"), "typography", "letterSpacing", -0.625);
  const resolver = resolveFoundation(changed);
  const examples = [
    ["spacing.sm", { kind: "length", value: 4, unit: "px" }, "4px"],
    ["spacing.lg", { kind: "length", value: 16, unit: "px" }, "16px"],
    ["shape.md", { kind: "length", value: 12, unit: "px" }, "12px"],
    ["typography.fontSize", { kind: "length", value: 16, unit: "px" }, "16px"],
    ["typography.fontWeight", { kind: "number", value: 400 }, "400"],
    ["typography.lineHeight", { kind: "number", value: 1.5 }, "1.5"],
    ["typography.letterSpacing", { kind: "length", value: -0.625, unit: "px" }, "-0.625px"],
    ["typography.fontFamily", { kind: "fontFamily", value: "ui-monospace, monospace" }, "ui-monospace, monospace"],
  ];
  for (const [ref, expected, css] of examples) {
    assert.equal(isTokenReference(ref), true);
    for (const mode of ["light", "dark"]) {
      assert.deepEqual(resolver.get(ref, mode), expected);
      assert.equal(tokenToCss(resolver.get(ref, mode)), css);
    }
  }
});

test("rejects unknown references and modes, even on shared tokens", () => {
  const resolver = resolveFoundation(defaults);
  for (const ref of [null, {}, ["color.primary"], "", "color.source", "color.primary.dark", "colorScale.primary.050", "colorScale.primary.10", "colorScale.unknown.50", "spacing.MD", "typography.__proto__", "toString"]) {
    assert.equal(isTokenReference(ref), false);
    invalidAt(() => resolver.get(ref, "light"), "reference");
  }
  for (const mode of [null, undefined, "Dark", "auto", ["dark"]]) invalidAt(() => resolver.get("spacing.md", mode), "mode");
});

test("resolution and validation detach snapshots from caller mutation", () => {
  const mutable = override(createFoundation(), "dark", "primary", "#000000");
  const resolver = resolveFoundation(mutable);
  const snapshot = validateFoundation(mutable);
  mutable.color.overrides.dark.primary = "#ffffff";
  mutable.color.source = "#123456";
  mutable.spacing.sm = 47;
  resolver.get("spacing.sm", "dark").value = 48;
  resolver.get("color.primary", "dark").value = "#abcdef";
  assert.equal(resolver.get("color.primary", "dark").value, "#000000");
  assert.equal(resolver.get("color.primary", "light").value, "#e8673c");
  assert.equal(resolver.get("spacing.sm", "dark").value, 4);
  assert.equal(snapshot.color.overrides.dark.primary, "#000000");
});

test("shared edits, token resets, domain resets and whole reset preserve old snapshots", () => {
  const original = deepFreeze(createFoundation());
  const a = deepFreeze(setValue(original, "spacing", "lg", 31.75));
  const b = deepFreeze(setValue(a, "shape", "sm", 0));
  const c = deepFreeze(setValue(b, "typography", "fontWeight", 575));
  const edited = deepFreeze(override(override(c, "light", "border", "#123456"), "dark", "primary", "#000000"));
  assert.equal(original.spacing.lg, 16);
  assert.equal(a.shape.sm, 4);
  assert.equal(b.typography.fontWeight, 400);
  assert.deepEqual(c.color.overrides, { light: {}, dark: {} });
  const token = editFoundation(edited, { kind: "reset-token", domain: "spacing", token: "lg" });
  assert.deepEqual(token, { ...edited, spacing: defaults.spacing });
  const otherSpacing = setValue(edited, "spacing", "sm", 10);
  assert.deepEqual(editFoundation(otherSpacing, { kind: "reset-token", domain: "spacing", token: "lg" }).spacing, { sm: 10, md: 8, lg: 16 });
  for (const domain of ["color", "spacing", "shape", "typography"]) {
    assert.deepEqual(editFoundation(edited, { kind: "reset-domain", domain }), { ...edited, [domain]: defaults[domain] });
  }
  assert.deepEqual(editFoundation(edited, { kind: "reset-document" }), defaults);
  assert.equal(edited.typography.fontWeight, 575);
});

test("untyped edits cannot write missing fields or bypass validation", () => {
  invalidAt(() => editFoundation(defaults, null), "change");
  invalidAt(() => editFoundation(defaults, { kind: "unknown" }), "change.kind");
  invalidAt(() => setValue(defaults, "color", "source", "#000000"), "change.domain");
  invalidAt(() => setValue(defaults, "shape", "__proto__", 4), "change.token");
  invalidAt(() => override(defaults, "auto", "primary", "#000000"), "change.mode");
  invalidAt(() => editFoundation(defaults, { kind: "remove-color-override", mode: "light", token: "toString" }), "change.token");
  invalidAt(() => editFoundation(defaults, { kind: "reset-domain", domain: "__proto__" }), "change.domain");
  assert.throws(() => editFoundation({ ...defaults, version: 2 }, { kind: "reset-document" }), UnsupportedFoundationVersionError);
});

test("the retained snapshot history undoes and redoes committed foundation edits", () => {
  const initial = createSnapshotHistory(defaults);
  const value = override(initial.present, "dark", "background", "#000000");
  const updated = commitSnapshot(initial, value);
  const undone = undoSnapshot(updated);
  assert.deepEqual(undone.present, defaults);
  assert.deepEqual(redoSnapshot(undone).present, value);
  assert.equal(commitSnapshot(undone, parseFoundation(serializeFoundation(defaults))), undone);
  assert.deepEqual(initial.past, []);
});

test("serialization is canonical for sparse overrides, hex case, and key order", () => {
  const authored = { ...defaults, color: { source: "#E8673C", overrides: { dark: {}, light: { onPrimary: "#ABCD01", background: "#123456" } } } };
  const permuted = {
    typography: { ...defaults.typography, letterSpacing: -0 }, shape: defaults.shape,
    spacing: { lg: 16, md: 8, sm: 4 },
    color: { overrides: { light: { background: "#123456", onPrimary: "#abcd01" }, dark: {} }, source: "#e8673c" }, version: 1, format: "bambiui.foundation",
  };
  const expected = '{"format":"bambiui.foundation","version":1,"color":{"source":"#e8673c","overrides":{"light":{"background":"#123456","onPrimary":"#abcd01"},"dark":{}}},"spacing":{"sm":4,"md":8,"lg":16},"shape":{"sm":4,"md":12,"lg":24},"typography":{"fontFamily":"system","fontSize":16,"fontWeight":400,"lineHeight":1.5,"letterSpacing":0}}';
  assert.equal(serializeFoundation(authored), expected);
  assert.equal(serializeFoundation(permuted), expected);
  assert.equal(serializeFoundation(parseFoundation(expected)), expected);
  assert.deepEqual(parseFoundation(expected).color.overrides, { light: { background: "#123456", onPrimary: "#abcd01" }, dark: {} });
  assert.equal(authored.color.source, "#E8673C");
});

test("parsing rejects duplicate keys, malformed JSON, over-limit input and incompatible documents", () => {
  const json = serializeFoundation(defaults);
  assert.deepEqual(parseFoundation(json.padEnd(8192, " ")), defaults);
  invalidAt(() => parseFoundation(json.padEnd(8193, " ")), "foundation JSON");
  invalidAt(() => parseFoundation({ toString: () => json }), "foundation JSON");
  assert.throws(() => parseFoundation('{"format":'), /invalid JSON syntax/);
  for (const bad of [
    json.replace('"version":1', '"version":2,"version":1'),
    json.replace('"sm":4', '"sm":-100,"s\\u006d":4'),
    json.replace('"light":{}', '"light":{"primary":"#123456","primary":"#123456"}'),
    json.replace('"version":1', '"outside":[{"a":1,"a":2}],"version":1'),
  ]) assert.throws(() => parseFoundation(bad), /duplicate field/);
  assert.throws(() => parseFoundation(json.replace('"fontFamily":"system"', '"fontFamily":"x{\\\"a\\\":3}"')), /foundation.typography.fontFamily/);
  invalidAt(() => parseFoundation(json.replace('"sm":4', '"sm":1e999')), "foundation.spacing.sm");
  invalidAt(() => serializeFoundation({ ...defaults, spacing: { ...defaults.spacing, md: Infinity } }), "foundation.spacing.md");
  assert.throws(() => parseFoundation('{"format":"bambiui.foundation","version":2}'), UnsupportedFoundationVersionError);
  for (const legacy of [{ version: 1, components: {} }, { format: "bambiui.local-recovery", version: 1, records: [] }]) {
    invalidAt(() => parseFoundation(JSON.stringify(legacy)), "foundation.format");
  }
});
