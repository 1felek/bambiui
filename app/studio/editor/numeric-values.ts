import { isBoundedNumber, radiusField, spacingField, typographyNumericFields, type NumericBounds, type NumericField } from "../foundation/units.ts";

export { baseFontSizeField, isBoundedNumber, type NumericBounds } from "../foundation/units.ts";

const pixels = (min: number, max: number) => ({ min, max, unit: "px" } as const);

// Bounds from the shared legacy fields, not a persisted foundation schema.
export const spacingShapeFields = {
  radiusSm: radiusField,
  radius: radiusField,
  radiusLg: radiusField,
  borderWidth: pixels(0, 6),
  paddingX: spacingField,
  paddingY: spacingField,
  gap: spacingField,
  margin: pixels(0, 48),
  spacingSm: spacingField,
  spacingMd: spacingField,
  spacingLg: spacingField,
  controlHeightSm: pixels(16, 80),
  controlHeightMd: pixels(16, 80),
  controlHeightLg: pixels(16, 80),
} as const;

// Base font size and a typography style's font size have different legacy limits.
export const typographyFields = { ...typographyNumericFields, fontSize: pixels(8, 96) } as const;

/** Convert a valid numeric field value to CSS without changing its precision. */
export function numericCssValue(value: unknown, field: NumericField): string | null {
  return isBoundedNumber(value, field) ? `${value}${field.unit}` : null;
}

const decimal = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/;

/** Spacing-style draft grammar: a finite decimal, not an empty value, exponent or CSS length. */
export function parseNumericDraft(text: string, bounds: NumericBounds): number | null {
  const trimmed = text.trim();
  if (!decimal.test(trimmed)) return null;
  const value = Number(trimmed);
  return isBoundedNumber(value, bounds) ? value : null;
}

/** Keep valid authored fractions instead of replacing them with rounded layout measurements. */
export function initialPixelDraft(authored: string, measured: number, bounds: NumericBounds): number {
  const text = authored.trim();
  if (!text.endsWith("px")) return measured;
  const number = text.slice(0, -2);
  return decimal.test(number) ? parseNumericDraft(number, bounds) ?? measured : measured;
}
