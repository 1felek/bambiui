/**
 * The component catalog: every token a component has, and the CSS that reads it.
 * No DOM and no React, so the studio and the CLI can run the same file.
 */
import { colorScaleRoles, colorTokenKeys } from "../studio/foundation/color-engine.ts";

export type TokenType = "color" | "radius" | "space" | "font" | "fontSize" | "weight" | "leading" | "tracking" | "line" | "shadow" | "size";
export type Shadow = { x: number; y: number; blur: number; spread: number; color: string; opacity: number };
type TokenDefault = string | number;
export type Token = { key: string; type: TokenType; def: TokenDefault; min?: number; max?: number; step?: number; unit?: string };
/** A token value: a reference such as `color.primary`, a number, a hex color, font names or a shadow. */
export type TokenValue = string | number | Shadow;
type Edge = { width?: number; line?: string; border?: string; shadow?: string };
export type Component = {
  id: string; name: string; tokens: Token[]; css: string;
  /** Families this one is built on; exporting it brings them along. */
  needs?: string[];
  /** A package other than Base UI that the interactive examples use. */
  library?: string;
  docs?: [url: string, label: string];
  /** Variants take the full width of the preview. */
  wide?: boolean;
  type?: { fontSize?: TokenDefault; fontWeight?: TokenDefault };
  edge?: Edge;
};

export const families: readonly string[] = colorScaleRoles;
export const roles = colorScaleRoles.filter((f) => f !== "neutral");
export const stops = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950, 1000];
export const modes = ["light", "dark"] as const;
export const cap = (s: string) => s[0].toUpperCase() + s.slice(1);
export const kebab = (s: string) => s.replace(/[A-Z]/g, (c) => "-" + c.toLowerCase());
export const variable = (ref: string) => "--bui-" + kebab(ref.replaceAll(".", "-"));

/* ---------- references a component token may point at ---------- */
export const semantic = colorTokenKeys.map((k) => "color." + k);
export const derived = [
  ...roles.flatMap((r) => [`color.${r}Hover`, `color.${r}Active`, `color.${r}Subtle`, `color.on${cap(r)}Subtle`]),
  "color.borderSubtle", "color.focus",
];
export const refs: Record<Exclude<TokenType, "size">, string[]> = {
  color: [...semantic, ...derived, ...["neutral", "primary"].flatMap((f) => stops.map((s) => `colorScale.${f}.${s}`))],
  radius: ["none", "shape.sm", "shape.md", "shape.lg", "full"],
  space: ["none", "spacing.sm", "spacing.md", "spacing.lg"],
  font: ["typography.fontFamily", "system", "serif", "mono"],
  fontSize: ["text.sm", "text.md", "text.lg"],
  weight: ["typography.fontWeight"],
  leading: ["typography.lineHeight"],
  tracking: ["typography.letterSpacing"],
  line: ["solid", "dashed", "dotted", "double"],
  shadow: ["none", "shadow.sm", "shadow.md", "shadow.lg", "shadow.xl"],
};
refs.color.unshift("transparent");
/* Text steps follow the base font size; shadows are one offset layer each. */
export const textSteps = { sm: 0.875, md: 1, lg: 1.25 };
export const shadows: Record<string, Shadow> = {
  sm: { x: 0, y: 1, blur: 3, spread: 0, color: "#000000", opacity: 16 }, md: { x: 0, y: 4, blur: 12, spread: 0, color: "#000000", opacity: 16 },
  lg: { x: 0, y: 8, blur: 24, spread: 0, color: "#000000", opacity: 16 }, xl: { x: 0, y: 20, blur: 60, spread: 0, color: "#000000", opacity: 26 },
};
export const shadowLimits: Record<Exclude<keyof Shadow, "color">, [number, number]> = { x: [-60, 60], y: [-60, 60], blur: [0, 120], spread: [-40, 40], opacity: [0, 100] };

/* ---------- component catalog (@base-ui/react 1.8) ---------- */
const color = (key: string, def: string): Token => ({ key, type: "color", def });
const radius = (key: string, def: string): Token => ({ key, type: "radius", def, max: 64 });
const shadow = (key: string, def: string): Token => ({ key, type: "shadow", def });
const space = (key: string, def: TokenDefault): Token => ({ key, type: "space", def, max: 80 });
const weight = (key: string, def: TokenDefault): Token => ({ key, type: "weight", def, min: 100, max: 900, step: 100, unit: "" });
const size = (key: string, def: number, min: number, max: number, step = 1, unit = "px"): Token => ({ key, type: "size", def, min, max, step, unit });
const popup = (r = "shape.md") => [color("popupBg", "color.background"), radius("popupRadius", r), space("popupPadding", "spacing.sm")];
const items = (bg: string, text: string) => [size("itemHeight", 36, 24, 56), radius("itemRadius", "shape.sm"), space("itemPaddingX", "spacing.md"), color("itemHighlight", bg), color("itemHighlightText", text)];

const focusRing = "outline: 2px solid var(--bui-color-focus); outline-offset: 2px;";
/* Expanded per component by finish(): @text sets its typography, @edge its border and shadow, @w its font weight. */
const text = "@text;";
const enter = "transform-origin: var(--transform-origin); transition: opacity 120ms, transform 120ms;";
const popupCss = (n: string, padding = `var(--bui-${n}-popup-padding)`) => `
.bui-${n}-popup { box-sizing: border-box; min-width: max(var(--anchor-width), 10rem); padding: ${padding}; @popup-edge; border-radius: var(--bui-${n}-popup-radius); background: var(--bui-${n}-popup-bg); color: var(--bui-color-foreground); outline: 0; ${text} ${enter} }
.bui-${n}-popup[data-starting-style], .bui-${n}-popup[data-ending-style] { opacity: 0; transform: scale(0.97); }
.bui-${n}-item { box-sizing: border-box; display: flex; align-items: center; justify-content: space-between; gap: var(--bui-spacing-md); min-height: var(--bui-${n}-item-height); padding: 0 var(--bui-${n}-item-padding-x); border-radius: var(--bui-${n}-item-radius); cursor: default; user-select: none; outline: 0; }
.bui-${n}-item[data-disabled] { opacity: 0.5; }
.bui-${n}-item[data-highlighted] { background: var(--bui-${n}-item-highlight); color: var(--bui-${n}-item-highlight-text); }
.bui-${n}-group-label { padding: var(--bui-spacing-sm) var(--bui-${n}-item-padding-x); color: var(--bui-color-muted-foreground); font-size: 0.875em; }
.bui-${n}-separator { height: 1px; margin: var(--bui-${n}-popup-padding) 0; background: var(--bui-${n}-popup-border); }
.bui-${n}-popup[data-side="none"] { min-width: calc(var(--anchor-width) + 2 * var(--bui-${n}-popup-padding)); transform: none; transition: none; }`;
/* A square turned 45 degrees; its two outer sides carry the popup border. */
const arrowCss = (n: string, prefix = "") => `
.bui-${n}-arrow { width: 10px; height: 10px; box-sizing: border-box; background: var(--bui-${n}-${prefix}bg); border: var(--bui-${n}-${prefix}border-width) var(--bui-${n}-${prefix}border-style) var(--bui-${n}-${prefix}border); clip-path: polygon(0 0, 100% 0, 0 100%); }
.bui-${n}-arrow[data-side="bottom"] { top: -5px; transform: rotate(45deg); }
.bui-${n}-arrow[data-side="right"] { left: -5px; transform: rotate(-45deg); }
.bui-${n}-arrow[data-side="top"] { bottom: -5px; transform: rotate(225deg); }
.bui-${n}-arrow[data-side="left"] { right: -5px; transform: rotate(135deg); }`;

const control = (n: string) => `box-sizing: border-box; width: 100%; min-height: var(--bui-${n}-height); margin: 0; padding: 0 var(--bui-${n}-padding-x); @edge; border-radius: var(--bui-${n}-radius); background: var(--bui-${n}-bg); color: var(--bui-${n}-text); ${text}`;
const title: Token[] = [{ key: "titleSize", type: "fontSize", def: "text.lg", min: 10, max: 64, step: 1 }, weight("titleWeight", 600)];
const headings = (n: string) => `
.bui-${n}-title { margin: 0; font-size: var(--bui-${n}-title-size); font-weight: var(--bui-${n}-title-weight); line-height: 1.3; }
.bui-${n}-description { margin: var(--bui-spacing-md) 0 0; color: var(--bui-${n}-description); }
.bui-${n}-actions { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: var(--bui-spacing-md); margin-top: var(--bui-${n}-padding); }`;
const modalTokens = [size("maxWidth", 420, 240, 900), size("padding", 24, 8, 64), radius("radius", "shape.lg"), color("bg", "color.background"), color("text", "color.foreground"), color("description", "color.mutedForeground"), ...title, size("backdrop", 50, 0, 90, 1, "%")];
const modalCss = (n: string) => `
.bui-${n}-backdrop { position: fixed; inset: 0; z-index: 50; background: rgb(0 0 0 / var(--bui-${n}-backdrop)); transition: opacity 160ms; }
.bui-${n}-popup { box-sizing: border-box; position: fixed; inset: 0; z-index: 51; width: min(var(--bui-${n}-max-width), calc(100vw - 32px)); height: fit-content; max-height: calc(100dvh - 32px); overflow: auto; margin: auto; padding: var(--bui-${n}-padding); @edge; border-radius: var(--bui-${n}-radius); background: var(--bui-${n}-bg); color: var(--bui-${n}-text);  outline: 0; ${text} transition: opacity 160ms, transform 160ms; }
.bui-${n}-backdrop[data-starting-style], .bui-${n}-backdrop[data-ending-style] { opacity: 0; }
.bui-${n}-popup[data-starting-style], .bui-${n}-popup[data-ending-style] { opacity: 0; transform: translateY(8px); }${headings(n)}`;
const barCss = (n: string) => `
.bui-${n} { display: grid; grid-template-columns: 1fr auto; width: 100%; gap: var(--bui-${n}-gap); color: var(--bui-${n}-label); ${text} }
.bui-${n}-value { font-variant-numeric: tabular-nums; }
.bui-${n}-track { grid-column: 1 / -1; box-sizing: border-box; height: var(--bui-${n}-height); overflow: hidden; @edge; border-radius: var(--bui-${n}-radius); background: var(--bui-${n}-track); }
.bui-${n}-indicator { border-radius: var(--bui-${n}-radius); background: var(--bui-${n}-indicator); transition: width 300ms; }
${n === "progress" ? `.bui-progress-indicator[data-indeterminate] { width: 40%; animation: bui-progress 1.4s ease-in-out infinite alternate; }
@keyframes bui-progress { from { transform: translateX(0); } to { transform: translateX(150%); } }` : ""}`;
const barTokens = [size("height", 8, 2, 32), space("gap", "spacing.md"), radius("radius", "full"), color("track", "color.borderSubtle"), color("indicator", "color.primary"), color("label", "color.foreground")];
const pressTokens = [size("height", 36, 20, 60), space("paddingX", "spacing.lg")];

