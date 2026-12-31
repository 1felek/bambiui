/**
 * The design document, its validation and the output writers. The one-line design code and
 * bambiui.json made here are the input of the CLI, so both must stay readable across versions.
 */
import { colorTokenKeys, contrastRatio, deriveRoleColors, generatePalette, mixColors } from "./foundation/color-engine.ts";
import { createFoundation, fontFamilyCss, validateFoundation, type FoundationDocument } from "./foundation/schema.ts";
import { byId, cap, derived, families, forcedColors, foundationPairs, kebab, list, modes, refs, roles, semantic, shadowLimits, shadows, stops, textSteps, variable, type Shadow, type Token, type TokenType, type TokenValue } from "./catalog.ts";

export * from "./catalog.ts";
export { contrastRatio };

/* ---------- design document ---------- */
export const format = "bambiui.design", version = 1;
type Mutable<T> = { -readonly [K in keyof T]: T[K] extends object ? Mutable<T[K]> : T[K] };
export type Foundation = Mutable<FoundationDocument>;
export type Design = { foundation: Foundation; components: Record<string, Record<string, TokenValue>>; include: string[] };
export type Mode = (typeof modes)[number];
export type Resolved = Record<Mode, Record<string, string>>;
export type FileKind = "css" | "tokens" | "tailwind" | "json" | "dtcg";
const draft = (f: FoundationDocument): Foundation => JSON.parse(JSON.stringify(f));
const createFoundationDraft = () => draft(createFoundation());
// Without a prototype, so a font named "constructor" finds nothing here.
const fontCssOf: Record<string, string> = Object.assign(Object.create(null), fontFamilyCss);
export const create = (): Design => ({ foundation: createFoundationDraft(), components: {}, include: list.map((c) => c.id) });
const isHex = (v: unknown): v is string => typeof v === "string" && /^#[0-9a-f]{6}$/i.test(v);
const plain = (v: unknown): v is Record<string, unknown> => v !== null && typeof v === "object" && !Array.isArray(v);

// A list of font names. Letters, digits, spaces, commas and hyphens only, so a value can never leave its declaration.
export const fontList = /^[A-Za-z][A-Za-z0-9 ,-]{0,119}$/;
const generic = ["serif", "sans-serif", "monospace", "system-ui", "ui-monospace", "ui-serif", "ui-sans-serif", "cursive"];
const isNumber = (v: unknown, min: number, max: number): v is number => typeof v === "number" && v >= min && v <= max;

function checkToken(id: string, token: Token, v: unknown): TokenValue {
  const where = `components.${id}.${token.key}`;
  if (token.type !== "size" && typeof v === "string" && refs[token.type].includes(v)) return v;
  if (token.type === "color") {
    if (isHex(v)) return v.toLowerCase();
    throw new TypeError(`${where}: expected a color reference or #rrggbb`);
  }
  if (token.type === "font") {
    if (typeof v === "string" && fontList.test(v)) return v;
    throw new TypeError(`${where}: expected a list of font names`);
  }
  if (token.type === "shadow") {
    const keys = ["x", "y", "blur", "spread", "color", "opacity"];
    if (plain(v) && Object.keys(v).length === keys.length && isHex(v.color) && Object.entries(shadowLimits).every(([k, [min, max]]) => isNumber(v[k], min, max))) return Object.fromEntries(keys.map((k) => [k, v[k]])) as Shadow;
    throw new TypeError(`${where}: expected a shadow reference or x, y, blur, spread, color and opacity`);
  }
  const min = token.min ?? 0;
  if (token.type !== "line" && isNumber(v, min, token.max ?? Infinity)) return v;
  throw new TypeError(`${where}: expected ${token.type === "size" ? "" : "a reference or "}a number from ${min} to ${token.max}`);
}

// Names used by the first 16-component version of the studio.
const movedToInput = ["height", "paddingX", "radius", "bg", "text", "placeholder", "border", "borderFocus", "invalid"];
const rename = (id: string, key = "") => (id === "radio" ? "radio-group" : id === "field" && movedToInput.includes(key) && !byId.get("field")!.tokens.some((t) => t.key === key) ? "input" : id);

