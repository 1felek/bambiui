// The largest design there can be, for the tests of the limit in decode(): app/token-studio/core.test.mjs, studio.test.mjs, cli/cli.test.mjs and cli/mcp.test.mjs.
import { create, list, modes, refs, semantic, shadowLimits } from "../core.ts";

const longest = values => values.reduce((a, b) => (JSON.stringify(b).length > JSON.stringify(a).length ? b : a));
/** The longest number text in a range: 17 digits, and five zeros before them where the range includes 0. */
const number = (min, max) => longest([-1.2345678901234567e-6, 1.2345678901234567e-6, ...Array.from({ length: 500 }, (_, i) => min + (max - min) * (i * 0.6180339887498949 % 1))].filter(v => v >= min && v <= max));

/** Every token at its longest, long decimals included, and every value of the foundation. */
export function largest() {
  const design = create(), { foundation } = design, sizes = max => ({ sm: number(0, max), md: number(0, max), lg: number(0, max) });
  const shadow = { ...Object.fromEntries(Object.entries(shadowLimits).map(([key, [min, max]]) => [key, number(min, max)])), color: "#aabbcc" };
  const own = { color: () => "#aabbcc", font: () => "A".repeat(120), line: () => "", shadow: () => shadow };
  for (const { id, tokens } of list) design.components[id] = Object.fromEntries(tokens.map(token => [token.key, longest([...(refs[token.type] ?? []), (own[token.type] ?? (() => number(token.min ?? 0, token.max)))()])]));
  foundation.color.source = "#aabbcc";
  for (const mode of modes) for (const name of semantic) foundation.color.overrides[mode][name.slice("color.".length)] = "#aabbcc";
  Object.assign(foundation, { spacing: sizes(64), shape: sizes(48), typography: { fontFamily: "serif", fontSize: number(10, 32), fontWeight: 100, lineHeight: number(0.8, 3), letterSpacing: number(-5, 10) } });
  // A code lists its components when one is left out, and is longest without the shortest name.
  const shortest = list.map(({ id }) => id).reduce((a, b) => (b.length < a.length ? b : a));
  design.include = design.include.filter(id => id !== shortest);
  return design;
}

/** How people keep such a file: indented by four spaces, with the line endings of Windows. */
export const spacious = json => JSON.stringify(JSON.parse(json), null, 4).replaceAll("\n", "\r\n");
