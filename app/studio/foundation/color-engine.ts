import { contrastRatio, gamutMappedTone as tone, mixColors, normalizeHex as normalize, oklchFamily as family, type OklchFamily as Family } from "./color-math.ts";

export { contrastRatio, mixColors } from "./color-math.ts";

export type PaletteMode = "light" | "dark";
export const colorScaleStops = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 1000] as const;
export type ColorScaleStop = (typeof colorScaleStops)[number];
export const colorScaleRoles = Object.freeze(["neutral", "primary", "secondary", "success", "warning", "danger", "info"] as const);
export type ColorScaleRole = (typeof colorScaleRoles)[number];
export const paletteRoles = ["primary", "secondary", "success", "warning", "danger", "info"] as const;
export type PaletteRole = (typeof paletteRoles)[number];
export const colorTokenKeys = Object.freeze([
  "background", "foreground", "muted", "mutedForeground", "border",
  "primary", "onPrimary", "secondary", "onSecondary", "success", "onSuccess",
  "warning", "onWarning", "danger", "onDanger", "info", "onInfo",
] as const);
export type ColorTokenKey = (typeof colorTokenKeys)[number];
export type ColorTokens = Record<ColorTokenKey, string>;
export type RoleColors = {
  solid: string; onSolid: string; hover: string; active: string;
  subtle: string; onSubtle: string; outline: string; focus: string;
};
export type GeneratedTheme = { tokens: ColorTokens; roles: Record<PaletteRole, RoleColors> };
export type GeneratedPalette = {
  source: string;
  scales: Record<PaletteRole | "neutral", string[]>;
  light: GeneratedTheme;
  dark: GeneratedTheme;
};

const clamp = (n: number) => Math.max(0, Math.min(1, n));

const roleColorsCache = new Map<string, RoleColors>();
const roleColorsCacheLimit = 256;

/** Derive usage colors without rewriting manual solid/ink values.
 * Unsatisfiable constraints fall back to the supplied solid; callers must audit
 * the returned pairs rather than treating derivation as a contrast guarantee.
 */
export function deriveRoleColors(
  solid: string, onSolid: string, background: string, mode: PaletteMode, muted = background,
): RoleColors {
  [solid, onSolid, background, muted].forEach(normalize);
  // Preserve exact input spelling, including manual hex casing, in the key.
  const key = JSON.stringify([solid, onSolid, background, mode, muted]);
  const cached = roleColorsCache.get(key);
  if (cached) return { ...cached };
  const dark = mode === "dark";
  const f = family(solid);
  const against = (color: string, surfaces: string[], minimum: number) =>
    surfaces.every((surface) => contrastRatio(color, surface) >= minimum);
  const choose = (start: number, predicate: (color: string) => boolean) => {
    for (let i = 0; i <= 1000; i++) {
      const lightness = clamp(start + (dark ? 1 : -1) * i / 1000);
      const color = tone(lightness, f);
      if (predicate(color)) return color;
      // All remaining clamped candidates would repeat this same pole.
      if (lightness === (dark ? 1 : 0)) break;
    }
    // Manual surfaces/ink may need the opposite pole from the theme mode.
    for (let i = 0; i <= 1000; i++) {
      const color = tone(i / 1000, f);
      if (predicate(color)) return color;
    }
    // A neutral candidate can satisfy a narrow interval missed by gamut mapping.
    for (let i = 0; i <= 255; i++) {
      const color = `#${i.toString(16).padStart(2, "0").repeat(3)}`;
      if (predicate(color)) return color;
    }
    return solid;
  };
  const surfaces = [background, muted];
  const safeState = (color: string) =>
    against(color, surfaces, 3) && contrastRatio(onSolid, color) >= 4.5;
  const darkInk = contrastRatio(onSolid, "#ffffff") >= 4.5;
  const hover = choose(dark ? 0.78 : darkInk ? 0.66 : 0.48, safeState);
  const active = choose(dark ? 0.85 : darkInk ? 0.65 : 0.41, safeState);
  const subtle = mixColors(solid, background, dark ? 0.18 : 0.1);
  const onSubtle = choose(dark ? 0.75 : 0.48, (color) => against(color, [subtle, background], 4.5));
  const outline = choose(0.62, (color) => against(color, surfaces, 3));
  const result = { solid, onSolid, hover, active, subtle, onSubtle, outline, focus: outline };
  if (roleColorsCache.size >= roleColorsCacheLimit) {
    const oldest = roleColorsCache.keys().next().value;
    if (oldest !== undefined) roleColorsCache.delete(oldest);
  }
  roleColorsCache.set(key, result);
  return { ...result };
}

