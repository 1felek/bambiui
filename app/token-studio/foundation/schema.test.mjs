import assert from "node:assert/strict";
import test from "node:test";
import { createFoundation, FoundationValidationError, UnsupportedFoundationVersionError, validateFoundation } from "./schema.ts";

const defaults = {
  format: "bambiui.foundation", version: 1,
  color: { source: "#e8673c", overrides: { light: {}, dark: {} } },
  spacing: { sm: 4, md: 8, lg: 16 },
  shape: { sm: 4, md: 12, lg: 24 },
  typography: { fontFamily: "system", fontSize: 16, fontWeight: 400, lineHeight: 1.5, letterSpacing: 0 },
};
const setValue = (foundation, domain, token, value) => validateFoundation({ ...foundation, [domain]: { ...foundation[domain], [token]: value } });
const setSource = value => validateFoundation({ ...defaults, color: { ...defaults.color, source: value } });
const override = (foundation, mode, token, value) => validateFoundation({ ...foundation, color: { ...foundation.color, overrides: { ...foundation.color.overrides, [mode]: { [token]: value } } } });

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
  invalidAt(() => validateFoundation(JSON.parse(JSON.stringify(defaults).replace('"sm":4', '"__proto__":{},"sm":4'))), "foundation.spacing.__proto__");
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
    invalidAt(() => setSource(value), "foundation.color.source");
    invalidAt(() => override(defaults, "dark", "background", value), "foundation.color.overrides.dark.background");
  }
  const source = setSource("#A1b2C3");
  assert.equal(source.color.source, "#a1b2c3");
  assert.deepEqual(override(source, "dark", "primary", "#AABBCC").color.overrides, { light: {}, dark: { primary: "#aabbcc" } });
  invalidAt(() => validateFoundation({ ...defaults, color: { ...defaults.color, overrides: { light: { hover: "#123456" }, dark: {} } } }), "foundation.color.overrides.light.hover");
  invalidAt(() => override(defaults, "light", "primary", undefined), "foundation.color.overrides.light.primary");
});
