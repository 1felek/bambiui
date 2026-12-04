export type GapBox = { left: number; top: number; width: number; height: number };
export type GapStyle = { display: string; flexDirection: string; flexWrap: string };
export type GapLayout = { axis: "x" | "y"; slot: GapBox } | { axis: null; reason: string };

/**
 * The draggable slot is the visible space between the first two flex items along the main axis.
 * Its measured size is not the gap (margins and justify-content also add space); only its position is used.
 */
export function gapLayout(style: GapStyle, children: readonly GapBox[]): GapLayout {
  if (/grid/.test(style.display)) return { axis: null, reason: "Grid layout: enter the gap value." };
  if (!/flex/.test(style.display)) return { axis: null, reason: "No flex layout: enter the gap value." };
  if (style.flexWrap !== "nowrap") return { axis: null, reason: "Wrapping layout: enter the gap value." };
  const axis = style.flexDirection.startsWith("column") ? "y" : "x";
  const visible = children.filter(box => box.width > 0 || box.height > 0);
  if (visible.length < 2) return { axis: null, reason: "Only one visible child, so there is no gap to drag. Enter the gap value." };
  const [a, b] = [...visible].sort((left, right) => axis === "x" ? left.left - right.left : left.top - right.top);
  if (axis === "x") {
    const top = Math.min(a.top, b.top), bottom = Math.max(a.top + a.height, b.top + b.height);
    return { axis, slot: { left: a.left + a.width, top, width: Math.max(0, b.left - a.left - a.width), height: bottom - top } };
  }
  const left = Math.min(a.left, b.left), right = Math.max(a.left + a.width, b.left + b.width);
  return { axis, slot: { left, top: a.top + a.height, width: right - left, height: Math.max(0, b.top - a.top - a.height) } };
}