function theme(mode: PaletteMode, families: Record<PaletteRole | "neutral", Family>, source: string): GeneratedTheme {
  const dark = mode === "dark";
  const background = tone(dark ? 0.14 : 0.985, families.neutral);
  const muted = tone(dark ? 0.22 : 0.975, families.neutral);
  const surfaces = [background, muted];
  const against = (color: string, backgrounds: string[], minimum: number) =>
    backgrounds.every((bg) => contrastRatio(color, bg) >= minimum);
  // Search toward the contrasting pole, checking every quantized candidate.
  const choose = (f: Family, start: number, predicate: (color: string) => boolean) => {
    for (let i = 0; i <= 1000; i++) {
      const color = tone(clamp(start + (dark ? 1 : -1) * i / 1000), f);
      if (predicate(color)) return color;
    }
    throw new Error("Unable to generate an accessible usage tone");
  };
  const roles = {} as Record<PaletteRole, RoleColors>;
  for (const role of paletteRoles) {
    const f = families[role];
    // Keep a light brand source as the primary fill when dark ink and the
    // visible button edge can both meet their targets. Links use onSubtle ink.
    const sourceIsUsable = role === "primary" && !dark &&
      against(source, surfaces, 3) && contrastRatio("#291b15", source) >= 4.5;
    const onSolid = sourceIsUsable ? "#291b15" : dark ? "#000000" : "#ffffff";
    const safeSolid = (color: string) => against(color, surfaces, 4.5) && contrastRatio(onSolid, color) >= 4.5;
    const solid = sourceIsUsable ? source : choose(f, dark ? 0.7 : 0.55, safeSolid);
    roles[role] = deriveRoleColors(solid, onSolid, background, mode, muted);
  }
  const foreground = choose(families.neutral, dark ? 0.92 : 0.22, (c) => against(c, surfaces, 4.5));
  const mutedForeground = choose(families.neutral, dark ? 0.7 : 0.55, (c) => against(c, surfaces, 4.5));
  const border = choose(families.neutral, 0.62, (c) => against(c, surfaces, 3));
  return { roles, tokens: {
    background, foreground, muted, mutedForeground, border,
    primary: roles.primary.solid, onPrimary: roles.primary.onSolid,
    secondary: roles.secondary.solid, onSecondary: roles.secondary.onSolid,
    success: roles.success.solid, onSuccess: roles.success.onSolid,
    warning: roles.warning.solid, onWarning: roles.warning.onSolid,
    danger: roles.danger.solid, onDanger: roles.danger.onSolid,
    info: roles.info.solid, onInfo: roles.info.onSolid,
  } };
}

/** A scale from an effective role color, independent of the palette seed and theme mode. */
export function generateColorScale(color: string): Record<ColorScaleStop, string> {
  const f = family(color);
  const lightness = [0.985, 0.95, 0.9, 0.84, 0.76, 0.68, 0.6, 0.52, 0.44, 0.36, 0.16];
  return Object.fromEntries(colorScaleStops.map((stop, i) => [stop, tone(lightness[i], f)])) as Record<ColorScaleStop, string>;
}

/** Pure and dependency-free. Scales have 12 stops, ordered light to dark in both modes. */
export function generatePalette(source: string): GeneratedPalette {
  source = normalize(source);
  const seed = family(source);
  const semanticChroma = 0.12 + Math.min(seed.c, 0.3) * 0.2;
  const semantic = (degrees: number): Family => ({ c: semanticChroma, h: degrees * Math.PI / 180 });
  const families: Record<PaletteRole | "neutral", Family> = {
    primary: seed,
    secondary: { c: seed.c * 0.6, h: seed.h + Math.PI / 3 },
    neutral: { c: Math.min(seed.c * 0.08, 0.018), h: seed.h },
    success: semantic(145), warning: semantic(80), danger: semantic(25), info: semantic(255),
  };
  const stops = [0.985, 0.95, 0.9, 0.84, 0.76, 0.68, 0.6, 0.52, 0.44, 0.36, 0.26, 0.16];
  const scales = {} as GeneratedPalette["scales"];
  for (const role of [...paletteRoles, "neutral"] as const) {
    scales[role] = stops.map((l) => tone(l, families[role]));
  }
  return { source, scales, light: theme("light", families, source), dark: theme("dark", families, source) };
}
