import assert from "node:assert/strict";
import test from "node:test";
import { gapLayout } from "./gap-layout.ts";

const row = { display: "flex", flexDirection: "row", flexWrap: "nowrap" };
const box = (left, top, width, height) => ({ left, top, width, height });

test("gap slot lies between the first two visual items on the main axis", () => {
  assert.deepEqual(gapLayout(row, [box(30, 2, 20, 10), box(4, 0, 16, 16)]), { axis: "x", slot: box(20, 0, 10, 16) });
  assert.deepEqual(gapLayout({ ...row, display: "inline-flex", flexDirection: "column-reverse" }, [box(0, 40, 50, 20), box(0, 0, 60, 30)]), { axis: "y", slot: box(0, 30, 60, 10) });
  assert.deepEqual(gapLayout(row, [box(0, 0, 10, 10), box(0, 0, 0, 0), box(10, 0, 10, 10)]).slot, box(10, 0, 0, 10), "zero gap is still a draggable position; empty items are ignored");
});
test("gap drag is unavailable without a single-axis visible gap", () => {
  assert.equal(gapLayout(row, [box(0, 0, 10, 10)]).axis, null);
  assert.equal(gapLayout({ ...row, flexWrap: "wrap" }, [box(0, 0, 10, 10), box(20, 0, 10, 10)]).axis, null);
  assert.equal(gapLayout({ ...row, display: "grid" }, [box(0, 0, 10, 10), box(20, 0, 10, 10)]).axis, null);
  assert.equal(gapLayout({ ...row, display: "block" }, [box(0, 0, 10, 10), box(0, 20, 10, 10)]).axis, null);
  assert.match(gapLayout(row, []).reason, /enter the gap value/i);
});