const domains = ["color", "spacing", "shape", "typography"] as const;

/** Validate untrusted JSON; accepts a design document or a bare bambiui.foundation v1. */
export function normalize(input: unknown): Design {
  if (!plain(input)) throw new TypeError("expected a design object");
  if (input.format === "bambiui.foundation") return { ...create(), foundation: draft(validateFoundation(input)) };
  if (input.format !== undefined && input.format !== format) throw new TypeError(`unknown format, expected ${format}`);
  if (input.version !== undefined && input.version !== version) throw new TypeError(`unsupported version, expected ${version}`);
  const out = create();
  out.foundation = draft(validateFoundation(input.foundation));
  if (input.components !== undefined && !plain(input.components)) throw new TypeError("components: expected an object");
  for (const [name, values] of Object.entries(input.components ?? {})) {
    if (!plain(values)) throw new TypeError(`components.${name}: expected an object`);
    for (const [key, v] of Object.entries(values)) {
      const id = rename(name, key), c = byId.get(id);
      if (!c) throw new TypeError(`components.${name}: unknown component`);
      const token = c.tokens.find((t) => t.key === key);
      if (!token) throw new TypeError(`components.${id}.${key}: unknown token`);
      (out.components[id] ??= {})[key] = checkToken(id, token, v);
    }
  }
  if (input.include !== undefined) {
    if (!Array.isArray(input.include)) throw new TypeError("include: expected a list");
    const ids = input.include.map((id: unknown) => rename(String(id)));
    if (ids.some((id) => !byId.has(id))) throw new TypeError("include: unknown component");
    out.include = list.map((c) => c.id).filter((id) => ids.includes(id));
  }
  return out;
}

/* ---------- changes, as an agent sends them ---------- */
const show = (v: unknown) => (typeof v === "string" ? v : JSON.stringify(v));
/**
 * Applies changes shaped like the design: `{ foundation: { shape: { md: 8 } }, components: { button: { radius: "full", bg: null } }, include: [...] }`.
 * Null goes back to the default; for a color override that is the generated color, for a whole component all of its tokens.
 * What is not named stays. Every problem is reported at once, and then nothing is changed.
 */
