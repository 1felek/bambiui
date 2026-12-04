import assert from "node:assert/strict";
import test from "node:test";
import { resizeCornerPatch, resizeInitial, resizeValue, spacingDragValue } from "./gesture-geometry.ts";

const bounds = { min: 0, max: 1000 };

test("padding grows inward and margin outward along only the dragged axis", () => {
  for (const [side, dx, dy] of [["left", 8, 99], ["right", -8, 99], ["top", 99, 8], ["bottom", 99, -8]]) {
    assert.equal(spacingDragValue({ kind: "padding", side }, bounds, 12.125, dx, dy), 20.125);
    assert.equal(spacingDragValue({ kind: "margin", side }, bounds, 12.125, dx, dy), 4.125);
  }
  assert.equal(spacingDragValue({ kind: "margin", side: "left" }, { min: -1000, max: 1000 }, 1, 2000, 0), -1000);
});

test("gap projects onto its axis, radius averages inward movement, and fine drag retains fractions", () => {
  assert.equal(spacingDragValue({ kind: "layout" }, bounds, 12.125, 10, 90, true), 13.125);
  assert.equal(spacingDragValue({ kind: "layout", axis: "y" }, bounds, 12.125, 90, 10, true), 13.125);
  assert.equal(spacingDragValue({ kind: "layout" }, bounds, 999, 90, 0), 1000);
  assert.equal(spacingDragValue({ kind: "padding", side: "right" }, bounds, 12.125, 0.5, 0), 12.125);
  for (const [vertical, horizontal, dx, dy] of [
    ["top", "left", 6, 10], ["top", "right", -6, 10],
    ["bottom", "left", 6, -10], ["bottom", "right", -6, -10],
  ]) {
    const corner = { kind: "radius", vertical, horizontal };
    assert.equal(spacingDragValue(corner, bounds, 12.125, dx, dy), 20.125);
    assert.equal(spacingDragValue(corner, bounds, 12.125, -dx, -dy), 4.125);
  }
});

test("resize preserves unconstrained authored fractions and only patches changed axes", () => {
  assert.equal(resizeInitial(100, 100.01), 100.01);
  assert.equal(resizeInitial(100, 100.125), 100);
  for (const authored of ["hug", "fill", undefined]) assert.equal(resizeInitial(100, authored), 100);
  assert.equal(resizeValue(100.125, 0), 100.125);
  assert.equal(resizeValue(100.125, 9.5, true), 101.125);
  assert.equal(resizeValue(100.125, -0.5), 100.125);
  assert.equal(resizeValue(100.125, -101), 0);
  assert.equal(resizeValue(100.125, 12000), 10000);
  const initial = { width: 100.125, height: 49.75 };
  assert.equal(resizeCornerPatch(initial, { ...initial }), null);
  assert.deepEqual(resizeCornerPatch(initial, { ...initial, height: 50.75 }), { height: 50.75 });
  assert.deepEqual(resizeCornerPatch(initial, { width: 101.125, height: 50.75 }), { width: 101.125, height: 50.75 });
});
