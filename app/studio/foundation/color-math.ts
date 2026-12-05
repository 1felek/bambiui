type RGB = [number, number, number];
export type OklchFamily = { c: number; h: number };
const clamp = (n: number) => Math.max(0, Math.min(1, n));

export function normalizeHex(color: string): string {
  if (typeof color !== "string" || !/^#[0-9a-fA-F]{6}$/.test(color)) {
    throw new TypeError("Expected a six-digit hex color (#rrggbb)");
  }
  return color.toLowerCase();
}
function rgb(color: string): RGB {
  const hex = normalizeHex(color);
  return [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as RGB;
}
function hex(channels: RGB): string {
  return `#${channels.map((n) => Math.round(clamp(n) * 255).toString(16).padStart(2, "0")).join("")}`;
}
const linear = (n: number) => n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4;
const encoded = (n: number) => n <= 0.0031308 ? 12.92 * n : 1.055 * n ** (1 / 2.4) - 0.055;
function luminance(color: string): number {
  const [r, g, b] = rgb(color).map(linear);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
/** WCAG contrast of opaque, final sRGB colors; no threshold rounding. */
export function contrastRatio(fg: string, bg: string): number {
  const a = luminance(fg), b = luminance(bg);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}
/** Encoded sRGB compositing: weight is the foreground fraction, in [0, 1]. */
export function mixColors(fg: string, bg: string, weight: number): string {
  const a = rgb(fg), b = rgb(bg);
  if (!Number.isFinite(weight) || weight < 0 || weight > 1) {
    throw new RangeError("Color weight must be finite and between 0 and 1");
  }
  return hex(a.map((v, i) => v * weight + b[i] * (1 - weight)) as RGB);
}
/** Extract chroma and hue (radians); neutral inputs have zero chroma and hue. */
export function oklchFamily(color: string): OklchFamily {
  const [r, g, b] = rgb(color).map(linear);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const a = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const bb = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  const c = Math.hypot(a, bb);
  return { c: c < 0.000001 ? 0 : c, h: c < 0.000001 ? 0 : Math.atan2(bb, a) };
}
function toLinear(lightness: number, c: number, h: number): RGB {
  const a = c * Math.cos(h), b = c * Math.sin(h);
  const l = (lightness + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (lightness - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (lightness - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s];
}
/** Map a tone to sRGB at fixed lightness in [0, 1] and hue, reducing chroma as needed. */
export function gamutMappedTone(lightness: number, { c, h }: OklchFamily): string {
  const inGamut = (v: RGB) => v.every((n) => n >= 0 && n <= 1);
  let channels = toLinear(lightness, c, h);
  if (!inGamut(channels)) {
    // Reduce chroma, not individual channels, to retain the intended hue.
    let low = 0, high = c;
    for (let i = 0; i < 28; i++) {
      const mid = (low + high) / 2;
      if (inGamut(toLinear(lightness, mid, h))) low = mid;
      else high = mid;
    }
    channels = toLinear(lightness, low, h);
  }
  return hex(channels.map(encoded) as RGB);
}

/** Check only the supplied opaque colors, not their rendered context. */
export function checkContrastPair(foreground: string, background: string, minimum = 4.5) {
  const ratio = contrastRatio(foreground, background);
  return { foreground, background, ratio, minimum, passes: ratio >= minimum };
}
