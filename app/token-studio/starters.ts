import { create, list, type Design, type TokenValue } from "./core.ts";

type Values = Record<string, TokenValue>;
/** Sets each of these tokens on every component that has it. A component's own values, given after, win. */
const everywhere = (values: Values) => Object.fromEntries(list.map(({ id, tokens }) => [id, Object.fromEntries(Object.entries(values).filter(([key]) => tokens.some(token => token.key === key)))]));

function design(source: string, foundation: Pick<Design["foundation"], "spacing" | "shape" | "typography">, all: Values, own: Record<string, Values>): Design {
  const out = create();
  Object.assign(out.foundation, foundation);
  out.foundation.color.source = source;
  const components = everywhere(all);
  for (const [id, values] of Object.entries(own)) Object.assign(components[id], values);
  out.components = Object.fromEntries(Object.entries(components).filter(([, values]) => Object.keys(values).length));
  return out;
}

/** Soft and roomy: green, round controls, larger type, shadows instead of borders. */
const moss = () => design("#3f7d4f", {
  spacing: { sm: 6, md: 12, lg: 22 }, shape: { sm: 12, md: 20, lg: 32 },
  typography: { fontFamily: "system", fontSize: 17, fontWeight: 400, lineHeight: 1.6, letterSpacing: 0 },
}, { popupBorderWidth: 0, popupShadow: "shadow.xl", itemHeight: 42 }, {
  button: { height: 48, radius: "full", fontWeight: 600 },
  toggle: { height: 44, radius: "full" }, "toggle-group": { height: 40, padding: 4, radius: "full" }, toolbar: { height: 40, padding: 5, radius: "full" }, menubar: { height: 40, padding: 5, radius: "full" },
  input: { height: 48 }, "number-field": { height: 48 }, select: { height: 48 }, combobox: { height: 48 }, autocomplete: { height: 48 }, "otp-field": { size: 38, gap: 4 },
  checkbox: { size: 24, radius: 8 }, "radio-group": { size: 24, dotSize: 10 }, switch: { width: 56, height: 32, padding: 4 }, slider: { trackHeight: 10, thumbSize: 26 },
  tabs: { height: 44, radius: "full", gap: "spacing.sm", tabActiveBg: "color.primarySubtle", textActive: "color.onPrimarySubtle", indicator: "transparent", divider: "transparent" },
  dialog: { padding: 32, borderWidth: 0 }, "alert-dialog": { padding: 32, borderWidth: 0 }, drawer: { padding: 32, borderWidth: 0 },
  popover: { padding: 22, borderWidth: 0, shadow: "shadow.xl" }, "preview-card": { padding: 22, borderWidth: 0, shadow: "shadow.xl" }, toast: { padding: 18, borderWidth: 0, shadow: "shadow.xl" }, tooltip: { paddingY: 8 },
  accordion: { paddingY: 18 }, avatar: { size: 48 }, progress: { height: 12 }, meter: { height: 12 },
  table: { rowHeight: 56, compactRowHeight: 42, headerBg: "color.background", stripeBg: "color.primarySubtle" },
});

/** Sharp and dense: cobalt, square corners, small monospaced type, strong outlines and no shadows. */
const flint = () => design("#2f4bff", {
  spacing: { sm: 3, md: 6, lg: 10 }, shape: { sm: 0, md: 0, lg: 0 },
  typography: { fontFamily: "mono", fontSize: 14, fontWeight: 400, lineHeight: 1.4, letterSpacing: 0 },
}, { popupBorder: "color.foreground", popupShadow: "none", itemHeight: 28 }, {
  button: { height: 32, outlineBorder: "color.foreground", fontWeight: 700 },
  toggle: { height: 28 }, "toggle-group": { height: 28, padding: 0, border: "color.foreground" }, toolbar: { height: 28, padding: 2, border: "color.foreground" }, menubar: { height: 28, padding: 2 },
  input: { height: 32, border: "color.foreground", fontSize: "text.sm" }, "number-field": { height: 32, border: "color.foreground" }, select: { height: 32, border: "color.foreground" }, combobox: { height: 32, border: "color.foreground" }, autocomplete: { height: 32, border: "color.foreground" }, "otp-field": { size: 32, border: "color.foreground" },
  checkbox: { size: 16, border: "color.foreground" }, "radio-group": { size: 16, dotSize: 6, optionsGap: 8, border: "color.foreground" }, switch: { width: 36, height: 18, padding: 2, radius: "none" }, slider: { trackHeight: 2, thumbSize: 14, radius: "none" },
  tabs: { height: 32, indicatorHeight: 3, divider: "color.foreground", fontWeight: 700 },
  dialog: { padding: 16, borderWidth: 2, border: "color.foreground", shadow: "none", titleSize: "text.md", fontSize: "text.sm" }, "alert-dialog": { padding: 16, borderWidth: 2, border: "color.foreground", shadow: "none", titleSize: "text.md", fontSize: "text.sm" }, drawer: { padding: 16, borderWidth: 2, border: "color.foreground", shadow: "none" },
  popover: { padding: 10, border: "color.foreground", shadow: "none" }, "preview-card": { padding: 10, border: "color.foreground", shadow: "none" }, toast: { padding: 10, border: "color.foreground", shadow: "none" }, tooltip: { paddingY: 3 },
  accordion: { paddingY: 7, border: "color.foreground" }, avatar: { size: 32, radius: "none" }, progress: { height: 4, radius: "none" }, meter: { height: 4, radius: "none" },
  table: { rowHeight: 30, compactRowHeight: 24, border: "color.foreground", headerWeight: 700, headerText: "color.foreground" },
});

/**
 * Read-only: they come from here, are never stored, and the first edit of one goes to a copy.
 * `was` is the id an editable starter had in storage before that. An untouched record is told apart by comparing it with
 * the design here, so when a starter changes, keep its earlier design for that comparison.
 */
export const starters: { id: string; was: string; name: string; design: () => Design }[] = [
  { id: "starter-fawn", was: "first", name: "Fawn", design: create }, { id: "starter-moss", was: "moss", name: "Moss", design: moss }, { id: "starter-flint", was: "flint", name: "Flint", design: flint },
];
/** Names for new systems, in turn. */
export const names = ["Birch", "Fern", "Hazel", "Wren", "Clover", "Aspen", "Juniper", "Sorrel"];
