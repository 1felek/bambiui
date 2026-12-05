import { colorTokenKeys, type ColorTokenKey, type PaletteMode } from "./color-engine.ts";
import { normalizeHex } from "./color-math.ts";
import { isBoundedNumber, radiusField, spacingField, typographyNumericFields, type NumericField } from "./units.ts";

export const foundationFormat = "bambiui.foundation";
export const foundationVersion = 1;
export const colorModes = Object.freeze(["light", "dark"] as const satisfies readonly PaletteMode[]);
export const sizeKeys = Object.freeze(["sm", "md", "lg"] as const);
export const sharedDomains = Object.freeze(["spacing", "shape", "typography"] as const);
export const fontFamilyCss = Object.freeze({
  system: "system-ui, sans-serif",
  serif: "serif",
  mono: "ui-monospace, monospace",
});

export type FontFamily = keyof typeof fontFamilyCss;
export type SizeKey = (typeof sizeKeys)[number];
export type ColorOverrides = Readonly<Partial<Record<ColorTokenKey, string>>>;
export type FoundationDocument = Readonly<{
  format: typeof foundationFormat;
  version: typeof foundationVersion;
  color: Readonly<{ source: string; overrides: Readonly<Record<PaletteMode, ColorOverrides>> }>;
  spacing: Readonly<Record<SizeKey, number>>;
  shape: Readonly<Record<SizeKey, number>>;
  typography: Readonly<Record<keyof typeof typographyNumericFields, number> & { fontFamily: FontFamily }>;
}>;
export type SharedDomain = (typeof sharedDomains)[number];
export type FoundationDomain = "color" | SharedDomain;

export function createFoundation(): FoundationDocument {
  return {
    format: foundationFormat,
    version: foundationVersion,
    color: { source: "#e8673c", overrides: { light: {}, dark: {} } },
    spacing: { sm: 4, md: 8, lg: 16 },
    shape: { sm: 4, md: 12, lg: 24 },
    typography: { fontFamily: "system", fontSize: 16, fontWeight: 400, lineHeight: 1.5, letterSpacing: 0 },
  };
}

export class FoundationValidationError extends TypeError {
  constructor(path: string, reason: string) {
    super(`${path}: ${reason}`);
    this.name = "FoundationValidationError";
  }
}

export class UnsupportedFoundationVersionError extends FoundationValidationError {
  constructor(version: number) {
    super("foundation.version", `unsupported foundation version ${version}; expected ${foundationVersion}`);
    this.name = "UnsupportedFoundationVersionError";
  }
}

function record(value: unknown, path: string, keys?: readonly string[], sparse = false): Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new FoundationValidationError(path, "expected a plain object");
  }
  const prototype = Object.getPrototypeOf(value);
  if (prototype !== Object.prototype && prototype !== null) {
    throw new FoundationValidationError(path, "expected a plain object");
  }
  const data: Record<string, unknown> = Object.create(null);
  for (const key of Reflect.ownKeys(value)) {
    if (typeof key !== "string") throw new FoundationValidationError(path, "unexpected symbol field");
    if (keys && !keys.includes(key)) throw new FoundationValidationError(`${path}.${key}`, "unknown field");
    const entry = Object.getOwnPropertyDescriptor(value, key);
    if (!entry?.enumerable || !Object.hasOwn(entry, "value")) {
      throw new FoundationValidationError(`${path}.${key}`, "expected an enumerable data field");
    }
    data[key] = entry.value;
  }
  if (!sparse) for (const key of keys ?? []) {
    if (!Object.hasOwn(data, key)) throw new FoundationValidationError(`${path}.${key}`, "required field is missing");
  }
  return data;
}

function colorValue(value: unknown, path: string): string {
  if (typeof value === "string") {
    try { return normalizeHex(value); } catch { /* Add the field path below. */ }
  }
  throw new FoundationValidationError(path, "expected a six-digit hex color (#rrggbb)");
}

function numericValue(value: unknown, path: string, field: NumericField, integer = false): number {
  if (!isBoundedNumber(value, field) || (integer && !Number.isInteger(value))) {
    throw new FoundationValidationError(path, `expected a finite ${integer ? "integer" : "number"} from ${field.min} to ${field.max}${field.unit ? ` (${field.unit})` : ""}`);
  }
  return value === 0 ? 0 : value;
}

function readOverrides(value: unknown, path: string): ColorOverrides {
  const entries = record(value, path, colorTokenKeys, true);
  const overrides: Partial<Record<ColorTokenKey, string>> = {};
  for (const key of colorTokenKeys) {
    if (Object.hasOwn(entries, key)) overrides[key] = colorValue(entries[key], `${path}.${key}`);
  }
  return overrides;
}

function readSizes(value: unknown, path: string, field: NumericField): Readonly<Record<SizeKey, number>> {
  const fields = record(value, path, sizeKeys);
  return {
    sm: numericValue(fields.sm, `${path}.sm`, field),
    md: numericValue(fields.md, `${path}.md`, field),
    lg: numericValue(fields.lg, `${path}.lg`, field),
  };
}

const typographyKeys = ["fontFamily", ...Object.keys(typographyNumericFields)] as const;

/** Validate untrusted JSON-shaped data and return a detached, canonical snapshot. */
export function validateFoundation(input: unknown): FoundationDocument {
  const root = record(input, "foundation");
  if (root.format !== foundationFormat) {
    throw new FoundationValidationError("foundation.format", `expected ${foundationFormat}`);
  }
  if (typeof root.version !== "number" || !Number.isInteger(root.version)) {
    throw new FoundationValidationError("foundation.version", "expected an integer version");
  }
  if (root.version !== foundationVersion) throw new UnsupportedFoundationVersionError(root.version);
  for (const key of Object.keys(root)) {
    if (!["format", "version", "color", ...sharedDomains].includes(key)) {
      throw new FoundationValidationError(`foundation.${key}`, "unknown field");
    }
  }
  const color = record(root.color, "foundation.color", ["source", "overrides"]);
  const modes = record(color.overrides, "foundation.color.overrides", colorModes);
  const typography = record(root.typography, "foundation.typography", typographyKeys);
  const family = typography.fontFamily;
  if (typeof family !== "string" || !Object.hasOwn(fontFamilyCss, family)) {
    throw new FoundationValidationError("foundation.typography.fontFamily", "expected system, serif or mono");
  }
  return {
    format: foundationFormat,
    version: foundationVersion,
    color: {
      source: colorValue(color.source, "foundation.color.source"),
      overrides: {
        light: readOverrides(modes.light, "foundation.color.overrides.light"),
        dark: readOverrides(modes.dark, "foundation.color.overrides.dark"),
      },
    },
    spacing: readSizes(root.spacing, "foundation.spacing", spacingField),
    shape: readSizes(root.shape, "foundation.shape", radiusField),
    typography: {
      fontFamily: family as FontFamily,
      fontSize: numericValue(typography.fontSize, "foundation.typography.fontSize", typographyNumericFields.fontSize),
      fontWeight: numericValue(typography.fontWeight, "foundation.typography.fontWeight", typographyNumericFields.fontWeight, true),
      lineHeight: numericValue(typography.lineHeight, "foundation.typography.lineHeight", typographyNumericFields.lineHeight),
      letterSpacing: numericValue(typography.letterSpacing, "foundation.typography.letterSpacing", typographyNumericFields.letterSpacing),
    },
  };
}