export function patch(design: Design, input: unknown): { design: Design; changed: string[] } {
  const next = structuredClone(design), base = create(), problems: string[] = [], changed: string[] = [];
  const attempt = (task: () => void) => { try { task(); } catch (error) { problems.push((error as Error).message); } };
  const entries = (v: unknown, where: string) => { if (plain(v)) return Object.entries(v); problems.push(`${where}: expected an object`); return []; };
  const note = (where: string, before: unknown, after: unknown) => { if (JSON.stringify(before) !== JSON.stringify(after)) changed.push(`${where}: ${show(before)} → ${show(after)}`); };

  /** Sets one foundation value and lets the foundation's own validation judge it. */
  const foundation = (path: string[], v: unknown, fallback: unknown) => attempt(() => {
    const draftOf = structuredClone(next.foundation), key = path.at(-1)!;
    const parent = (f: Foundation) => path.slice(0, -1).reduce((o, k) => o[k] as Record<string, unknown>, f as unknown as Record<string, unknown>);
    const target = parent(draftOf), before = target[key];
    if (v !== null) target[key] = v; else if (fallback === undefined) delete target[key]; else target[key] = fallback;
    next.foundation = draft(validateFoundation(draftOf));
    note(path.join("."), before ?? "generated", parent(next.foundation)[key] ?? "generated");
  });

  for (const [part, value] of entries(input, "changes")) {
    if (part === "foundation") for (const [domain, values] of entries(value, part)) {
      if (!(domains as readonly string[]).includes(domain)) { problems.push(`foundation.${domain}: unknown field, expected ${domains.join(", ")}`); continue; }
      for (const [key, v] of entries(values, `foundation.${domain}`)) {
        if (domain !== "color" || key !== "overrides" || v === null) { foundation([domain, key], v, (base.foundation[domain as "color"] as Record<string, unknown>)[key]); continue; }
        for (const [mode, colors] of entries(v, "foundation.color.overrides")) {
          if (!(modes as readonly string[]).includes(mode)) { problems.push(`foundation.color.overrides.${mode}: expected light or dark`); continue; }
          if (colors === null) { foundation(["color", "overrides", mode], null, {}); continue; }
          for (const [name, hex] of entries(colors, `foundation.color.overrides.${mode}`)) foundation(["color", "overrides", mode, name], hex, undefined);
        }
      }
    }
    else if (part === "components") for (const [id, values] of entries(value, part)) {
      const c = byId.get(id);
      if (!c) { problems.push(`components.${id}: unknown component`); continue; }
      const own = { ...next.components[id] };
      for (const [key, v] of values === null ? Object.keys(own).map((k) => [k, null] as const) : entries(values, `components.${id}`)) {
        const token = c.tokens.find((t) => t.key === key);
        if (!token) { problems.push(`components.${id}.${key}: unknown token, ${id} has ${c.tokens.map((t) => t.key).join(", ")}`); continue; }
        attempt(() => {
          const before = own[key] ?? token.def;
          if (v === null) delete own[key]; else own[key] = checkToken(id, token, v);
          note(`${id}.${key}`, before, own[key] ?? token.def);
        });
      }
      if (Object.keys(own).length) next.components[id] = own; else delete next.components[id];
    }
    else if (part === "include") {
      const ids = value === null ? base.include : value;
      if (!Array.isArray(ids)) { problems.push("include: expected a list of component ids, or null for all"); continue; }
      const unknown = ids.filter((id) => !byId.has(id));
      if (unknown.length) { problems.push(`include: unknown component ${unknown.join(", ")}`); continue; }
      const before = next.include;
      next.include = base.include.filter((id) => ids.includes(id));
      note("include", before, next.include);
    }
    else problems.push(`${part}: unknown field, expected foundation, components or include`);
  }
  if (problems.length) throw new TypeError(problems.join("\n"));
  return { design: next, changed };
}

/* ---------- resolving ---------- */
export function resolve(design: Design): Resolved {
  const { color: { source, overrides } } = design.foundation, palette = generatePalette(source), out = { light: {}, dark: {} } as Resolved;
  for (const mode of modes) {
    const t: Record<string, string> = { ...palette[mode].tokens, ...overrides[mode] }, m = out[mode];
    for (const k of colorTokenKeys) m["color." + k] = t[k];
    for (const r of roles) {
      const d = deriveRoleColors(t[r], t["on" + cap(r)], t.background, mode, t.muted);
      m[`color.${r}Hover`] = d.hover; m[`color.${r}Active`] = d.active;
      m[`color.${r}Subtle`] = d.subtle; m[`color.on${cap(r)}Subtle`] = d.onSubtle;
      if (r === "primary") m["color.focus"] = d.focus;
    }
    m["color.borderSubtle"] = mixColors(t.border, t.background, 0.35);
    for (const f of families) stops.forEach((s, i) => (m[`colorScale.${f}.${s}`] = (palette.scales as Record<string, readonly string[]>)[f][i]));
  }
  return out;
}
export const value = (design: Design, id: string, key: string): TokenValue => design.components[id]?.[key] ?? byId.get(id)!.tokens.find((t) => t.key === key)!.def;

