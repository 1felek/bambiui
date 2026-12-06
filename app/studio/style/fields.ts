import { normalizeHex } from "../foundation/color-math.ts";
import { foundationTokenReferences, isTokenReference, tokenToCss, type FoundationMode, type FoundationResolver, type TokenReference, type TokenValue } from "../foundation/resolve.ts";
import { fontFamilyCss, type FontFamily } from "../foundation/schema.ts";
import { isBoundedNumber, typographyNumericFields } from "../foundation/units.ts";
import { fail, freeze, oneOf, record } from "./validation.ts";

const borderStyles = Object.freeze(["none", "solid", "dashed", "dotted", "double"] as const);
const families = Object.freeze(Object.keys(fontFamilyCss) as FontFamily[]);
const { fontSize, fontWeight, lineHeight, letterSpacing } = typographyNumericFields;

const length = <T extends string>(category: T, min: number, max: number) =>
  ({ category, min, max, percent: false, kind: "length" } as const);
const scalable = <T extends string>(category: T, max: number) =>
  ({ ...length(category, 0, max), percent: true } as const);
const number = <T extends string>(category: T, min: number, max: number, integer = false) =>
  ({ category, min, max, integer, kind: "number" } as const);
const color = { category: "color", kind: "color" } as const;
const space = length("spacing", 0, 256);
const dimension = scalable("spacing", 2048);

/** Longhands (or non-overlapping axis shorthands) keep field ordering out of the cascade. */
export const styleFields = freeze({
  "background-color": color,
  color,
  "border-color": color,
  "border-width": length("no-token", 0, 16),
  "border-style": { category: "no-token", kind: "border-style", options: borderStyles },
  "border-radius": scalable("shape", 256),
  width: dimension,
  height: dimension,
  "min-width": dimension,
  "min-height": dimension,
  "max-width": dimension,
  "max-height": dimension,
  "padding-block": space,
  "padding-inline": space,
  "margin-block": space,
  "margin-inline": space,
  gap: space,
  "font-family": { category: "font-family", kind: "fontFamily", options: families },
  "font-size": length("font-size", fontSize.min, 96),
  "font-weight": number("font-weight", fontWeight.min, fontWeight.max, true),
  "line-height": number("line-height", lineHeight.min, lineHeight.max),
  "letter-spacing": length("letter-spacing", letterSpacing.min, letterSpacing.max),
  "outline-color": color,
  "outline-width": length("no-token", 1, 8),
  "outline-offset": length("no-token", 0, 16),
  opacity: number("no-token", 0, 1),
} as const);

export type StyleField = keyof typeof styleFields;
export const styleFieldNames = Object.freeze(Object.keys(styleFields).sort() as StyleField[]);
type CategoryReferences = {
  color: Extract<TokenReference, `color.${string}` | `colorScale.${string}`>;
  spacing: Extract<TokenReference, `spacing.${string}`>;
  shape: Extract<TokenReference, `shape.${string}`>;
  "font-family": "typography.fontFamily";
  "font-size": "typography.fontSize";
  "font-weight": "typography.fontWeight";
  "line-height": "typography.lineHeight";
  "letter-spacing": "typography.letterSpacing";
  "no-token": never;
};
type Literal = {

  number: { value: number };
  color: { value: string };
  fontFamily: { value: FontFamily };
  "border-style": { value: typeof borderStyles[number] };
};
type LiteralFor<F extends StyleField> = (typeof styleFields)[F] extends { kind: "length"; percent: infer Percent }
  ? { value: number; unit: "px" | (Percent extends true ? "%" : never) }
  : Literal[Extract<(typeof styleFields)[F]["kind"], keyof Literal>];
export type StyleValue<F extends StyleField = StyleField> = F extends StyleField ? Readonly<
  | ({ kind: "literal" } & LiteralFor<F>)
  | { kind: "token"; ref: CategoryReferences[(typeof styleFields)[F]["category"]] }
> : never;
export type FieldCapabilities = Readonly<{ [F in StyleField]?: StyleValue<F> | null }>;

const categoryFor = (ref: TokenReference) => {
  if (ref.startsWith("color.") || ref.startsWith("colorScale.")) return "color";
  if (ref.startsWith("spacing.")) return "spacing";
  if (ref.startsWith("shape.")) return "shape";
  switch (ref) {
    case "typography.fontFamily": return "font-family";
    case "typography.fontSize": return "font-size";
    case "typography.fontWeight": return "font-weight";
    case "typography.lineHeight": return "line-height";
    case "typography.letterSpacing": return "letter-spacing";
  }
};