export const list: Component[] = [
{ id: "button", name: "Button", tokens: [
  size("height", 40, 24, 64), space("paddingX", "spacing.lg"), radius("radius", "shape.sm"), space("gap", "spacing.md"),
  color("bg", "color.primary"), color("bgHover", "color.primaryHover"), color("bgActive", "color.primaryActive"), color("text", "color.onPrimary"),
  color("softBg", "color.primarySubtle"), color("softText", "color.onPrimarySubtle"), color("outlineBorder", "color.border"), color("plainText", "color.foreground"), color("plainHover", "color.muted"),
], type: { fontWeight: 500 }, edge: { width: 1, border: "transparent" }, css: `
.bui-button { box-sizing: border-box; display: inline-flex; align-items: center; justify-content: center; gap: var(--bui-button-gap); min-height: var(--bui-button-height); margin: 0; padding: 0 var(--bui-button-padding-x); @edge; border-radius: var(--bui-button-radius); background: var(--bui-button-bg); color: var(--bui-button-text); ${text} cursor: pointer; transition: background-color 120ms; }
.bui-button:focus-visible { ${focusRing} }
.bui-button:hover { background: var(--bui-button-bg-hover); }
.bui-button:active { background: var(--bui-button-bg-active); }
.bui-button[data-variant="soft"] { background: var(--bui-button-soft-bg); color: var(--bui-button-soft-text); }
.bui-button[data-variant="soft"]:hover { border-color: currentColor; }
.bui-button[data-variant="outline"] { border-color: var(--bui-button-outline-border); background: transparent; color: var(--bui-button-plain-text); }
.bui-button[data-variant="ghost"] { box-shadow: none; background: transparent; color: var(--bui-button-plain-text); }
.bui-button:is([data-variant="outline"], [data-variant="ghost"]):is(:hover, [data-popup-open]) { background: var(--bui-button-plain-hover); }
.bui-button[data-disabled] { opacity: 0.5; cursor: not-allowed; }` },
{ id: "input", name: "Input", tokens: [
  size("height", 40, 24, 64), space("paddingX", "spacing.md"), radius("radius", "shape.sm"),
  color("bg", "color.background"), color("text", "color.foreground"), color("placeholder", "color.mutedForeground"), color("border", "color.border"), color("borderFocus", "color.focus"), color("invalid", "color.danger"),
], type: { fontSize: "text.md" }, css: `
.bui-input { ${control("input")} }
textarea.bui-input { padding-block: var(--bui-input-padding-x); resize: vertical; }
.bui-input::placeholder { color: var(--bui-input-placeholder); opacity: 1; }
.bui-input[data-invalid] { border-color: var(--bui-input-invalid); }
.bui-input:focus-visible { outline: 2px solid var(--bui-input-border-focus); outline-offset: -1px; }
.bui-input[data-invalid]:focus-visible { outline-color: var(--bui-input-invalid); }
.bui-input[data-disabled] { opacity: 0.5; cursor: not-allowed; }` },
{ id: "field", name: "Field", needs: ["input"], tokens: [
  space("gap", "spacing.sm"), size("padding", 0, 0, 48), radius("radius", "none"), weight("labelWeight", 500), color("label", "color.foreground"), color("description", "color.mutedForeground"), color("error", "color.danger"),
], edge: { width: 0, border: "transparent" }, css: `
.bui-field { display: grid; @edge; border-radius: var(--bui-field-radius); padding: var(--bui-field-padding); gap: var(--bui-field-gap); color: var(--bui-field-label); ${text} }
.bui-field-label { font-weight: var(--bui-field-label-weight); }
.bui-field-description { margin: 0; color: var(--bui-field-description); }
.bui-field-error { color: var(--bui-field-error); }` },
{ id: "fieldset", name: "Fieldset", needs: ["field"], tokens: [
  space("gap", "spacing.lg"), size("padding", 16, 0, 64), radius("radius", "shape.md"), color("border", "color.borderSubtle"), color("legend", "color.foreground"), weight("legendWeight", 600),
], type: { fontSize: "text.md" }, css: `
.bui-fieldset { display: grid; gap: var(--bui-fieldset-gap); min-width: 0; margin: 0; padding: var(--bui-fieldset-padding); @edge; border-radius: var(--bui-fieldset-radius); ${text} }
.bui-fieldset-legend { color: var(--bui-fieldset-legend); font-weight: var(--bui-fieldset-legend-weight); }` },
{ id: "form", name: "Form", needs: ["field", "button"], tokens: [
  space("gap", "spacing.lg"), size("maxWidth", 360, 200, 960), size("padding", 0, 0, 64), radius("radius", "shape.md"), color("bg", "color.background"),
], type: { fontSize: "text.md" }, edge: { width: 0, border: "transparent" }, css: `
.bui-form { box-sizing: border-box; display: grid; gap: var(--bui-form-gap); @edge; ${text} width: 100%; max-width: var(--bui-form-max-width); padding: var(--bui-form-padding); border-radius: var(--bui-form-radius); background: var(--bui-form-bg); }` },
{ id: "number-field", name: "Number field", tokens: [
  size("height", 40, 24, 64), size("inputWidth", 64, 40, 160), space("inputPadding", "spacing.sm"), radius("radius", "shape.sm"), color("bg", "color.background"), color("text", "color.foreground"), color("border", "color.border"), color("buttonBg", "color.muted"), color("buttonHover", "color.primarySubtle"),
], type: { fontSize: "text.md" }, css: `
.bui-number-field-group { ${text} box-sizing: border-box; display: inline-flex; height: var(--bui-number-field-height); overflow: hidden; @edge; border-radius: var(--bui-number-field-radius); background: var(--bui-number-field-bg); color: var(--bui-number-field-text); }
.bui-number-field-scrub { display: inline-block; margin-bottom: var(--bui-spacing-sm); color: var(--bui-color-foreground); ${text} cursor: ew-resize; user-select: none; }
.bui-number-field-group[data-disabled] { opacity: 0.5; }
.bui-number-field-group[data-invalid] { border-color: var(--bui-color-danger); }
.bui-number-field-group:focus-within { ${focusRing} }
.bui-number-field-button { width: var(--bui-number-field-height); margin: 0; padding: 0; border: 0; background: var(--bui-number-field-button-bg); color: inherit; font: inherit; line-height: 1; cursor: pointer; }
.bui-number-field-button:hover { background: var(--bui-number-field-button-hover); }
.bui-number-field-button[data-disabled] { cursor: not-allowed; }
.bui-number-field-input { box-sizing: border-box; width: var(--bui-number-field-input-width); min-width: 0; margin: 0; padding: 0 var(--bui-number-field-input-padding); border: 0; border-inline: 1px solid var(--bui-number-field-border); border-radius: 0; background: transparent; color: inherit; text-align: center; font-variant-numeric: tabular-nums; ${text} outline: 0; }` },
{ id: "checkbox", name: "Checkbox", tokens: [
  size("size", 20, 14, 32), radius("radius", "shape.sm"), space("gap", "spacing.md"), color("bg", "color.background"), color("border", "color.border"), color("checkedBg", "color.primary"), color("checkedIcon", "color.onPrimary"),
], css: `
.bui-checkbox-label { display: flex; align-items: center; gap: var(--bui-checkbox-gap); color: var(--bui-color-foreground); ${text} }
.bui-checkbox { box-sizing: border-box; display: inline-flex; flex: none; vertical-align: middle; width: var(--bui-checkbox-size); height: var(--bui-checkbox-size); margin: 0; padding: 0; @edge; border-radius: var(--bui-checkbox-radius); background: var(--bui-checkbox-bg); color: var(--bui-checkbox-checked-icon); cursor: pointer; }
.bui-checkbox:is([data-checked], [data-indeterminate]) { border-color: var(--bui-checkbox-checked-bg); background: var(--bui-checkbox-checked-bg); }
.bui-checkbox[data-invalid] { border-color: var(--bui-color-danger); }
.bui-checkbox:focus-visible { ${focusRing} }
.bui-checkbox[data-disabled] { opacity: 0.5; cursor: not-allowed; }
.bui-checkbox-indicator { display: flex; width: 100%; height: 100%; }
.bui-checkbox-indicator svg { display: block; width: 100%; height: 100%; }
.bui-checkbox-indicator[data-unchecked] { display: none; }` },
{ id: "radio-group", name: "Radio group", tokens: [
  size("size", 20, 14, 32), size("dotSize", 8, 4, 20), size("optionsGap", 12, 0, 48), radius("radius", "full"), space("gap", "spacing.md"), color("bg", "color.background"), color("border", "color.border"), color("checkedBg", "color.primary"), color("checkedDot", "color.onPrimary"),
], css: `
.bui-radio-group { display: grid; gap: var(--bui-radio-group-options-gap); }
.bui-radio-group[data-orientation="horizontal"] { display: flex; flex-wrap: wrap; }
.bui-radio-label { display: flex; align-items: center; gap: var(--bui-radio-group-gap); color: var(--bui-color-foreground); ${text} }
.bui-radio { box-sizing: border-box; display: inline-flex; flex: none; align-items: center; justify-content: center; width: var(--bui-radio-group-size); height: var(--bui-radio-group-size); margin: 0; padding: 0; @edge; border-radius: var(--bui-radio-group-radius); background: var(--bui-radio-group-bg); cursor: pointer; }
.bui-radio[data-checked] { border-color: var(--bui-radio-group-checked-bg); background: var(--bui-radio-group-checked-bg); }
.bui-radio[data-invalid] { border-color: var(--bui-color-danger); }
.bui-radio:focus-visible { ${focusRing} }
.bui-radio[data-disabled] { opacity: 0.5; cursor: not-allowed; }
.bui-radio-indicator { width: var(--bui-radio-group-dot-size); height: var(--bui-radio-group-dot-size); border-radius: var(--bui-radio-group-radius); background: var(--bui-radio-group-checked-dot); }
.bui-radio-indicator[data-unchecked] { display: none; }` },
{ id: "switch", name: "Switch", tokens: [
  size("width", 44, 24, 80), size("height", 24, 14, 44), size("padding", 3, 0, 8), radius("radius", "full"), space("gap", "spacing.md"), color("track", "color.border"), color("trackChecked", "color.primary"), color("thumb", "color.background"),
], edge: { width: 0, border: "transparent" }, css: `
.bui-switch-label { display: flex; align-items: center; gap: var(--bui-switch-gap); color: var(--bui-color-foreground); ${text} }
.bui-switch { box-sizing: border-box; display: inline-flex; flex: none; width: var(--bui-switch-width); height: var(--bui-switch-height); margin: 0; padding: var(--bui-switch-padding); @edge; border-radius: var(--bui-switch-radius); background: var(--bui-switch-track); cursor: pointer; transition: background-color 140ms; }
.bui-switch[data-checked] { background: var(--bui-switch-track-checked); }
.bui-switch[data-invalid] { box-shadow: 0 0 0 2px var(--bui-color-danger); }
.bui-switch:focus-visible { ${focusRing} }
.bui-switch[data-disabled] { opacity: 0.5; cursor: not-allowed; }
.bui-switch-thumb { display: block; height: 100%; aspect-ratio: 1; border-radius: max(0px, calc(var(--bui-switch-radius) - var(--bui-switch-padding))); background: var(--bui-switch-thumb); transition: transform 140ms; }
.bui-switch-thumb[data-checked] { transform: translateX(calc(var(--bui-switch-width) - var(--bui-switch-height))); }
[dir="rtl"] .bui-switch-thumb[data-checked] { transform: translateX(calc(var(--bui-switch-height) - var(--bui-switch-width))); }` },
{ id: "slider", name: "Slider", tokens: [
  size("trackHeight", 6, 2, 24), size("length", 140, 60, 480), size("thumbSize", 20, 10, 40), radius("radius", "full"), color("track", "color.borderSubtle"), color("range", "color.primary"), color("thumb", "color.background"), color("thumbBorder", "color.primary"), size("thumbBorderWidth", 2, 0, 8), shadow("thumbShadow", "none"), space("labelGap", "spacing.sm"), color("label", "color.foreground"),
], edge: { width: 0, border: "transparent" }, css: `
.bui-slider { width: 100%; }
.bui-slider-header { display: flex; justify-content: space-between; gap: var(--bui-spacing-md); margin-bottom: var(--bui-slider-label-gap); color: var(--bui-slider-label); ${text} }
.bui-slider-control { box-sizing: border-box; display: flex; align-items: center; width: 100%; min-height: max(24px, var(--bui-slider-thumb-size)); padding-inline: calc(var(--bui-slider-thumb-size) / 2); touch-action: none; user-select: none; cursor: pointer; }
.bui-slider-track { box-sizing: border-box; width: 100%; @edge; height: var(--bui-slider-track-height); border-radius: var(--bui-slider-radius); background: var(--bui-slider-track); }
.bui-slider-indicator { border-radius: var(--bui-slider-radius); background: var(--bui-slider-range); }
.bui-slider-thumb { box-sizing: border-box; width: var(--bui-slider-thumb-size); height: var(--bui-slider-thumb-size); border: var(--bui-slider-thumb-border-width) solid var(--bui-slider-thumb-border); box-shadow: var(--bui-slider-thumb-shadow); border-radius: var(--bui-slider-radius); background: var(--bui-slider-thumb); }
.bui-slider[data-orientation="vertical"] { width: auto; }
.bui-slider-control[data-orientation="vertical"] { width: max(24px, var(--bui-slider-thumb-size)); height: var(--bui-slider-length); padding: calc(var(--bui-slider-thumb-size) / 2) 0; flex-direction: column; }
.bui-slider-track[data-orientation="vertical"] { flex: 1; width: var(--bui-slider-track-height); height: auto; }
.bui-slider-thumb:has(:focus-visible) { ${focusRing} }
.bui-slider-control[data-disabled] { opacity: 0.5; cursor: not-allowed; }` },
{ id: "progress", name: "Progress", tokens: barTokens, edge: { width: 0, border: "transparent" }, css: barCss("progress") },
{ id: "meter", name: "Meter", tokens: barTokens, edge: { width: 0, border: "transparent" }, css: barCss("meter") },
{ id: "select", name: "Select", tokens: [
  size("height", 40, 24, 64), space("paddingX", "spacing.md"), radius("radius", "shape.sm"), color("bg", "color.background"), color("text", "color.foreground"), color("placeholder", "color.mutedForeground"), color("border", "color.border"),
  ...popup(), ...items("color.primarySubtle", "color.onPrimarySubtle"),
], css: `
.bui-select-trigger { box-sizing: border-box; display: inline-flex; align-items: center; justify-content: space-between; gap: var(--bui-spacing-md); width: 100%; min-height: var(--bui-select-height); margin: 0; padding: 0 var(--bui-select-padding-x); @edge; border-radius: var(--bui-select-radius); background: var(--bui-select-bg); color: var(--bui-select-text); ${text} text-align: start; cursor: pointer; }
.bui-select-trigger:focus-visible { ${focusRing} }
.bui-select-trigger[data-disabled] { opacity: 0.5; cursor: not-allowed; }
.bui-select-trigger[data-placeholder] { color: var(--bui-select-placeholder); }
.bui-select-trigger[data-invalid] { border-color: var(--bui-color-danger); }
.bui-select-icon { display: flex; }${popupCss("select")}
.bui-select-item-indicator { display: flex; width: 1em; height: 1em; }` },
{ id: "menu", name: "Menu", needs: ["button"], tokens: [
  ...popup(), ...items("color.primary", "color.onPrimary"), color("separator", "color.borderSubtle"), color("danger", "color.danger"), color("onDanger", "color.onDanger"),
], css: `${popupCss("menu")}
.bui-menu-item { color: inherit; text-decoration: none; }
.bui-menu-item-indicator { display: flex; width: 1em; height: 1em; }
.bui-menu-item[data-popup-open] { background: var(--bui-menu-item-highlight); color: var(--bui-menu-item-highlight-text); }${arrowCss("menu", "popup-")}
.bui-menu-item[data-tone="danger"] { color: var(--bui-menu-danger); }
.bui-menu-item[data-tone="danger"][data-highlighted] { background: var(--bui-menu-danger); color: var(--bui-menu-on-danger); }
.bui-menu-separator { background: var(--bui-menu-separator); }` },
{ id: "tabs", name: "Tabs", tokens: [
  size("height", 40, 24, 64), space("paddingX", "spacing.md"), size("indicatorHeight", 2, 1, 8), color("text", "color.mutedForeground"), color("textActive", "color.foreground"), color("indicator", "color.primary"), color("divider", "color.borderSubtle"), radius("radius", "shape.sm"), space("gap", "none"), color("tabBg", "transparent"), color("tabActiveBg", "transparent"), space("panelPadding", "spacing.lg"),
], type: { fontWeight: 500 }, edge: { width: 0, border: "transparent" }, css: `
.bui-tabs { color: var(--bui-color-foreground); ${text} }
.bui-tabs-list { position: relative; display: flex; gap: var(--bui-tabs-gap); box-shadow: inset 0 -1px var(--bui-tabs-divider); }
.bui-tabs-tab { min-height: var(--bui-tabs-height); margin: 0; padding: 0 var(--bui-tabs-padding-x); @edge; border-radius: var(--bui-tabs-radius); background: var(--bui-tabs-tab-bg); color: var(--bui-tabs-text); font: inherit; letter-spacing: inherit; font-weight: @w; cursor: pointer; }
.bui-tabs-tab:is(:hover, [data-active]) { color: var(--bui-tabs-text-active); }
.bui-tabs-tab[data-active] { background: var(--bui-tabs-tab-active-bg); }
.bui-tabs-tab:focus-visible { outline: 2px solid var(--bui-color-focus); outline-offset: -2px; }
.bui-tabs-tab[data-disabled] { opacity: 0.5; cursor: not-allowed; }
.bui-tabs-indicator { position: absolute; bottom: 0; left: 0; width: var(--active-tab-width); height: var(--bui-tabs-indicator-height); background: var(--bui-tabs-indicator); transform: translateX(var(--active-tab-left)); transition: transform 160ms, width 160ms; }
.bui-tabs-panel { padding-block: var(--bui-tabs-panel-padding); outline: 0; }
.bui-tabs[data-orientation="vertical"] { display: flex; gap: var(--bui-tabs-panel-padding); }
.bui-tabs-list[data-orientation="vertical"] { flex-direction: column; box-shadow: inset -1px 0 var(--bui-tabs-divider); }
.bui-tabs-list[data-orientation="vertical"] .bui-tabs-tab { text-align: start; }
.bui-tabs-indicator[data-orientation="vertical"] { inset: 0 0 auto auto; width: var(--bui-tabs-indicator-height); height: var(--active-tab-height); transform: translateY(var(--active-tab-top)); transition: transform 160ms, height 160ms; }
.bui-tabs-panel[data-orientation="vertical"] { padding-block: var(--bui-spacing-md); }
.bui-tabs-panel:focus-visible { ${focusRing} }` },
{ id: "accordion", name: "Accordion", tokens: [
  radius("radius", "shape.md"), space("paddingX", "spacing.lg"), size("paddingY", 12, 4, 32), color("bg", "color.background"), color("border", "color.borderSubtle"), color("triggerHover", "color.muted"), color("text", "color.foreground"), color("contentText", "color.mutedForeground"), color("icon", "color.primary"),
], type: { fontWeight: 500 }, css: `
.bui-accordion { overflow: hidden; @edge; border-radius: var(--bui-accordion-radius); background: var(--bui-accordion-bg); color: var(--bui-accordion-text); ${text} }
.bui-accordion-item + .bui-accordion-item { border-top: 1px solid var(--bui-accordion-border); }
.bui-accordion-header { margin: 0; font: inherit; }
.bui-accordion-trigger { box-sizing: border-box; display: flex; align-items: center; justify-content: space-between; gap: var(--bui-spacing-md); width: 100%; margin: 0; padding: var(--bui-accordion-padding-y) var(--bui-accordion-padding-x); border: 0; background: none; color: inherit; font: inherit; letter-spacing: inherit; font-weight: @w; text-align: start; cursor: pointer; }
.bui-accordion-trigger:hover { background: var(--bui-accordion-trigger-hover); }
.bui-accordion-trigger:focus-visible { outline: 2px solid var(--bui-color-focus); outline-offset: -2px; border-radius: var(--bui-accordion-radius); }
.bui-accordion-trigger[data-disabled] { opacity: 0.5; cursor: not-allowed; }
.bui-accordion-icon { display: flex; flex: none; color: var(--bui-accordion-icon); transition: transform 160ms; }
.bui-accordion-trigger[data-panel-open] .bui-accordion-icon { transform: rotate(180deg); }
.bui-accordion-panel { height: var(--accordion-panel-height); overflow: hidden; color: var(--bui-accordion-content-text); transition: height 160ms; }
.bui-accordion-panel[data-starting-style], .bui-accordion-panel[data-ending-style] { height: 0; }
.bui-accordion-content { padding: 0 var(--bui-accordion-padding-x) var(--bui-accordion-padding-y); }` },
{ id: "dialog", name: "Dialog", needs: ["button"], tokens: modalTokens, type: { fontSize: "text.md" }, edge: { shadow: "shadow.xl" }, css: modalCss("dialog") },
{ id: "alert-dialog", name: "Alert dialog", needs: ["button"], tokens: [...modalTokens, color("confirmBg", "color.danger"), color("confirmHover", "color.dangerHover"), color("confirmText", "color.onDanger")], type: { fontSize: "text.md" }, edge: { shadow: "shadow.xl" }, css: `${modalCss("alert-dialog")}
.bui-button.bui-alert-dialog-confirm { background: var(--bui-alert-dialog-confirm-bg); color: var(--bui-alert-dialog-confirm-text); }
.bui-button.bui-alert-dialog-confirm:hover { background: var(--bui-alert-dialog-confirm-hover); }` },
{ id: "drawer", name: "Drawer", needs: ["button"], tokens: [
  size("width", 340, 200, 800), ...modalTokens.slice(1),
], type: { fontSize: "text.md" }, edge: { shadow: "shadow.xl" }, css: `
.bui-drawer-backdrop { position: fixed; inset: 0; z-index: 50; background: rgb(0 0 0 / var(--bui-drawer-backdrop)); opacity: calc(1 - var(--drawer-swipe-progress)); transition: opacity 300ms; }
.bui-drawer-backdrop[data-starting-style], .bui-drawer-backdrop[data-ending-style] { opacity: 0; }
.bui-drawer-backdrop[data-swiping] { transition-duration: 0ms; }
.bui-drawer-viewport { position: fixed; inset: 0; z-index: 51; display: flex; justify-content: flex-end; pointer-events: none; }
.bui-drawer-viewport:has(> [data-swipe-direction="left"]) { justify-content: flex-start; }
.bui-drawer-viewport:has(> [data-swipe-direction="down"]) { align-items: flex-end; }
.bui-drawer-viewport:has(> [data-swipe-direction="up"]) { align-items: flex-start; }
.bui-drawer-popup { box-sizing: border-box; width: var(--bui-drawer-width); max-width: calc(100vw - 48px); height: 100%; overflow-y: auto; pointer-events: auto; overscroll-behavior: contain; padding: var(--bui-drawer-padding); @edge; border-radius: var(--bui-drawer-radius) 0 0 var(--bui-drawer-radius); background: var(--bui-drawer-bg); color: var(--bui-drawer-text); outline: 0; ${text} transform: translate(var(--drawer-swipe-movement-x, 0px), var(--drawer-swipe-movement-y, 0px)); transition: transform 300ms cubic-bezier(0.32, 0.72, 0, 1); }
.bui-drawer-popup[data-swipe-direction="left"] { border-radius: 0 var(--bui-drawer-radius) var(--bui-drawer-radius) 0; }
.bui-drawer-popup:is([data-swipe-direction="down"], [data-swipe-direction="up"]) { width: 100%; max-width: none; height: auto; max-height: calc(100dvh - 48px); border-radius: var(--bui-drawer-radius) var(--bui-drawer-radius) 0 0; }
.bui-drawer-popup[data-swipe-direction="up"] { border-radius: 0 0 var(--bui-drawer-radius) var(--bui-drawer-radius); }
.bui-drawer-popup:is([data-starting-style], [data-ending-style]) { transform: translateX(100%); }
.bui-drawer-popup[data-swipe-direction="left"]:is([data-starting-style], [data-ending-style]) { transform: translateX(-100%); }
.bui-drawer-popup[data-swipe-direction="down"]:is([data-starting-style], [data-ending-style]) { transform: translateY(100%); }
.bui-drawer-popup[data-swipe-direction="up"]:is([data-starting-style], [data-ending-style]) { transform: translateY(-100%); }
.bui-drawer-popup[data-swiping] { transition-duration: 0ms; }${headings("drawer")}` },
{ id: "popover", name: "Popover", needs: ["button"], tokens: [
  size("maxWidth", 300, 160, 560), size("padding", 16, 4, 48), radius("radius", "shape.md"), color("bg", "color.background"), color("text", "color.foreground"), color("description", "color.mutedForeground"), color("border", "color.borderSubtle"), weight("titleWeight", 600),
], edge: { shadow: "shadow.lg" }, css: `
.bui-popover-popup { box-sizing: border-box; max-width: min(var(--bui-popover-max-width), var(--available-width)); padding: var(--bui-popover-padding); @edge; border-radius: var(--bui-popover-radius); background: var(--bui-popover-bg); color: var(--bui-popover-text); outline: 0; ${text} ${enter} }
.bui-popover-popup[data-starting-style], .bui-popover-popup[data-ending-style] { opacity: 0; transform: scale(0.97); }
.bui-popover-backdrop { position: fixed; inset: 0; z-index: 50; background: rgb(0 0 0 / 0.3); }
.bui-popover-close { margin-top: var(--bui-spacing-lg); }${arrowCss("popover")}
.bui-popover-title { margin: 0; font-size: 1em; font-weight: var(--bui-popover-title-weight); }
.bui-popover-description { margin: var(--bui-spacing-sm) 0 0; color: var(--bui-popover-description); }` },
{ id: "tooltip", name: "Tooltip", needs: ["button"], tokens: [
  space("paddingX", "spacing.md"), size("paddingY", 5, 0, 20), radius("radius", "shape.sm"), color("bg", "color.foreground"), color("text", "color.background"),
], edge: { width: 0, border: "transparent" }, css: `
.bui-tooltip-popup { box-sizing: border-box; @edge; padding: var(--bui-tooltip-padding-y) var(--bui-tooltip-padding-x); border-radius: var(--bui-tooltip-radius); background: var(--bui-tooltip-bg); color: var(--bui-tooltip-text); ${text}  ${enter} }
${arrowCss("tooltip").trim()}
.bui-tooltip-popup[data-starting-style], .bui-tooltip-popup[data-ending-style] { opacity: 0; transform: scale(0.97); }` },
{ id: "toggle-group", name: "Toggle group", tokens: [
  size("height", 36, 20, 60), space("paddingX", "spacing.lg"), size("padding", 3, 0, 10), radius("radius", "shape.md"), color("bg", "color.muted"), color("border", "color.borderSubtle"), color("text", "color.mutedForeground"), color("pressedBg", "color.primary"), color("pressedText", "color.onPrimary"),
], type: { fontWeight: 500 }, css: `
.bui-toggle-group { display: inline-flex; gap: 2px; padding: var(--bui-toggle-group-padding); @edge; border-radius: var(--bui-toggle-group-radius); background: var(--bui-toggle-group-bg); }
.bui-toggle-group-item { min-height: var(--bui-toggle-group-height); margin: 0; padding: 0 var(--bui-toggle-group-padding-x); border: 0; border-radius: max(0px, calc(var(--bui-toggle-group-radius) - var(--bui-toggle-group-padding))); background: none; color: var(--bui-toggle-group-text); ${text} cursor: pointer; }
.bui-toggle-group[data-orientation="vertical"] { flex-direction: column; }
.bui-toggle-group-item:hover { color: var(--bui-color-foreground); }
.bui-toggle-group-item[data-pressed] { background: var(--bui-toggle-group-pressed-bg); color: var(--bui-toggle-group-pressed-text); }
.bui-toggle-group-item:focus-visible { ${focusRing} }
.bui-toggle-group-item[data-disabled] { opacity: 0.5; cursor: not-allowed; }` },
{ id: "toggle", name: "Toggle", tokens: [
  ...pressTokens, radius("radius", "shape.sm"), color("bg", "color.background"), color("border", "color.border"), color("text", "color.foreground"), color("hover", "color.muted"), color("pressedBg", "color.primarySubtle"), color("pressedText", "color.onPrimarySubtle"), color("pressedBorder", "color.primary"),
], type: { fontWeight: 500 }, css: `
.bui-toggle { min-height: var(--bui-toggle-height); margin: 0; padding: 0 var(--bui-toggle-padding-x); @edge; border-radius: var(--bui-toggle-radius); background: var(--bui-toggle-bg); color: var(--bui-toggle-text); ${text} cursor: pointer; }
.bui-toggle:hover { background: var(--bui-toggle-hover); }
.bui-toggle[data-pressed] { border-color: var(--bui-toggle-pressed-border); background: var(--bui-toggle-pressed-bg); color: var(--bui-toggle-pressed-text); }
.bui-toggle:focus-visible { ${focusRing} }
.bui-toggle[data-disabled] { opacity: 0.5; cursor: not-allowed; }` },
{ id: "toolbar", name: "Toolbar", tokens: [
  size("height", 36, 20, 60), space("paddingX", "spacing.md"), size("padding", 3, 0, 16), radius("radius", "shape.md"), color("bg", "color.background"), color("border", "color.borderSubtle"), color("text", "color.foreground"), color("hover", "color.muted"), color("pressedBg", "color.primarySubtle"), color("pressedText", "color.onPrimarySubtle"), color("link", "color.onPrimarySubtle"), color("separator", "color.borderSubtle"),
], css: `
.bui-toolbar { display: inline-flex; flex-wrap: wrap; align-items: center; gap: 2px; max-width: 100%; box-sizing: border-box; padding: var(--bui-toolbar-padding); @edge; border-radius: var(--bui-toolbar-radius); background: var(--bui-toolbar-bg); color: var(--bui-toolbar-text); }
.bui-toolbar[data-orientation="vertical"] { flex-direction: column; align-items: stretch; }
.bui-toolbar-group { display: flex; gap: 2px; }
.bui-toolbar-group[data-orientation="vertical"] { flex-direction: column; }
.bui-toolbar-button, .bui-toolbar-link { box-sizing: border-box; display: inline-flex; align-items: center; justify-content: center; min-width: var(--bui-toolbar-height); min-height: var(--bui-toolbar-height); margin: 0; padding: 0 var(--bui-toolbar-padding-x); border: 0; border-radius: max(0px, calc(var(--bui-toolbar-radius) - var(--bui-toolbar-padding))); background: none; color: inherit; ${text} text-decoration: none; cursor: pointer; }
.bui-toolbar-link { color: var(--bui-toolbar-link); }
.bui-toolbar-button:hover, .bui-toolbar-link:hover { background: var(--bui-toolbar-hover); }
.bui-toolbar-button:focus-visible, .bui-toolbar-link:focus-visible { outline: 2px solid var(--bui-color-focus); outline-offset: -2px; }
.bui-toolbar-button[data-pressed] { background: var(--bui-toolbar-pressed-bg); color: var(--bui-toolbar-pressed-text); }
.bui-toolbar-input { box-sizing: border-box; width: 3.5rem; min-height: calc(var(--bui-toolbar-height) - 4px); margin: 0 2px; padding: 0 var(--bui-spacing-md); border: 1px solid var(--bui-color-border); border-radius: var(--bui-shape-sm); background: var(--bui-toolbar-bg); color: inherit; ${text} }
.bui-toolbar-input:focus-visible { outline: 2px solid var(--bui-color-focus); outline-offset: -1px; }
.bui-toolbar-button[data-disabled] { opacity: 0.5; cursor: not-allowed; }
.bui-toolbar-separator { align-self: stretch; width: 1px; margin: 4px; background: var(--bui-toolbar-separator); }
.bui-toolbar-separator[data-orientation="horizontal"] { width: auto; height: 1px; }` },
{ id: "checkbox-group", name: "Checkbox group", needs: ["checkbox"], tokens: [
  space("gap", "spacing.md"), size("indent", 28, 0, 64), size("padding", 0, 0, 48), radius("radius", "none"), color("text", "color.foreground"),
], edge: { width: 0, border: "transparent" }, css: `
.bui-checkbox-group { display: grid; gap: var(--bui-checkbox-group-gap); @edge; padding: var(--bui-checkbox-group-padding); border-radius: var(--bui-checkbox-group-radius); }
.bui-checkbox-group .bui-checkbox-label { ${text} color: var(--bui-checkbox-group-text); }
.bui-checkbox-group-item { margin-inline-start: var(--bui-checkbox-group-indent); }` },
{ id: "otp-field", name: "OTP field", needs: ["field"], tokens: [
  size("size", 40, 24, 72), space("gap", "spacing.sm"), radius("radius", "shape.sm"), color("bg", "color.background"), color("text", "color.foreground"), color("border", "color.border"), color("borderFilled", "color.primary"), color("borderFocus", "color.focus"), color("invalid", "color.danger"),
], type: { fontSize: "text.md", fontWeight: 500 }, css: `
.bui-otp-field { display: flex; gap: var(--bui-otp-field-gap); }
.bui-otp-field-separator { align-self: center; flex: none; width: 10px; height: 2px; background: var(--bui-otp-field-border); }
.bui-otp-field-input { box-sizing: border-box; width: var(--bui-otp-field-size); min-width: 0; height: var(--bui-otp-field-size); margin: 0; padding: 0; @edge; border-radius: var(--bui-otp-field-radius); background: var(--bui-otp-field-bg); color: var(--bui-otp-field-text); ${text} text-align: center; }
.bui-otp-field-input[data-filled] { border-color: var(--bui-otp-field-border-filled); }
.bui-otp-field-input[data-invalid] { border-color: var(--bui-otp-field-invalid); }
.bui-otp-field-input:focus { outline: 2px solid var(--bui-otp-field-border-focus); outline-offset: -1px; }
.bui-otp-field-input[data-disabled] { opacity: 0.5; cursor: not-allowed; }` },
{ id: "autocomplete", name: "Autocomplete", tokens: [
  size("height", 40, 24, 64), space("paddingX", "spacing.md"), radius("radius", "shape.sm"), color("bg", "color.background"), color("text", "color.foreground"), color("placeholder", "color.mutedForeground"), color("border", "color.border"),
  ...popup(), ...items("color.primarySubtle", "color.onPrimarySubtle"),
], type: { fontSize: "text.md" }, css: `
.bui-autocomplete-input { ${control("autocomplete")} }
.bui-autocomplete-input::placeholder { color: var(--bui-autocomplete-placeholder); opacity: 1; }
.bui-autocomplete-input:focus-visible { outline: 2px solid var(--bui-color-focus); outline-offset: -1px; }
.bui-autocomplete-input[data-disabled] { opacity: 0.5; cursor: not-allowed; }${popupCss("autocomplete")}
.bui-autocomplete-empty { padding: var(--bui-spacing-md); color: var(--bui-color-muted-foreground); }` },
{ id: "combobox", name: "Combobox", tokens: [
  size("height", 40, 24, 64), space("paddingX", "spacing.md"), radius("radius", "shape.sm"), color("bg", "color.background"), color("text", "color.foreground"), color("placeholder", "color.mutedForeground"), color("border", "color.border"),
  color("chipBg", "color.primarySubtle"), color("chipText", "color.onPrimarySubtle"), radius("chipRadius", "shape.sm"),
  ...popup(), ...items("color.primarySubtle", "color.onPrimarySubtle"),
], type: { fontSize: "text.md" }, css: `
.bui-combobox-control { ${control("combobox")} display: flex; align-items: center; cursor: text; }
.bui-combobox-control:focus-within { outline: 2px solid var(--bui-color-focus); outline-offset: -1px; }
.bui-combobox-control[data-disabled] { opacity: 0.5; cursor: not-allowed; }
.bui-combobox-button { flex: none; display: inline-flex; align-items: center; justify-content: center; min-width: 28px; min-height: 28px; margin: 0; padding: 0; border: 0; border-radius: var(--bui-shape-sm); background: none; color: inherit; font: inherit; cursor: pointer; }
.bui-combobox-button:focus-visible { outline: 2px solid var(--bui-color-focus); }
button.bui-combobox-control { justify-content: space-between; cursor: pointer; }
.bui-combobox-search { box-sizing: border-box; width: 100%; min-height: var(--bui-combobox-item-height); margin: 0 0 var(--bui-combobox-popup-padding); padding: 0 var(--bui-combobox-item-padding-x); border: 0; border-bottom: 1px solid var(--bui-combobox-popup-border); background: none; color: inherit; font: inherit; outline: 0; }
.bui-combobox-chips { display: flex; flex: 1; flex-wrap: wrap; align-items: center; gap: var(--bui-spacing-sm); min-width: 0; padding-block: var(--bui-spacing-sm); }
.bui-combobox-chip { display: inline-flex; align-items: center; gap: 2px; padding-inline-start: var(--bui-spacing-md); border-radius: var(--bui-combobox-chip-radius); background: var(--bui-combobox-chip-bg); color: var(--bui-combobox-chip-text); outline: 0; }
.bui-combobox-chip[data-highlighted], .bui-combobox-chip:focus-within { box-shadow: 0 0 0 2px var(--bui-color-focus); }
.bui-combobox-chip-remove { min-width: 24px; min-height: 24px; margin: 0; padding: 0; border: 0; border-radius: var(--bui-combobox-chip-radius); background: none; color: inherit; font: inherit; line-height: 1; cursor: pointer; }
.bui-combobox-input { flex: 1; width: 5rem; min-width: 0; min-height: 24px; margin: 0; padding: 0; border: 0; background: none; color: inherit; font: inherit; letter-spacing: inherit; outline: 0; }
.bui-combobox-input::placeholder { color: var(--bui-combobox-placeholder); opacity: 1; }${popupCss("combobox")}
.bui-combobox-item-indicator { display: flex; }
.bui-combobox-empty { padding: var(--bui-spacing-md); color: var(--bui-color-muted-foreground); }` },
{ id: "context-menu", name: "Context menu", needs: ["menu"], tokens: [
  size("minHeight", 88, 32, 480), space("padding", "spacing.lg"), radius("radius", "shape.md"), color("bg", "color.background"), color("border", "color.border"), color("text", "color.mutedForeground"), color("openBg", "color.muted"),
], edge: { line: "dashed" }, css: `
.bui-context-menu-area { box-sizing: border-box; display: grid; padding: var(--bui-context-menu-padding); place-items: center; min-height: var(--bui-context-menu-min-height); @edge; border-radius: var(--bui-context-menu-radius); background: var(--bui-context-menu-bg); color: var(--bui-context-menu-text); ${text} user-select: none; -webkit-touch-callout: none; }
.bui-context-menu-area[data-popup-open] { background: var(--bui-context-menu-open-bg); }` },
{ id: "menubar", name: "Menubar", needs: ["menu"], tokens: [
  size("height", 34, 20, 60), space("paddingX", "spacing.lg"), size("padding", 3, 0, 16), radius("radius", "shape.md"), color("bg", "color.background"), color("border", "color.borderSubtle"), color("text", "color.foreground"), color("activeBg", "color.muted"), color("activeText", "color.foreground"),
], css: `
.bui-menubar { display: inline-flex; gap: 2px; padding: var(--bui-menubar-padding); @edge; border-radius: var(--bui-menubar-radius); background: var(--bui-menubar-bg); }
.bui-menubar[data-orientation="vertical"] { flex-direction: column; }
.bui-menubar-trigger { min-height: var(--bui-menubar-height); margin: 0; padding: 0 var(--bui-menubar-padding-x); border: 0; border-radius: max(0px, calc(var(--bui-menubar-radius) - var(--bui-menubar-padding))); background: none; color: var(--bui-menubar-text); ${text} cursor: pointer; }
.bui-menubar-trigger:is(:hover, [data-popup-open]) { background: var(--bui-menubar-active-bg); color: var(--bui-menubar-active-text); }
.bui-menubar-trigger:focus-visible { outline: 2px solid var(--bui-color-focus); outline-offset: -2px; }
.bui-menubar-trigger[data-disabled] { opacity: 0.5; }` },
{ id: "navigation-menu", name: "Navigation menu", tokens: [
  size("height", 36, 20, 60), space("paddingX", "spacing.lg"), radius("radius", "shape.sm"), color("text", "color.foreground"), color("activeBg", "color.muted"), ...popup(), size("contentWidth", 260, 160, 720), color("linkDescription", "color.mutedForeground"), color("linkHover", "color.muted"),
], type: { fontWeight: 500 }, edge: { width: 0, border: "transparent" }, css: `
.bui-navigation-menu { color: var(--bui-navigation-menu-text); ${text} }
.bui-navigation-menu-list { display: flex; flex-wrap: wrap; gap: 2px; margin: 0; padding: 0; list-style: none; }
.bui-navigation-menu-trigger { box-sizing: border-box; display: inline-flex; align-items: center; gap: var(--bui-spacing-sm); min-height: var(--bui-navigation-menu-height); margin: 0; padding: 0 var(--bui-navigation-menu-padding-x); @edge; border-radius: var(--bui-navigation-menu-radius); background: none; color: inherit; font: inherit; letter-spacing: inherit; font-weight: @w; text-decoration: none; cursor: pointer; }
.bui-navigation-menu-trigger:is(:hover, [data-popup-open], [data-active]) { background: var(--bui-navigation-menu-active-bg); }
.bui-navigation-menu-trigger:focus-visible, .bui-navigation-menu-link:focus-visible { outline: 2px solid var(--bui-color-focus); outline-offset: -2px; }
.bui-navigation-menu[data-orientation="vertical"] .bui-navigation-menu-list, .bui-navigation-menu-list[data-orientation="vertical"], .bui-navigation-menu-list[aria-orientation="vertical"] { flex-direction: column; align-items: flex-start; }
.bui-navigation-menu-icon { display: flex; transition: transform 160ms; }
.bui-navigation-menu-icon[data-popup-open] { transform: rotate(180deg); }
.bui-navigation-menu-positioner { box-sizing: border-box; width: var(--positioner-width); height: var(--positioner-height); max-width: var(--available-width); }
.bui-navigation-menu-positioner::before { content: ""; position: absolute; inset: -8px 0 100%; }
.bui-navigation-menu-popup { box-sizing: border-box; width: var(--popup-width); height: var(--popup-height); @popup-edge; border-radius: var(--bui-navigation-menu-popup-radius); background: var(--bui-navigation-menu-popup-bg); color: var(--bui-navigation-menu-text); outline: 0; ${text} ${enter} }
.bui-navigation-menu-popup[data-starting-style], .bui-navigation-menu-popup[data-ending-style] { opacity: 0; transform: scale(0.97); }
.bui-navigation-menu-viewport { position: relative; width: 100%; height: 100%; overflow: hidden; }
.bui-navigation-menu-content { box-sizing: border-box; width: min(var(--bui-navigation-menu-content-width), calc(100vw - 32px)); padding: var(--bui-navigation-menu-popup-padding); }
.bui-navigation-menu-link { display: grid; padding: var(--bui-spacing-md); border-radius: var(--bui-navigation-menu-radius); color: inherit; text-decoration: none; }
.bui-navigation-menu-link:hover { background: var(--bui-navigation-menu-link-hover); }
.bui-navigation-menu-link-title { font-weight: 500; }
.bui-navigation-menu-link-description { color: var(--bui-navigation-menu-link-description); }` },
{ id: "collapsible", name: "Collapsible", tokens: [
  size("height", 40, 24, 64), space("paddingX", "spacing.lg"), radius("radius", "shape.sm"), color("bg", "color.muted"), color("hover", "color.primarySubtle"), color("text", "color.foreground"), color("contentText", "color.mutedForeground"), color("icon", "color.primary"),
], type: { fontWeight: 500 }, edge: { width: 0, border: "transparent" }, css: `
.bui-collapsible { ${text} }
.bui-collapsible-trigger { box-sizing: border-box; display: flex; align-items: center; justify-content: space-between; gap: var(--bui-spacing-md); width: 100%; min-height: var(--bui-collapsible-height); margin: 0; padding: 0 var(--bui-collapsible-padding-x); @edge; border-radius: var(--bui-collapsible-radius); background: var(--bui-collapsible-bg); color: var(--bui-collapsible-text); font: inherit; letter-spacing: inherit; font-weight: @w; text-align: start; cursor: pointer; }
.bui-collapsible-trigger:hover { background: var(--bui-collapsible-hover); }
.bui-collapsible-trigger:focus-visible { ${focusRing} }
.bui-collapsible-trigger[data-disabled] { opacity: 0.5; cursor: not-allowed; }
.bui-collapsible-icon { display: flex; color: var(--bui-collapsible-icon); transition: transform 160ms; }
.bui-collapsible-trigger[data-panel-open] .bui-collapsible-icon { transform: rotate(180deg); }
.bui-collapsible-panel { height: var(--collapsible-panel-height); overflow: hidden; color: var(--bui-collapsible-content-text); transition: height 160ms; }
.bui-collapsible-panel[data-starting-style], .bui-collapsible-panel[data-ending-style] { height: 0; }
.bui-collapsible-content { padding: var(--bui-spacing-md) var(--bui-collapsible-padding-x); }` },
{ id: "preview-card", name: "Preview card", tokens: [
  size("maxWidth", 280, 160, 560), size("padding", 16, 4, 48), radius("radius", "shape.md"), color("bg", "color.background"), color("text", "color.foreground"), color("description", "color.mutedForeground"), color("border", "color.borderSubtle"), color("link", "color.onPrimarySubtle"), weight("titleWeight", 600),
], edge: { shadow: "shadow.lg" }, css: `
.bui-preview-card-trigger { color: var(--bui-preview-card-link); text-underline-offset: 3px; }
.bui-preview-card-trigger:focus-visible { ${focusRing} }
.bui-preview-card-popup { box-sizing: border-box; display: grid; gap: var(--bui-spacing-sm); max-width: min(var(--bui-preview-card-max-width), var(--available-width)); padding: var(--bui-preview-card-padding); @edge; border-radius: var(--bui-preview-card-radius); background: var(--bui-preview-card-bg); color: var(--bui-preview-card-text); ${text} ${enter} }
.bui-preview-card-popup[data-starting-style], .bui-preview-card-popup[data-ending-style] { opacity: 0; transform: scale(0.97); }
.bui-preview-card-title { font-weight: var(--bui-preview-card-title-weight); }${arrowCss("preview-card")}
.bui-preview-card-description { color: var(--bui-preview-card-description); }` },
{ id: "toast", name: "Toast", needs: ["button"], tokens: [
  size("width", 340, 200, 600), size("padding", 14, 4, 40), size("gap", 12, 0, 40), radius("radius", "shape.md"), color("bg", "color.background"), color("text", "color.foreground"), color("description", "color.mutedForeground"), color("border", "color.borderSubtle"), color("closeHover", "color.muted"), weight("titleWeight", 600), color("success", "color.success"), color("error", "color.danger"),
], edge: { shadow: "shadow.lg" }, css: `
.bui-toast-viewport { position: fixed; right: 16px; bottom: 16px; z-index: 70; width: min(var(--bui-toast-width), calc(100vw - 32px)); }
.bui-toast { --bui-toast-scale: max(0, 1 - var(--toast-index) * 0.06); --bui-toast-stack: var(--toast-frontmost-height, var(--toast-height)); box-sizing: border-box; position: absolute; right: 0; bottom: 0; z-index: calc(1000 - var(--toast-index)); width: 100%; height: var(--bui-toast-stack); @edge; border-radius: var(--bui-toast-radius); background: var(--bui-toast-bg); color: var(--bui-toast-text); ${text} transform-origin: bottom center; user-select: none; transform: translateX(var(--toast-swipe-movement-x)) translateY(calc(var(--toast-swipe-movement-y) - var(--toast-index) * 10px)) scale(var(--bui-toast-scale)); transition: transform 300ms, opacity 300ms, height 150ms; }
.bui-toast::after { content: ""; position: absolute; top: 100%; left: 0; width: 100%; height: calc(var(--bui-toast-gap) + 1px); }
.bui-toast[data-expanded] { height: var(--toast-height); transform: translateX(var(--toast-swipe-movement-x)) translateY(calc(var(--toast-swipe-movement-y) - var(--toast-offset-y) - var(--toast-index) * var(--bui-toast-gap))); }
.bui-toast[data-swiping] { transition-duration: 0ms; }
.bui-toast[data-limited] { opacity: 0; }
.bui-toast[data-starting-style], .bui-toast[data-ending-style] { opacity: 0; transform: translateY(120%); }
.bui-toast[data-ending-style][data-swipe-direction="right"] { transform: translateX(120%); }
.bui-toast:focus-visible { ${focusRing} }
.bui-toast-content { box-sizing: border-box; display: flex; align-items: flex-start; gap: var(--bui-spacing-md); overflow: hidden; padding: var(--bui-toast-padding); transition: opacity 200ms; }
.bui-toast-content[data-behind] { opacity: 0; }
.bui-toast-content[data-expanded] { opacity: 1; }
.bui-toast-text { flex: 1; min-width: 0; }
.bui-toast-title { margin: 0; font-size: 1em; font-weight: var(--bui-toast-title-weight); }
.bui-toast-title[data-type="success"] { color: var(--bui-toast-success); }
.bui-toast-title[data-type="error"] { color: var(--bui-toast-error); }
.bui-toast-action { flex: none; min-height: 28px; margin: 0; padding: 0 var(--bui-spacing-md); border: 1px solid currentColor; border-radius: var(--bui-shape-sm); background: none; color: inherit; font: inherit; cursor: pointer; }
.bui-toast-action:hover { background: var(--bui-toast-close-hover); }
.bui-toast-description { margin: 2px 0 0; color: var(--bui-toast-description); }
.bui-toast-close { flex: none; width: 28px; height: 28px; margin: 0; padding: 0; border: 0; border-radius: var(--bui-shape-sm); background: none; color: inherit; font: inherit; font-size: 1.25em; line-height: 1; cursor: pointer; }
.bui-toast-close:hover { background: var(--bui-toast-close-hover); }
.bui-toast-close:focus-visible { ${focusRing} }` },
{ id: "avatar", name: "Avatar", tokens: [
  size("size", 40, 16, 128), radius("radius", "full"), color("bg", "color.primarySubtle"), color("text", "color.onPrimarySubtle"),
], type: { fontWeight: 500 }, edge: { width: 0, border: "transparent" }, css: `
.bui-avatar { display: inline-flex; align-items: center; justify-content: center; box-sizing: border-box; @edge; width: var(--bui-avatar-size); height: var(--bui-avatar-size); overflow: hidden; border-radius: var(--bui-avatar-radius); background: var(--bui-avatar-bg); color: var(--bui-avatar-text); ${text} line-height: 1; vertical-align: middle; user-select: none; }
.bui-avatar-image { width: 100%; height: 100%; object-fit: cover; }
.bui-avatar-fallback { display: flex; align-items: center; justify-content: center; width: 100%; height: 100%; }` },
{ id: "scroll-area", name: "Scroll area", tokens: [
  size("height", 132, 60, 600), size("padding", 12, 0, 48), radius("radius", "shape.md"), color("bg", "color.background"), color("border", "color.borderSubtle"), color("text", "color.foreground"), size("scrollbarSize", 8, 4, 20), color("thumb", "color.border"), color("thumbHover", "color.primary"),
], css: `
.bui-scroll-area { box-sizing: border-box; position: relative; height: var(--bui-scroll-area-height); overflow: hidden; @edge; border-radius: var(--bui-scroll-area-radius); background: var(--bui-scroll-area-bg); color: var(--bui-scroll-area-text); ${text} }
.bui-scroll-area-viewport { height: 100%; border-radius: inherit; }
.bui-scroll-area-viewport:focus-visible { outline: 2px solid var(--bui-color-focus); outline-offset: -2px; }
.bui-scroll-area-content { padding: var(--bui-scroll-area-padding); }
.bui-scroll-area-text { margin: 0 0 var(--bui-spacing-md); }
.bui-scroll-area-scrollbar { display: flex; justify-content: center; width: var(--bui-scroll-area-scrollbar-size); margin: 3px; }
.bui-scroll-area-scrollbar[data-orientation="horizontal"] { width: auto; height: var(--bui-scroll-area-scrollbar-size); }
.bui-scroll-area-viewport[data-fade] { mask-image: linear-gradient(to bottom, transparent, #000 min(28px, var(--scroll-area-overflow-y-start, 0px)), #000 calc(100% - min(28px, var(--scroll-area-overflow-y-end, 28px))), transparent); }
.bui-scroll-area-thumb[data-orientation="horizontal"] { width: auto; height: 100%; }
.bui-scroll-area-thumb { width: 100%; border-radius: 9999px; background: var(--bui-scroll-area-thumb); }
.bui-scroll-area-thumb:hover { background: var(--bui-scroll-area-thumb-hover); }` },
{ id: "separator", name: "Separator", tokens: [
  size("thickness", 1, 1, 8), radius("radius", "none"), shadow("shadow", "none"), space("spacing", "spacing.lg"), color("color", "color.border"),
], css: `
.bui-separator { flex: none; border-radius: var(--bui-separator-radius); box-shadow: var(--bui-separator-shadow); align-self: stretch; height: var(--bui-separator-thickness); margin: var(--bui-separator-spacing) 0; background: var(--bui-separator-color); }
.bui-separator[data-orientation="vertical"] { width: var(--bui-separator-thickness); height: auto; min-height: 1em; margin: 0 var(--bui-separator-spacing); }` },
{ id: "table", name: "Table", needs: ["checkbox", "input", "menu", "button"], library: "@tanstack/react-table", docs: ["https://tanstack.com/table/latest/docs", "TanStack Table docs"], wide: true, tokens: [
  size("rowHeight", 44, 24, 96), size("compactRowHeight", 32, 20, 72), space("cellPadding", "spacing.lg"), space("barGap", "spacing.md"), radius("radius", "shape.md"),
  color("bg", "color.background"), color("text", "color.foreground"), color("headerBg", "color.muted"), color("headerText", "color.mutedForeground"), weight("headerWeight", 500),
  size("rowBorderWidth", 1, 0, 6), color("rowBorder", "color.borderSubtle"), color("stripeBg", "color.muted"), color("hoverBg", "color.muted"), color("selectedBg", "color.primarySubtle"), color("footerBg", "color.muted"), color("mutedText", "color.mutedForeground"), color("sortIcon", "color.primary"),
], css: `
.bui-table-layout { display: grid; gap: var(--bui-table-bar-gap); min-width: 0; }
.bui-table-bar { display: flex; flex-wrap: wrap; align-items: center; justify-content: flex-end; gap: var(--bui-table-bar-gap); color: var(--bui-table-muted-text); ${text} }
.bui-table-bar > .bui-table-search { flex: 0 1 16rem; margin-inline-end: auto; }
.bui-table-bar > .bui-table-status:first-child { margin-inline-end: auto; }
.bui-table-box { box-sizing: border-box; max-width: 100%; overflow: auto; @edge; border-radius: var(--bui-table-radius); background: var(--bui-table-bg); }
.bui-table-box:focus-visible { ${focusRing} }
.bui-table { width: 100%; border-collapse: separate; border-spacing: 0; color: var(--bui-table-text); font-variant-numeric: tabular-nums; ${text} }
.bui-table :is(th, td) { box-sizing: border-box; height: var(--bui-table-row-height); padding: 0 var(--bui-table-cell-padding); border: 0 solid var(--bui-table-row-border); border-top-width: var(--bui-table-row-border-width); background: var(--bui-table-bg); font-weight: inherit; text-align: start; vertical-align: middle; }
.bui-table thead th { border-top-width: 0; border-bottom-width: var(--bui-table-row-border-width); background: var(--bui-table-header-bg); color: var(--bui-table-header-text); font-weight: var(--bui-table-header-weight); white-space: nowrap; }
.bui-table :is(thead + tbody, tbody:first-of-type) > tr:first-child > * { border-top-width: 0; }
.bui-table tfoot > tr > * { background: var(--bui-table-footer-bg); font-weight: var(--bui-table-header-weight); }
.bui-table :is(th, td)[data-align="end"] { text-align: end; }
.bui-table :is(th, td)[data-fit] { width: 1px; padding-inline-end: 0; white-space: nowrap; }
.bui-table tr > [data-fit]:last-child { padding-inline-end: var(--bui-table-cell-padding); }
.bui-table[data-striped] tbody > tr:nth-child(even) > * { background: var(--bui-table-stripe-bg); }
.bui-table tbody > tr:hover > :not(.bui-table-empty, .bui-table-detail) { background: var(--bui-table-hover-bg); }
.bui-table tbody > tr[data-selected] > * { background: var(--bui-table-selected-bg); }
.bui-table[data-density="compact"] :is(th, td) { height: var(--bui-table-compact-row-height); }
.bui-table[data-lines="both"] :is(th, td):not(:first-child) { border-inline-start-width: var(--bui-table-row-border-width); }
.bui-table[data-sticky="header"] thead th { position: sticky; top: 0; z-index: 1; }
.bui-table[data-sticky="column"] tr > :first-child { position: sticky; inset-inline-start: 0; z-index: 1; border-inline-end-width: var(--bui-table-row-border-width); }
.bui-table-caption { padding: var(--bui-spacing-md) var(--bui-table-cell-padding); caption-side: bottom; color: var(--bui-table-muted-text); text-align: start; }
.bui-table .bui-table-empty { height: calc(var(--bui-table-row-height) * 2); color: var(--bui-table-muted-text); text-align: center; }
.bui-table .bui-table-detail { background: var(--bui-table-stripe-bg); color: var(--bui-table-muted-text); }
.bui-table-sort { display: inline-flex; align-items: center; gap: var(--bui-spacing-sm); min-height: 28px; margin: 0; padding: 0; border: 0; border-radius: var(--bui-shape-sm); background: none; color: inherit; font: inherit; letter-spacing: inherit; cursor: pointer; }
.bui-table-sort:is(:hover, [data-sorted]) { color: var(--bui-table-text); }
.bui-table-sort-icon { color: var(--bui-table-sort-icon); }
.bui-table-sort-icon path { opacity: 0.35; }
.bui-table-sort[data-sorted="asc"] [data-part="up"], .bui-table-sort[data-sorted="desc"] [data-part="down"] { opacity: 1; }
.bui-table-icon { display: inline-flex; align-items: center; justify-content: center; width: 28px; height: 28px; margin: 0; padding: 0; border: 0; border-radius: var(--bui-shape-sm); background: none; color: inherit; font: inherit; cursor: pointer; }
.bui-table-icon:is(:hover, [data-popup-open]) { background: var(--bui-color-border-subtle); }
.bui-table-icon svg { transition: transform 140ms; }
.bui-table-icon[aria-expanded="true"] svg { transform: rotate(90deg); }
.bui-table-sort:focus-visible, .bui-table-icon:focus-visible { outline: 2px solid var(--bui-color-focus); outline-offset: 1px; }
.bui-table-skeleton { display: block; width: 70%; height: 0.75em; border-radius: var(--bui-shape-sm); background: var(--bui-table-row-border); animation: bui-table-pulse 1.2s ease-in-out infinite alternate; }
@keyframes bui-table-pulse { to { opacity: 0.4; } }
.bui-table-hidden { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }` },
];
const kebabKey = (id: string, key: string) => `--bui-${id}-${kebab(key)}`;
/** Expand the shorthands of a component's CSS and add the tokens they read. */
function finish(c: Component) {
  const have = (key: string) => c.tokens.some((t) => t.key === key), add = (t: Token) => { if (!have(t.key)) c.tokens.push(t); };
  if (/@text|@w/.test(c.css)) {
    const y = c.type ?? {};
    add({ key: "fontFamily", type: "font", def: "typography.fontFamily" });
    add({ key: "fontSize", type: "fontSize", def: y.fontSize ?? "text.sm", min: 8, max: 64, step: 0.5 });
    add(weight("fontWeight", y.fontWeight ?? "typography.fontWeight"));
    add({ key: "lineHeight", type: "leading", def: "typography.lineHeight", min: 0.8, max: 3, step: 0.05, unit: "" });
    add({ key: "letterSpacing", type: "tracking", def: "typography.letterSpacing", min: -5, max: 10, step: 0.1 });
  }
  const v = (key: string) => `var(${kebabKey(c.id, key)})`;
  c.css = c.css.replace(/@(popup-)?edge;/g, (_, popup?: string) => {
    const e: Edge = popup ? { border: "color.borderSubtle", shadow: "shadow.lg" } : c.edge ?? {}, k = (s: string) => (popup ? "popup" + cap(s) : s);
    add(size(k("borderWidth"), e.width ?? 1, 0, 12)); add({ key: k("borderStyle"), type: "line", def: e.line ?? "solid" });
    add(color(k("border"), e.border ?? "color.borderSubtle")); add({ key: k("shadow"), type: "shadow", def: e.shadow ?? "none" });
    return `border: ${v(k("borderWidth"))} ${v(k("borderStyle"))} ${v(k("border"))}; box-shadow: ${v(k("shadow"))};`;
  }).replaceAll("@text;", `font-family: ${v("fontFamily")}; font-size: ${v("fontSize")}; font-weight: ${v("fontWeight")}; line-height: ${v("lineHeight")}; letter-spacing: ${v("letterSpacing")};`)
    .replaceAll("@w", v("fontWeight"));
  return c;
}
/** Which property panel a token belongs to. */
export const sections = ["Typography", "Spacing", "Corners", "Border", "Shadow", "Size", "Color"];
export function section({ key, type }: Token) {
  if (["font", "fontSize", "weight", "leading", "tracking"].includes(type)) return "Typography";
  if (type === "shadow") return "Shadow";
  if (type === "radius") return "Corners";
  if (type === "line" || /border/i.test(key)) return "Border";
  if (type === "space" || /padding|gap|indent/i.test(key)) return "Spacing";
  return type === "color" ? "Color" : "Size";
}

/* Catalog groups, in display order. Every eligible family of @base-ui/react 1.8 is listed once, and the last group holds what it lacks. */
export const groups: [string, string[]][] = [
  ["Actions", ["button", "toggle", "toggle-group", "toolbar"]],
  ["Forms", ["input", "field", "fieldset", "form", "number-field", "otp-field", "checkbox", "checkbox-group", "radio-group", "switch", "slider"]],
  ["Pickers and menus", ["select", "combobox", "autocomplete", "menu", "context-menu", "menubar"]],
  ["Overlays", ["dialog", "alert-dialog", "drawer", "popover", "preview-card", "tooltip", "toast"]],
  ["Navigation", ["tabs", "navigation-menu", "accordion", "collapsible"]],
  ["Display", ["avatar", "progress", "meter", "scroll-area", "separator"]],
  // Not in Base UI: native markup, with a headless library for behavior where one is needed.
  ["Beyond Base UI", ["table"]],
];
{
  const order = groups.flatMap(([, ids]) => ids);
  list.forEach(finish);
  list.sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));
}
export const byId = new Map(list.map((c) => [c.id, c]));
