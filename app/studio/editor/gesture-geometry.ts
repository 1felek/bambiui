import type { NumericBounds } from "./numeric-values.ts";

type Axis = "x" | "y";
type Side = "top" | "right" | "bottom" | "left";
type SpacingHandle =
  | { kind: "layout"; axis?: Axis }
  | { kind: "radius"; vertical: "top" | "bottom"; horizontal: "left" | "right" }
  | { kind: "padding" | "margin"; side: Side };

function clamp(value: number, { min, max }: NumericBounds) {
  return Math.min(max, Math.max(min, value));
}

/** Snap the signed gesture delta, without rounding the starting value. */
export function spacingDragValue(handle: SpacingHandle, bounds: NumericBounds, initial: number, dx: number, dy: number, fine = false) {
  let change: number;
  if (handle.kind === "layout") {
    change = handle.axis === "y" ? dy : dx;
  } else if (handle.kind === "radius") {
    const inwardX = handle.horizontal === "left" ? dx : -dx;
    const inwardY = handle.vertical === "top" ? dy : -dy;
    change = (inwardX + inwardY) / 2;
  } else {
    const { side } = handle;
    const movement = side === "left" || side === "right" ? dx : dy;
    const inward = side === "top" || side === "left" ? 1 : -1;
    change = movement * (handle.kind === "margin" ? -inward : inward);
  }
  return clamp(initial + Math.round(change) * (fine ? 0.1 : 1), bounds);
}

/** Preserve authored fractions only when layout has not materially constrained the size. */
export function resizeInitial(rendered: number, authored: number | "hug" | "fill" | undefined) {
  return typeof authored === "number" && Math.abs(authored - rendered) < 0.02 ? authored : rendered;
}

export function resizeValue(initial: number, delta: number, fine = false) {
  if (!delta) return initial;
  return clamp(initial + Math.round(delta) * (fine ? 0.1 : 1), { min: 0, max: 10000 });
}

type Size = { width: number; height: number };

/** Untouched axes keep their sizing mode; changed axes can be committed together. */
export function resizeCornerPatch(initial: Size, value: Size): Partial<Size> | null {
  const patch: Partial<Size> = {};
  for (const axis of ["width", "height"] as const) if (value[axis] !== initial[axis]) patch[axis] = value[axis];
  return Object.keys(patch).length ? patch : null;
}