/** The literal a reference stands for, used when a token is switched to a custom value. */
export function literal(design: Design, v: TokenValue, mode: Mode, type: TokenType): TokenValue {
  const f = design.foundation;
  if (type === "shadow") return typeof v === "object" ? v : { ...shadows[v === "none" ? "sm" : String(v).split(".")[1]] };
  if (type === "font") return refs.font.includes(String(v)) ? fontCssOf[v === "typography.fontFamily" ? f.typography.fontFamily : String(v)] : v;
  if (typeof v !== "string" || isHex(v as unknown)) return v;
  if (v === "transparent") return resolve(design)[mode]["color.background"];
  if (v === "none") return 0;
  if (v === "full") return 64;
  const [domain, key] = v.split(".");
  if (domain === "text") return Math.round(f.typography.fontSize * textSteps[key as keyof typeof textSteps] * 2) / 2;
  return domain === "spacing" || domain === "shape" || domain === "typography" ? (f[domain] as Record<string, string | number>)[key] : resolve(design)[mode][v];
}
export const shadowCss = (s: Shadow) => `${s.x}px ${s.y}px ${s.blur}px ${s.spread}px rgb(${[1, 3, 5].map((i) => parseInt(s.color.slice(i, i + 2), 16)).join(" ")} / ${s.opacity}%)`;
const fontCss = (v: string) => v.split(",").map((n) => n.trim()).filter(Boolean).map((n) => (generic.includes(n) ? n : `"${n}"`)).join(", ");
function tokenCss(token: Token, v: TokenValue): string {
  if (typeof v === "number") return `${v}${token.unit ?? "px"}`;
  if (token.type === "shadow") return v === "none" ? "none" : typeof v === "object" ? shadowCss(v) : `var(${variable(v)})`;
  if (typeof v === "object") throw new TypeError(`${token.key}: unexpected shadow`);
  if (token.type === "font") return v === "typography.fontFamily" ? `var(${variable(v)})` : fontCssOf[v] ?? fontCss(v);
  if (token.type === "line" || v === "transparent") return v;
  return v === "none" ? "0px" : v === "full" ? "9999px" : isHex(v) ? v : `var(${variable(v)})`;
}
function shared({ spacing, shape, typography: y }: Foundation): [string, string][] {
  const px = (o: Record<string, number>, name: string) => Object.entries(o).map(([k, v]): [string, string] => [`${name}.${k}`, `${v}px`]);
  return [...px(spacing, "spacing"), ...px(shape, "shape"), ["typography.fontFamily", fontCssOf[y.fontFamily]], ["typography.fontSize", `${y.fontSize}px`],
    ["typography.fontWeight", String(y.fontWeight)], ["typography.lineHeight", String(y.lineHeight)], ["typography.letterSpacing", `${y.letterSpacing}px`],
    ...Object.entries(textSteps).map(([k, n]): [string, string] => [`text.${k}`, `${+(y.fontSize * n).toFixed(3)}px`]), ...Object.entries(shadows).map(([k, v]): [string, string] => [`shadow.${k}`, shadowCss(v)])];
}
// Some examples are built on another family (a menu opens from a bui-button), so they bring it along.
export function included(design: Design) {
  const ids = new Set<string>();
  const add = (id: string) => { if (!ids.has(id)) { ids.add(id); byId.get(id)!.needs?.forEach(add); } };
  design.include.forEach(add);
  return list.filter((c) => ids.has(c.id));
}

