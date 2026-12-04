import assert from "node:assert/strict";
import test from "node:test";
import { baseFontSizeField, initialPixelDraft, isBoundedNumber, numericCssValue, parseNumericDraft, spacingShapeFields, typographyFields } from "./numeric-values.ts";

test("shared spacing and shape use inclusive finite bounds and CSS pixels", () => {
  assert.equal(numericCssValue(48, spacingShapeFields.radius), "48px");
  assert.equal(numericCssValue(48.01, spacingShapeFields.radiusLg), null);
  assert.equal(numericCssValue(64, spacingShapeFields.paddingX), "64px");
  assert.equal(numericCssValue(6.01, spacingShapeFields.borderWidth), null);
  assert.equal(numericCssValue(15, spacingShapeFields.controlHeightSm), null);
  assert.equal(numericCssValue(80, spacingShapeFields.controlHeightLg), "80px");
  for (const value of [Infinity, -Infinity, NaN, "12", null, -1]) {
    assert.equal(isBoundedNumber(value, spacingShapeFields.gap), false);
  }
});

test("typography preserves legacy base/style limits, fractions and unitless fields", () => {
  assert.equal(numericCssValue(8, baseFontSizeField), null);
  assert.equal(numericCssValue(8, typographyFields.fontSize), "8px");
  assert.equal(numericCssValue(1.125, typographyFields.lineHeight), "1.125");
  assert.equal(numericCssValue(0.79, typographyFields.lineHeight), null);
  assert.equal(numericCssValue(399.5, typographyFields.fontWeight), "399.5");
  assert.equal(numericCssValue(-0.125, typographyFields.letterSpacing), "-0.125px");
  assert.equal(numericCssValue(-5.01, typographyFields.letterSpacing), null);
});

test("spacing drafts accept bounded decimal text without treating blank or CSS as a value", () => {
  const bounds = { min: -12, max: 12 };
  assert.equal(parseNumericDraft(" +.125 ", bounds), 0.125);
  assert.equal(parseNumericDraft("-12.", bounds), -12);
  assert.equal(parseNumericDraft("0", bounds), 0);
  for (const text of ["", " ", ".", "-", "1e1", "0x1", "Infinity", "10px", "12.01", "1".repeat(400)]) {
    assert.equal(parseNumericDraft(text, bounds), null);
  }
  assert.equal(initialPixelDraft(" +1.125px ", 1, bounds), 1.125);
  assert.equal(initialPixelDraft("0px", 7, bounds), 0);
  for (const text of ["", "auto", "1 px", "1PX", "13px", "1e0px", "calc(1px)"]) {
    assert.equal(initialPixelDraft(text, 7, bounds), 7);
  }
});