const compatibleReferences = new Map(styleFieldNames.map(field => [field,
  Object.freeze(foundationTokenReferences.filter(ref => categoryFor(ref) === styleFields[field].category)),
]));

export function compatibleStyleTokens(field: StyleField): readonly TokenReference[] {
  return compatibleReferences.get(field)!;
}

export function readStyleValue<F extends StyleField>(field: F, input: unknown, path: string): StyleValue<F> {
  const spec: (typeof styleFields)[StyleField] = styleFields[field];
  const value = record(input, path, ["kind", "value", "unit", "ref"]);
  if (value.kind === "token") {
    if (Object.hasOwn(value, "unit") || Object.hasOwn(value, "value")) fail(path, "token values only take a reference");
    if (!isTokenReference(value.ref) || categoryFor(value.ref) !== spec.category) fail(`${path}.ref`, `incompatible reference for ${field}`);
    return { kind: "token", ref: value.ref } as StyleValue<F>;
  }
  if (value.kind !== "literal" || Object.hasOwn(value, "ref")) fail(path, "expected a literal or token value");
  if (spec.kind !== "length" && Object.hasOwn(value, "unit")) fail(`${path}.unit`, "unexpected unit");
  switch (spec.kind) {
    case "length": {
      const unit = oneOf(value.unit, spec.percent ? ["px", "%"] : ["px"], `${path}.unit`);
      const bounds = unit === "%" ? { min: 0, max: 100 } : spec;
      if (!isBoundedNumber(value.value, bounds)) fail(`${path}.value`, `expected ${bounds.min}–${bounds.max} ${unit}`);
      return { kind: "literal", value: value.value === 0 ? 0 : value.value, unit } as StyleValue<F>;
    }
    case "number": {
      if (!isBoundedNumber(value.value, spec) || (spec.integer && !Number.isInteger(value.value))) {
        fail(`${path}.value`, `expected ${spec.integer ? "an integer" : "a number"} from ${spec.min} to ${spec.max}`);
      }
      return { kind: "literal", value: value.value === 0 ? 0 : value.value } as StyleValue<F>;
    }
    case "color": {
      if (value.value === "transparent" && field !== "outline-color") return { kind: "literal", value: "transparent" } as StyleValue<F>;
      if (typeof value.value !== "string" || value.value.length !== 7) fail(`${path}.value`, "expected a six-digit hex color");
      let hex: string;
      try { hex = normalizeHex(value.value); } catch { fail(`${path}.value`, "expected a six-digit hex color"); }
      return { kind: "literal", value: hex } as StyleValue<F>;
    }
    case "fontFamily":
    case "border-style": return { kind: "literal", value: oneOf(value.value, spec.options, `${path}.value`) } as StyleValue<F>;
  }
}

/** Only called for validated authored values and an engine-produced foundation resolver. */
export function resolveStyleValue(field: StyleField, value: StyleValue, mode: FoundationMode, foundation: FoundationResolver): string {
  if (value.kind === "token") {
    const token: TokenValue<TokenReference> = foundation.get(value.ref, mode);
    const path = `resolved.${value.ref}`;
    switch (token.kind) {
      case "color": {
        if (styleFields[field].kind !== "color") fail(path, "expected a compatible foundation token");
        const { value: hex } = readStyleValue(field, { kind: "literal", value: token.value }, path) as { value: string };
        return tokenToCss({ kind: "color", value: hex });
      }
      case "length": {
        if (styleFields[field].kind !== "length" || token.unit !== "px") fail(path, "expected a compatible px token");
        const { value: amount } = readStyleValue(field, { kind: "literal", value: token.value, unit: "px" }, path) as { value: number };
        return tokenToCss({ kind: "length", value: amount, unit: "px" });
      }
      case "number": {
        if (styleFields[field].kind !== "number") fail(path, "expected a compatible number token");
        const { value: amount } = readStyleValue(field, { kind: "literal", value: token.value }, path) as { value: number };
        return tokenToCss({ kind: "number", value: amount });
      }
      case "fontFamily": {
        const family = token.value;
        if (field !== "font-family" || !Object.values(fontFamilyCss).some(css => css === family)) fail(path, "expected a compatible font family token");
        return tokenToCss({ kind: "fontFamily", value: family });
      }
      default: fail(path, "unknown foundation token kind");
    }
  }
  if (field === "font-family") return fontFamilyCss[value.value as FontFamily];
  return "unit" in value ? `${value.value}${value.unit}` : String(value.value);
}