/* ---------- contrast ---------- */
/** What text, and graphics such as icons and marks, should reach. Large text gets no lower limit. */
const least = { text: 4.5, graphic: 3 };
/** The same in words, for the studio's panel and the agent's answers. */
export const contrastGoals = `Text should reach at least ${least.text}:1, graphics and icons ${least.graphic}:1.`;
/** `text` and `fill` are names: a token of a component such as `toast.error`, or the reference it stands for while it is unchanged. */
export type Contrast = { text: string; fill: string; colors: [string, string]; ratio: number; low: boolean };
/** Text and icons on what is really behind them in one mode: the foundation's own pairs without an id, or those of a component. The pairs come from the catalog. */
export function contrasts(design: Design, colors: Record<string, string>, id?: string): Contrast[] {
  const c = id ? byId.get(id)! : undefined, found = new Map<string, Contrast>();
  /** What a name in a pair stands for: `bg`, `input.bg`, `color.muted` or `page`. */
  const read = (name: string) => {
    if (name === "page") name = "color.background";
    if (name.startsWith("color.")) return { name, v: name, own: false };
    const [key, owner = id!] = name.split(".").reverse(), v = String(value(design, owner, key));
    return { name: `${owner}.${key}`, v, own: design.components[owner]?.[key] !== undefined };
  };
  for (const [pairs, goal] of [[c ? c.pairs ?? [] : foundationPairs, least.text], [c?.icons ?? [], least.graphic]] as const) for (const pair of pairs) {
    const [text, ...fills] = pair.split(/ on | over /).map(read), fill = fills.find(({ v }) => v !== "transparent") ?? read("page");
    if (text.v === "transparent") continue; // hidden on purpose
    const label = ({ name, v }: typeof text) => (text.own || fill.own ? name : v), hex: [string, string] = [colors[text.v] ?? text.v, colors[fill.v] ?? fill.v], ratio = contrastRatio(...hex);
    const key = `${label(text)} on ${label(fill)}`;
    if (!found.has(key)) found.set(key, { text: label(text), fill: label(fill), colors: hex, ratio, low: ratio < goal });
  }
  return [...found.values()];
}
/** Everything too low in the exported parts of a design, each pair once per mode. */
export function lowContrasts(design: Design): (Contrast & { mode: Mode })[] {
  const R = resolve(design);
  return modes.flatMap((mode) => {
    const low = [undefined, ...included(design).map((c) => c.id)].flatMap((id) => contrasts(design, R[mode], id)).filter((pair) => pair.low);
    return [...new Map(low.map((pair) => [`${pair.text} on ${pair.fill}`, { ...pair, mode }])).values()];
  });
}
/** Rounded down, so 4.499 does not read as 4.5. */
export const ratioText = (ratio: number) => (Math.floor(ratio * 100) / 100).toFixed(2);

/* ---------- writers ---------- */
function tokensCss(design: Design) {
  const R = resolve(design), lines = (pairs: [string, string][]) => pairs.map(([k, v]) => `  ${k}: ${v};`).join("\n");
  const block = (mode: Mode) => `${mode === "light" ? ":root, " : ""}[data-bui-mode="${mode}"] {\n  color-scheme: ${mode};\n${lines([...Object.entries(R[mode]), ...shared(design.foundation)].map(([k, v]): [string, string] => [variable(k), v]))}\n}`;
  const own = included(design).map((c) => `  /* ${c.name} */\n${lines(c.tokens.map((t): [string, string] => [`--bui-${c.id}-${kebab(t.key)}`, tokenCss(t, value(design, c.id, t.key))]))}`).join("\n");
  // Component tokens repeat at each mode boundary so nested light and dark areas resolve their own colors.
  return `/* bambiui tokens for @base-ui/react */\n${modes.map(block).join("\n\n")}\n${own ? `\n:root, [data-bui-mode] {\n${own}\n}\n` : ""}`;
}
const positioned = new Set(["select", "combobox", "autocomplete", "menu", "popover", "preview-card", "tooltip", "navigation-menu"]);
function css(design: Design) {
  const parts = included(design);
  const positioner = parts.some((c) => positioned.has(c.id)) ? "\n.bui-positioner { z-index: 60; }\n" : "";
  const motion = parts.length ? `${forcedColors(parts)}\n@media (prefers-reduced-motion: reduce) {\n  [class^="bui-"], [class*=" bui-"], .bui-table-icon svg { transition: none !important; animation: none !important; }\n}\n` : "";
  return `${tokensCss(design)}${positioner}${parts.map((c) => `\n/* ${c.name} */\n${c.css.trim()}\n`).join("")}${motion}`;
}
/**
 * Matches where the nearest data-bui-mode is dark. A selector cannot ask for the nearest one, so each step takes back the one before:
 * inside dark, but not in a light part of it, unless in a dark part of that, but not in a light part of that. It ends on light:
 * past these four levels a dark: style can be missing in a dark part, but never shows in a light one.
 * All of it is in :where(), so utilities keep the specificity of one class.
 */
