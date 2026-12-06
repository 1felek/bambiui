import { colorScaleRoles, colorTokenKeys, generatePalette, type ColorScaleRole, type ColorTokenKey, type GeneratedPalette, type PaletteMode } from "./color-engine.ts";
import { colorModes, createFoundation, fontFamilyCss, FoundationValidationError, validateFoundation, type FoundationDocument } from "./schema.ts";

// This names the 12 positions in GeneratedPalette, not the legacy 11-stop role helper.
export const foundationScaleStops = Object.freeze([50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950, 1000] as const);
type ScaleStop = (typeof foundationScaleStops)[number];
type ColorReference = `color.${ColorTokenKey}`;
type ScaleReference = `colorScale.${ColorScaleRole}.${ScaleStop}`;

export type ColorToken = Readonly<{ kind: "color"; value: string }>;
export type LengthToken = Readonly<{ kind: "length"; value: number; unit: "px" }>;
export type NumberToken = Readonly<{ kind: "number"; value: number }>;
export type FontFamilyToken = Readonly<{ kind: "fontFamily"; value: string }>;
export type ResolvedToken = ColorToken | LengthToken | NumberToken | FontFamilyToken;

const px = (value: number): LengthToken => ({ kind: "length", value, unit: "px" });
const number = (value: number): NumberToken => ({ kind: "number", value });

function sharedTokens({ spacing, shape, typography }: FoundationDocument) {
  return {
    "spacing.sm": px(spacing.sm), "spacing.md": px(spacing.md), "spacing.lg": px(spacing.lg),
    "shape.sm": px(shape.sm), "shape.md": px(shape.md), "shape.lg": px(shape.lg),
    "typography.fontFamily": { kind: "fontFamily", value: fontFamilyCss[typography.fontFamily] } satisfies FontFamilyToken,
    "typography.fontSize": px(typography.fontSize),
    "typography.fontWeight": number(typography.fontWeight),
    "typography.lineHeight": number(typography.lineHeight),
    "typography.letterSpacing": px(typography.letterSpacing),
  };
}

type TokenMap = ReturnType<typeof sharedTokens> & Record<ColorReference | ScaleReference, ColorToken>;
export type FoundationMode = PaletteMode;
export type TokenReference = keyof TokenMap;
export type TokenValue<R extends TokenReference> = Readonly<TokenMap[R]>;
export type FoundationResolver = Readonly<{
  get<R extends TokenReference>(ref: R, mode: FoundationMode): TokenValue<R>;
}>;

const sharedReferences = new Set(Object.keys(sharedTokens(createFoundation())));
const semanticReferences = new Map(colorTokenKeys.map((key) => [`color.${key}`, key] as const));
const scaleReferences = new Map(colorScaleRoles.flatMap((role) =>
  foundationScaleStops.map((stop, index) => [`colorScale.${role}.${stop}`, { role, index }] as const),
));

export const foundationTokenReferences: readonly TokenReference[] = Object.freeze([
  ...semanticReferences.keys(), ...scaleReferences.keys(), ...Object.keys(sharedTokens(createFoundation())) as (keyof ReturnType<typeof sharedTokens>)[],
]);

export function isTokenReference(ref: unknown): ref is TokenReference {
  return typeof ref === "string" && (sharedReferences.has(ref) || semanticReferences.has(ref as ColorReference) || scaleReferences.has(ref as ScaleReference));
}

/** Resolve an authored snapshot once; lookups never read the caller's mutable object. */
export function resolveFoundation(foundation: FoundationDocument): FoundationResolver {
  const snapshot = validateFoundation(foundation);
  let palette: GeneratedPalette | undefined;
  const getPalette = () => palette ??= generatePalette(snapshot.color.source);
  const shared = sharedTokens(snapshot);
  return {
    get<R extends TokenReference>(ref: R, mode: FoundationMode): TokenValue<R> {
      if (!colorModes.includes(mode)) throw new FoundationValidationError("mode", "expected light or dark");
      if (typeof ref !== "string") throw new FoundationValidationError("reference", "expected a token reference string");
      const semantic = semanticReferences.get(ref as ColorReference);
      const scale = scaleReferences.get(ref as ScaleReference);
      let value: ResolvedToken;
      if (semantic) {
        const overrides = snapshot.color.overrides[mode];
        const override = Object.hasOwn(overrides, semantic) ? overrides[semantic] : undefined;
        value = { kind: "color", value: override ?? getPalette()[mode].tokens[semantic] };
      } else if (scale) value = { kind: "color", value: getPalette().scales[scale.role][scale.index] };
      else if (Object.hasOwn(shared, ref)) value = shared[ref as keyof typeof shared];
      else throw new FoundationValidationError("reference", `unknown foundation token ${ref}`);
      return { ...value } as TokenValue<R>;
    },
  };
}

/** Format a resolved token, not arbitrary input, as a single CSS value. */
export function tokenToCss(token: ResolvedToken): string {
  return token.kind === "length" ? `${token.value}${token.unit}` : String(token.value);
}
