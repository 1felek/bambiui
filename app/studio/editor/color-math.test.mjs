import assert from "node:assert/strict";
import test from "node:test";
import { checkContrastPair, contrastRatio, gamutMappedTone, mixColors, normalizeHex, oklchFamily } from "../foundation/color-math.ts";

test("OKLCH tones retain quantized legacy sRGB outputs, including gamut-reduced primaries", () => {
  const lightness = [0.985, 0.68, 0.6, 0.16];
  // Legacy generateColorScale stops 50, 500, 600 and 1000, respectively.
  for (const [seed, expected] of [
    ["#ff0000", ["#fff8f7", "#ff5544", "#f00000", "#230000"]],
    ["#00ff00", ["#f1ffef", "#00b900", "#009c00", "#001300"]],
    ["#0000ff", ["#f8faff", "#6293ff", "#3a73ff", "#000434"]],
    ["#808080", ["#fafafa", "#989898", "#808080", "#0d0d0d"]],
  ]) {
    const family = oklchFamily(seed);
    assert.deepEqual(lightness.map(value => gamutMappedTone(value, family)), expected);
    assert.equal(gamutMappedTone(0, family), "#000000");
    assert.equal(gamutMappedTone(1, family), "#ffffff");
  }
  assert.deepEqual(oklchFamily("#808080"), { c: 0, h: 0 });
});

test("pair checks compare unrounded ratios and only accept opaque six-digit hex", () => {
  assert.equal(normalizeHex("#aBcDEF"), "#abcdef");
  assert.equal(contrastRatio("#ffffff", "#000000"), 21);
  assert.deepEqual(checkContrastPair("#000000", "#FFFFFF", 21), {
    foreground: "#000000", background: "#FFFFFF", ratio: 21, minimum: 21, passes: true,
  });
  assert.equal(checkContrastPair("#777777", "#ffffff").passes, false);
  assert.equal(checkContrastPair("#767676", "#ffffff").passes, true);
  assert.equal(checkContrastPair("#959595", "#ffffff", 3).passes, false);
  assert.equal(checkContrastPair("#949494", "#ffffff", 3).passes, true);
  for (const color of ["#fff", "#ffffff80", " #ffffff", "#ffffff\n", "transparent"]) {
    assert.throws(() => checkContrastPair("#000000", color), TypeError);
    assert.throws(() => oklchFamily(color), TypeError);
  }
});

test("encoded sRGB mix quantizes before evaluating a pair", () => {
  assert.equal(mixColors("#ffffff", "#000000", 0.5), "#808080");
  assert.equal(mixColors("#010101", "#000000", 0.5), "#010101");
  for (const weight of [-1, 1.01, Infinity, NaN]) {
    assert.throws(() => mixColors("#ffffff", "#000000", weight), RangeError);
  }
});