function darkVariant() {
  const inside = (...path: Mode[]) => { const parts = path.map((m) => `[data-bui-mode="${m}"]`).join(" "); return `:is(${parts}, ${parts} *)`; };
  return `&:where(${inside("dark")}:not(${inside("dark", "light")}:not(${inside("dark", "light", "dark")}:not(${inside("dark", "light", "dark", "light")}))))`;
}
function tailwind() {
  const colors = [...semantic, ...derived].map((r) => `  --color-${kebab(r.slice(6))}: var(${variable(r)});`);
  return `/* Tailwind v4. Import after tailwindcss and bambiui.css. */
/* dark: applies where the nearest data-bui-mode is dark, down to a dark part in a light part of a dark one. It never applies where the nearest is light. */
@custom-variant dark (${darkVariant()});

@theme inline {
${colors.join("\n")}
  --radius-sm: var(--bui-shape-sm);
  --radius-md: var(--bui-shape-md);
  --radius-lg: var(--bui-shape-lg);
  --spacing-bui-sm: var(--bui-spacing-sm);
  --spacing-bui-md: var(--bui-spacing-md);
  --spacing-bui-lg: var(--bui-spacing-lg);
  --shadow-sm: var(--bui-shadow-sm);
  --shadow-md: var(--bui-shadow-md);
  --shadow-lg: var(--bui-shadow-lg);
  --shadow-xl: var(--bui-shadow-xl);
  --font-sans: var(--bui-typography-font-family);
}
`;
}
const pack = (design: Design) => ({ format, version, foundation: design.foundation, components: design.components, include: design.include });
type Dtcg = { $type: string; $value: unknown };
function dtcg(design: Design) {
  const R = resolve(design), y = design.foundation.typography, dim = (v: number) => ({ $type: "dimension", $value: { value: v, unit: "px" } }), num = (v: number): Dtcg => ({ $type: "number", $value: v });
  const col = (hex: string) => ({ $type: "color", $value: { colorSpace: "srgb", components: [1, 3, 5].map((i) => +(parseInt(hex.slice(i, i + 2), 16) / 255).toFixed(4)), hex } });
  const shade = (s: Shadow): Dtcg => ({ $type: "shadow", $value: { color: { ...col(s.color).$value, alpha: s.opacity / 100 }, offsetX: dim(s.x).$value, offsetY: dim(s.y).$value, blur: dim(s.blur).$value, spread: dim(s.spread).$value } });
  const sizes = (o: Record<string, number>) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, dim(v)]));
  const mode = (m: Mode) => {
    const out: { color: Record<string, Dtcg>; colorScale: Record<string, Record<string, Dtcg>>; component: Record<string, Record<string, Dtcg>> } = { color: {}, colorScale: {}, component: {} };
    for (const [ref, hex] of Object.entries(R[m])) { const [d, a, b] = ref.split("."); if (b) (out.colorScale[a] ??= {})[b] = col(hex); else out[d as "color"][a] = col(hex); }
    for (const c of included(design)) out.component[c.id] = Object.fromEntries(c.tokens.map((t): [string, Dtcg] => {
      const v = value(design, c.id, t.key), alias = (type: string): Dtcg => ({ $type: type, $value: `{${v}}` });
      if (t.type === "color") return [t.key, v === "transparent" ? { $type: "color", $value: { colorSpace: "srgb", components: [0, 0, 0], alpha: 0 } } : isHex(v) ? col(v) : { $type: "color", $value: `{${m}.${v}}` }];
      if (t.type === "font") return [t.key, v === "typography.fontFamily" ? alias("fontFamily") : { $type: "fontFamily", $value: (fontCssOf[String(v)] ?? String(v)).split(",").map((n) => n.trim()) }];
      if (t.type === "shadow") return [t.key, v === "none" ? shade({ ...shadows.sm, blur: 0, y: 0, opacity: 0 }) : typeof v === "object" ? shade(v) : alias("shadow")];
      if (t.type === "line") return [t.key, { $type: "strokeStyle", $value: v }];
      if (typeof v === "number") return [t.key, t.type === "weight" ? { $type: "fontWeight", $value: v } : t.unit === "" ? num(v) : t.unit === "%" ? num(v / 100) : t.unit === "ms" ? { $type: "duration", $value: { value: v, unit: "ms" } } : dim(v)];
      if (t.type === "weight") return [t.key, alias("fontWeight")];
      if (t.type === "leading") return [t.key, alias("number")];
      return [t.key, v === "none" ? dim(0) : v === "full" ? dim(9999) : alias("dimension")];
    }));
    return out;
  };
  return { spacing: sizes(design.foundation.spacing), shape: sizes(design.foundation.shape),
    text: Object.fromEntries(Object.entries(textSteps).map(([k, n]) => [k, dim(+(y.fontSize * n).toFixed(3))])), shadow: Object.fromEntries(Object.entries(shadows).map(([k, v]) => [k, shade(v)])),
    typography: { fontFamily: { $type: "fontFamily", $value: fontCssOf[y.fontFamily].split(", ") }, fontSize: dim(y.fontSize), fontWeight: { $type: "fontWeight", $value: y.fontWeight }, lineHeight: num(y.lineHeight), letterSpacing: dim(y.letterSpacing) },
    light: mode("light"), dark: mode("dark") };
}
/** Output files, written when read. */
export const files = (design: Design): Record<FileKind, string> => ({
  get css() { return css(design); }, get tokens() { return tokensCss(design); }, get tailwind() { return tailwind(); },
  get json() { return JSON.stringify(pack(design), null, 2) + "\n"; }, get dtcg() { return JSON.stringify(dtcg(design), null, 2) + "\n"; },
});
/* ---------- one-line design code: "bui1_" + base64url of what differs from the defaults ---------- */
export function encode(design: Design) {
  const base = createFoundation(), f: Record<string, Record<string, unknown>> = {}, d: { f: typeof f; c?: Design["components"]; i?: string[] } = { f };
  for (const k of domains) for (const [n, v] of Object.entries(design.foundation[k])) {
    if (JSON.stringify(v) !== JSON.stringify((base[k] as Record<string, unknown>)[n])) (f[k] ??= {})[n] = v;
  }
  if (Object.keys(design.components).length) d.c = design.components;
  if (design.include.length !== list.length) d.i = design.include;
  return "bui1_" + btoa(JSON.stringify(d)).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
}
/** How many characters `decode` reads: over twice the largest design there can be, in any usual formatting. CLI 0.6.0 and earlier read 50,000. */
const limit = 200_000;
export function decode(code: string): Design {
  const input = code.trim();
  if (input.length > limit) throw new TypeError(`too long, with ${input.length.toLocaleString("en-US")} characters of at most ${limit.toLocaleString("en-US")}`);
  if (!input.startsWith("bui1_")) {
    let parsed;
    try { parsed = JSON.parse(input); } catch { throw new TypeError("expected a bui1_ code or JSON"); }
    if (!plain(parsed) || !parsed.format) throw new TypeError(`missing format, expected ${format}`);
    return normalize(parsed);
  }
  let d;
  try { d = JSON.parse(atob(input.slice(5).replaceAll("-", "+").replaceAll("_", "/"))); } catch { throw new TypeError("the code is damaged or incomplete"); }
  if (!plain(d) || !plain(d.f)) throw new TypeError("the code is damaged or incomplete");
  // Everything in the code goes on to the validation, so what this version does not know is refused by name, not lost.
  const base: Record<string, unknown> = createFoundationDraft(), given = Object.entries(d.f).map(([k, v]) => [k, plain(v) && Object.hasOwn(base, k) ? { ...(base[k] as object), ...v } : v]);
  return normalize({ foundation: { ...base, ...Object.fromEntries(given) }, components: d.c, include: d.i });
}
