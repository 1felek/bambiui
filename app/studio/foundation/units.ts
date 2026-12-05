export type NumericBounds = Readonly<{ min: number; max: number }>;
export type NumericField = NumericBounds & Readonly<{ unit: "px" | "" }>;

const field = (min: number, max: number, unit: NumericField["unit"] = "px"): NumericField =>
  Object.freeze({ min, max, unit });

export const spacingField = field(0, 64);
export const radiusField = field(0, 48);
export const baseFontSizeField = field(10, 32);
export const typographyNumericFields = Object.freeze({
  fontSize: baseFontSizeField,
  fontWeight: field(100, 900, ""),
  lineHeight: field(0.8, 3, ""),
  letterSpacing: field(-5, 10),
});

export function isBoundedNumber(value: unknown, { min, max }: NumericBounds): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= min && value <= max;
}
