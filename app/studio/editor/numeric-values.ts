export type NumericBounds = { min: number; max: number };
type NumericField = NumericBounds & { unit: "px" | "" };

const pixels = (min: number, max: number) => ({ min, max, unit: "px" } as const);

// Bounds from the shared legacy fields, not a persisted foundation schema.
export const spacingShapeFields = {
  radiusSm: pixels(0, 48),
  radius: pixels(0, 48),
  radiusLg: pixels(0, 48),
  borderWidth: pixels(0, 6),
  paddingX: pixels(0, 64),
  paddingY: pixels(0, 64),
  gap: pixels(0, 64),
  margin: pixels(0, 48),
  spacingSm: pixels(0, 64),
  spacingMd: pixels(0, 64),
  spacingLg: pixels(0, 64),
  controlHeightSm: pixels(16, 80),
  controlHeightMd: pixels(16, 80),
  controlHeightLg: pixels(16, 80),
} as const;

// Base font size and a typography style's font size have different legacy limits.
export const baseFontSizeField = pixels(10, 32);
export const typographyFields = {
  fontSize: pixels(8, 96),
  lineHeight: { min: 0.8, max: 3, unit: "" },
  fontWeight: { min: 100, max: 900, unit: "" },
  letterSpacing: pixels(-5, 10),
} as const satisfies Record<string, NumericField>;

export function isBoundedNumber(value: unknown, { min, max }: NumericBounds): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= min && value <= max;
}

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
