import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import test from "node:test";
import { Field } from "@base-ui/react/field";
import { Slider } from "@base-ui/react/slider";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { JSDOM } from "jsdom";
import { contrastRatio, contrasts, create, decode, encode, files, groups, kebab, list, lowContrasts, modes, normalize, patch, refs, resolve, semantic, shadowLimits, shadows, textSteps, value } from "./core.ts";
import { closure } from "./sources.ts";
import { starters } from "./starters.ts";
import { createFoundation } from "./foundation/schema.ts";
import { largest, spacious } from "./fixtures/largest.mjs";

// Everything @base-ui/react exports except providers, hooks, utilities and Radio, which is a part of Radio group.
const { exports: baseUi } = JSON.parse(readFileSync(new URL("../../node_modules/@base-ui/react/package.json", import.meta.url), "utf8"));
const notFamilies = ["csp-provider", "direction-provider", "merge-props", "radio", "types", "unstable-use-media-query", "use-render"];
const eligible = Object.keys(baseUi).filter(path => /^\.\/[a-z-]+$/.test(path)).map(path => path.slice(2)).filter(id => !notFamilies.includes(id));
const folder = new URL("./components/", import.meta.url);
const sources = Object.fromEntries(readdirSync(folder, { recursive: true }).filter(path => /\.tsx?$/.test(path)).map(path => [path.replaceAll("\\", "/"), readFileSync(new URL(path.replaceAll("\\", "/"), folder), "utf8")]));
/** The examples that 0.3.0 to 0.5.1 wrote into projects. They stay there, so each export keeps the CSS of their classes. */
const published = JSON.parse(readFileSync(new URL("./fixtures/showcases.json", import.meta.url), "utf8"));
/** The classes a source gives its elements: `className="a b"`, and `cx("a", className)` in a component. A class in any other form is an error, since it would go unchecked. */
const classes = (text, where) => {
  const found = [...text.matchAll(/\bclassName="([^"]+)"|\bcx\(\s*"([^"]+)"/g)].flatMap(([, plain, own]) => (plain ?? own).split(" "));
  for (const [, words] of text.matchAll(/["'`]([^"'`\n]*\bbui-[^"'`\n]*)["'`]/g)) for (const name of words.match(/(?<![\w-])bui-[\w-]+/g) ?? []) assert.ok(found.includes(name), `${where}: ${name} is in a form this test does not read`);
  return found;
};
const defined = css => new Set([...css.matchAll(/(--bui-[\w-]+):/g)].map(m => m[1]));
const used = css => new Set([...css.matchAll(/var\((--bui-[\w-]+)\)/g)].map(m => m[1]));

test("catalog: every eligible Base UI family once, plus the ones Base UI lacks", () => {
  assert.equal(eligible.length, 37);
  const beyond = groups.at(-1)[1];
  assert.deepEqual(beyond, ["card", "item", "table", "badge", "kbd", "alert", "empty", "skeleton", "spinner", "breadcrumb", "pagination", "button-group", "input-group", "textarea", "native-select"]);
  assert.deepEqual(list.map(({ id }) => id).sort(), [...eligible, ...beyond].sort());
  assert.deepEqual(groups.flatMap(([, ids]) => ids).sort(), [...eligible, ...beyond].sort());
  assert.deepEqual(Object.keys(sources).filter(path => path.startsWith("examples/")).map(path => path.slice(9, -4)).sort(), [...eligible, ...beyond].sort());
});

test("examples.ts: the previews of each family are the file of that name that the CLI installs", () => {
  const text = readFileSync(new URL("./examples.ts", import.meta.url), "utf8"), from = Object.fromEntries([...text.matchAll(/^import \* as (\w+) from "([^"]+)";$/gm)].map(([, name, path]) => [name, path]));
  const registered = [...text.matchAll(/^ {2}"?([a-z-]+)"?: (\w+),$/gm)].map(([, id, name]) => [id, from[name]]);
  assert.deepEqual(registered.sort(), list.map(({ id }) => [id, `./components/examples/${id}`]).sort());
});

test("css: each component exports alone with every variable defined, and every token is read", () => {
  const all = files(create()).css, read = used(all);
  for (const { id, tokens } of list) {
    const { css } = files({ ...create(), include: [id] });
    assert.deepEqual([...used(css)].filter(name => !defined(css).has(name)), [], id);
    for (const { key } of tokens) assert.ok(read.has(`--bui-${id}-${kebab(key)}`), `${id}.${key} is never read`);
    // The example and every component it is made of.
    const example = `examples/${id}.tsx`, found = new Set(closure(sources, [example, ...(`${id}.tsx` in sources ? [`${id}.tsx`] : [])]).flatMap(path => classes(sources[path], path)));
    for (const name of found) {
      if (!["bui-progress-label", "bui-meter-label", "bui-drawer-content"].includes(name)) assert.match(css, new RegExp(`\\.${name}(?![\\w-])`), `${id} uses .${name}, which its own export lacks`);
    }
    assert.deepEqual(classes(published[id], id).filter(name => !found.has(name)), [], `${id}: classes of the published example that its source has no more`);
    assert.match(sources[example], /^export (const|function) Default\b/m, `${id} has a Default variant`);
  }
});

test("css: forced colors are one block at the end, with the rules of the exported components only", () => {
  const block = design => files(design).css.split("@media (forced-colors: active) {").slice(1);
  assert.equal(block(create()).length, 1);
  for (const { id, needs = [], forced } of list) {
    const blocks = block({ ...create(), include: [id] });
    if (forced) assert.equal(blocks.length, 1, id);
    for (const rule of forced?.trim().split("\n") ?? []) {
      assert.match(rule, /^\.bui-[^{}]+ \{ [^{}]+; \}$/, `${id}: one rule per line`);
      assert.ok(blocks[0].includes(`\n  ${rule}\n`), `${id}: ${rule}`);
      assert.doesNotMatch(rule, /var\(/, `${id}: system colors only`);
    }
    if (!forced && !needs.length) assert.equal(blocks.length, 0, id);
  }
});

test("css: the parts Base UI marks in an invalid field have a rule", () => {
  const h = createElement, parts = ["thumb", "indicator"];
  const html = renderToStaticMarkup(h(Field.Root, { invalid: true }, h(Slider.Root, { defaultValue: 40 }, h(Slider.Control, null, h(Slider.Track, null, h(Slider.Indicator, { className: "bui-slider-indicator" }), h(Slider.Thumb, { className: "bui-slider-thumb" }))))));
  for (const part of parts) {
    assert.match(html, new RegExp(`<div[^>]*data-invalid=""[^>]*class="bui-slider-${part}"|<div[^>]*class="bui-slider-${part}"[^>]*data-invalid=""`), part);
    assert.match(files(create()).css, new RegExp(`\\.bui-slider-${part}\\[data-invalid\\] \\{ [^}]*var\\(--bui-color-danger\\)`), part);
  }
});

test("design code and bambiui.json round-trip", () => {
  const design = create();
  design.foundation.color.source = "#2563eb";
  design.foundation.color.overrides.dark.primary = "#aabbcc";
  design.components = { button: { radius: "full", height: 44, bg: "#112233", shadow: { x: 0, y: 1, blur: 2, spread: 0, color: "#000000", opacity: 20 } }, toast: { gap: 10 } };
  design.include = ["button", "menu"];
  assert.deepEqual(decode(encode(design)), design);
  assert.deepEqual(decode(files(design).json), design);
  assert.deepEqual(decode(encode(create())), create());
  assert.deepEqual(decode(JSON.stringify(createFoundation())), create(), "a bare foundation is accepted");
});

test("designs and codes made before the catalog grew still load", () => {
  const added = groups.at(-1)[1].filter(id => id !== "table"), before = list.map(({ id }) => id).filter(id => !added.includes(id));
  const json = JSON.stringify({ ...JSON.parse(files(create()).json), include: before });
  assert.deepEqual(decode(json).include, before, "a bambiui.json keeps what it listed");
  const code = include => "bui1_" + Buffer.from(JSON.stringify({ f: { color: { source: "#2563eb" } }, c: { table: { rowHeight: 50 } }, i: include })).toString("base64url");
  assert.deepEqual(decode(code(undefined)).include, list.map(({ id }) => id), "a code of everything means everything");
  assert.deepEqual(decode(code(["button", "table"])).include, ["button", "table"]);
  // CLI 0.3.0 does not know the added names, so a code names them only when it has to.
  assert.equal(JSON.parse(Buffer.from(encode(create()).slice(5), "base64url")).i, undefined);
});

// Design Tokens Format Module 2025.10, 8.5: https://www.designtokens.org/tr/2025.10/format/#duration
test("tokens.json: times are durations in ms, not sizes in px", () => {
  const timed = list.flatMap(({ id, tokens }) => tokens.filter(({ unit }) => unit === "ms").map(({ key, def }) => ({ id, key, def })));
  assert.deepEqual(timed.map(({ id, key }) => `${id}.${key}`), ["skeleton.duration", "spinner.duration"]);
  const design = create(), read = () => { const out = JSON.parse(files(design).dtcg); return modes.flatMap(mode => timed.map(({ id, key }) => out[mode].component[id][key])); };
  const duration = value => ({ $type: "duration", $value: { value, unit: "ms" } });
  assert.deepEqual(read(), modes.flatMap(() => timed.map(({ def }) => duration(def))));
  design.components = { skeleton: { duration: 2500 }, spinner: { duration: 450 } };
  assert.deepEqual(read(), modes.flatMap(() => [duration(2500), duration(450)]));
});

test("a font named like a member of every object is a font name like any other", () => {
  const outputs = name => {
    const design = create();
    design.components = { button: { fontFamily: name } };
    const { css, tokens, dtcg, json } = files(design), { light, dark } = JSON.parse(dtcg);
    const line = text => /--bui-button-font-family: (.*);/.exec(text)[1];
    return [line(css), line(tokens), light.component.button.fontFamily.$value, dark.component.button.fontFamily.$value, JSON.parse(json).components.button.fontFamily];
  };
  for (const name of Object.getOwnPropertyNames(Object.prototype)) {
    assert.deepEqual(outputs(name), [`"${name}"`, `"${name}"`, [name], [name], name], name);
    const names = `${name}, serif`;
    assert.deepEqual(outputs(names), [`"${name}", serif`, `"${name}", serif`, [name, "serif"], [name, "serif"], names], names);
    const read = () => normalize({ foundation: createFoundation(), components: { button: { fontFamily: name } } });
    if (name.startsWith("_")) assert.throws(read, /button\.fontFamily: expected a list of font names/, name);
    else assert.equal(read().components.button.fontFamily, name);
  }
});

test("tailwind.css: dark: follows the nearest data-bui-mode, with no specificity of its own", () => {
  const selector = /^@custom-variant dark \(&(.+)\);$/m.exec(files(create()).tailwind)[1];
  assert.match(selector, /^:where\(.*\)$/);
  const { document } = new JSDOM("").window;
  // Every way to nest up to seven parts that are light, dark or have no mode of their own.
  for (let depth = 1; depth <= 7; depth++) for (let n = 0; n < 3 ** depth; n++) {
    const parts = Array.from({ length: depth }, (_, i) => [null, "light", "dark"][Math.floor(n / 3 ** i) % 3]);
    let element = document.createElement("div");
    parts.forEach((mode, i) => { if (i) element = element.appendChild(document.createElement("div")); if (mode) element.dataset.buiMode = mode; });
    // From the outermost dark part on, the mode can change three times. Deeper dark parts get no dark: style, and light parts never do.
    const set = parts.filter(Boolean), from = set.indexOf("dark"), changes = set.filter((mode, i) => i > from && mode !== set[i - 1]).length;
    assert.equal(element.matches(selector), set.at(-1) === "dark" && changes <= 3, parts.map(mode => mode ?? "none").join(" > "));
  }
});

const fixture = name => readFileSync(new URL(`./fixtures/${name}`, import.meta.url), "utf8");
const policy = "Format version 1 keeps its token names, values and defaults: designs store only what differs, so people's designs would break or change their look. A change that cannot be avoided needs a migration strategy and the owner's approval, case by case. See Compatibility in docs/token-studio.md.";

// The expected values are the ones the published CLI wrote, so they do not depend on today's code. See fixtures/README.md.
for (const [release, count] of [["0.3.0", 687], ["0.4.0", 912], ["0.5.0", 912], ["0.5.1", 912]]) test(`compatibility: a design code and a bambiui.json of ${release} load with equal values`, () => {
  const file = fixture(`${release}.json`), old = JSON.parse(file);
  assert.equal(Object.values(old.components).flatMap(Object.keys).length, count, "every token of the release is set");
  for (const [form, text] of [["design code", fixture(`${release}.code.txt`)], ["bambiui.json", file]]) {
    let design;
    assert.doesNotThrow(() => { design = decode(text); }, `The ${form} of ${release} no longer loads. ${policy}`);
    const changed = Object.entries(old.components).flatMap(([id, tokens]) => Object.entries(tokens).filter(([key, before]) => JSON.stringify(value(design, id, key)) !== JSON.stringify(before)).map(([key]) => `${id}.${key}`));
    assert.deepEqual(changed, [], `The ${form} of ${release} has other values now. ${policy}`);
    assert.deepEqual([design.foundation, design.include], [old.foundation, old.include], `${form} of ${release}`);
  }
});

test("compatibility: defaults stay as they were published", () => {
  const { color, spacing, shape, typography } = create().foundation, now = new Map();
  const add = (name, values) => { for (const [key, v] of Object.entries(values)) now.set(`${name}.${key}`, JSON.stringify(v)); };
  for (const [name, values] of Object.entries({ "foundation.color": color, "foundation.spacing": spacing, "foundation.shape": shape, "foundation.typography": typography, text: textSteps, shadow: shadows })) add(name, values);
  for (const { id, tokens } of list) add(id, Object.fromEntries(tokens.map(({ key, def }) => [key, def])));
  const lines = fixture("defaults.txt").trim().split(/\r?\n/).map(line => line.split(/ = (.*)/)), before = new Map(lines);
  assert.equal(before.size, lines.length, "one line per default in fixtures/defaults.txt");
  const changed = [...before].filter(([name, v]) => now.get(name) !== v).map(([name, v]) => `  ${name}: ${v} → ${now.get(name) ?? "gone"}`);
  assert.equal(changed.length, 0, `Changed defaults:\n${changed.join("\n")}\n${policy}`);
  const added = [...now].filter(([name]) => !before.has(name)).map(([name, v]) => `${name} = ${v}`);
  assert.equal(added.length, 0, `New defaults. Add these lines to fixtures/defaults.txt and leave the others as they are:\n${added.join("\n")}`);
});

test("unknown parts of a foundation are refused by name, in a code as in JSON; other top-level keys are not", () => {
  const code = f => "bui1_" + Buffer.from(typeof f === "string" ? f : JSON.stringify({ f })).toString("base64url");
  const document = JSON.parse(files(create()).json), json = (domain, values) => JSON.stringify({ ...document, foundation: { ...document.foundation, [domain]: values } });
  assert.throws(() => decode(code({ motion: { fast: 100 } })), /foundation\.motion: unknown field/);
  assert.throws(() => decode(json("motion", { fast: 100 })), /foundation\.motion: unknown field/);
  assert.throws(() => decode(code({ shape: { xl: 32 } })), /foundation\.shape\.xl: unknown field/);
  assert.throws(() => decode(json("shape", { ...document.foundation.shape, xl: 32 })), /foundation\.shape\.xl: unknown field/);
  assert.throws(() => decode(code({ spacing: 4 })), /foundation\.spacing: expected a plain object/, "a value that would be lost");
  assert.throws(() => decode(code('{"f":{"__proto__":{"md":1}}}')), /foundation\.__proto__: unknown field/);
  const extra = { $schema: "https://example.com/schema.json", ...document, notes: "ours", output: { css: "a.css", other: true } };
  assert.deepEqual(normalize(extra), create());
  assert.deepEqual(decode(JSON.stringify(extra)), create());
});

// CLI 0.6.0 and earlier read 50,000 characters, so a design made at the steps of the panel stays below that.
// Typed or sent by an agent, a number can have many more decimals: see the next test.
test("the largest design fits: every token at its longest, as a code and as a file", () => {
  const longest = values => values.reduce((a, b) => (JSON.stringify(b).length > JSON.stringify(a).length ? b : a));
  const steps = (min, max, step = 1) => Array.from({ length: Math.floor((max - min) / step + 1e-9) + 1 }, (_, i) => +(min + i * step).toFixed(2));
  const shadow = { ...Object.fromEntries(Object.entries(shadowLimits).map(([key, [min, max]]) => [key, longest(steps(min, max))])), color: "#aabbcc" };
  const own = { color: () => ["#aabbcc"], font: () => ["A".repeat(120)], line: () => [], shadow: () => [shadow] };
  const design = create(), { foundation } = design;
  for (const { id, tokens } of list) design.components[id] = Object.fromEntries(tokens.map(token => [token.key, longest([...(refs[token.type] ?? []), ...(own[token.type] ?? (() => steps(token.min ?? 0, token.max, token.step)))()])]));
  foundation.color.source = "#aabbcc";
  for (const mode of modes) for (const name of semantic) foundation.color.overrides[mode][name.slice("color.".length)] = "#aabbcc";
  Object.assign(foundation, { spacing: { sm: 10, md: 11, lg: 12 }, shape: { sm: 10, md: 11, lg: 12 }, typography: { fontFamily: "serif", fontSize: 10, fontWeight: 100, lineHeight: 1.05, letterSpacing: -4.9 } });
  // A code lists its components when one is left out, and is longest without the shortest name.
  const shortest = list.map(({ id }) => id).reduce((a, b) => (b.length < a.length ? b : a));
  design.include = design.include.filter(id => id !== shortest);
  for (const [form, text] of [["design code", encode(design)], ["bambiui.json", files(design).json]]) {
    assert.deepEqual(decode(text), design, `${form} loads`);
    assert.ok(text.length <= 49_000, `The largest ${form} has ${text.length} characters, of 49,000 that leave a margin to the limit in decode().`);
  }
});

test("every design loads again: each token at its longest, long decimals too, as a code and as a file in any formatting", () => {
  const design = largest(), { json } = files(design);
  for (const { id, tokens } of list) assert.deepEqual(Object.keys(design.components[id]), tokens.map(({ key }) => key), `${id}: every token is set`);
  assert.deepEqual(normalize(JSON.parse(json)), design, "a valid design");
  for (const [form, text] of [["design code", encode(design)], ["bambiui.json", json], ["bambiui.json with four spaces and CRLF", spacious(json)]]) {
    assert.ok(text.length > 50_000, `${form}: more than CLI 0.6.0 reads`);
    assert.deepEqual(decode(text), design, `${form} loads with equal values`);
    assert.ok(text.length <= 100_000, `The largest ${form} has ${text.length} characters, more than half of what decode() reads.`);
  }
});

test("input over the limit is refused with its size and the limit", () => {
  const json = files(create()).json.trimEnd(), pad = length => `{${" ".repeat(length - json.length)}${json.slice(1)}`;
  assert.deepEqual(decode(pad(200_000)), create());
  for (const text of [pad(200_001), `bui1_${"A".repeat(199_996)}`]) assert.throws(() => decode(text), { name: "TypeError", message: "too long, with 200,001 characters of at most 200,000" });
});

test("untrusted input is refused, and names from the first version still load", () => {
  const document = components => JSON.stringify({ format: "bambiui.design", version: 1, foundation: createFoundation(), components });
  for (const bad of ["x", "bui1_zz", "{}", '{"format":"bambiui.design","version":1}', document({ button: { bg: "red;}" } }), document({ button: { fontFamily: 'a"; }' } }), document({ button: { height: 9999 } }), document({ nope: {} , button: { nope: 1 } })]) {
    assert.throws(() => decode(bad), undefined, bad);
  }
  const old = normalize({ foundation: createFoundation(), components: { field: { height: 44 }, radio: { size: 22 } }, include: ["radio"] });
  assert.deepEqual([old.components, old.include], [{ input: { height: 44 }, "radio-group": { size: 22 } }, ["radio-group"]]);
});

test("patch: changes only what is named, null goes back, and the input stays as it was", () => {
  const design = create();
  design.components = { button: { radius: "full", height: 44 }, badge: { bg: "#112233" } };
  design.foundation.color.overrides.dark.primary = "#aabbcc";
  const before = structuredClone(design);
  const { design: next, changed } = patch(design, {
    foundation: { color: { source: "#2563EB", overrides: { light: { danger: "#aa0000" }, dark: { primary: null } } }, shape: { md: 8 }, typography: { fontFamily: "mono" } },
    components: { button: { radius: null, bg: "color.info", height: 44 }, badge: null }, include: ["badge", "button"],
  });
  assert.deepEqual(design, before);
  assert.deepEqual(next.components, { button: { height: 44, bg: "color.info" } });
  assert.deepEqual(next.include, ["button", "badge"], "in catalog order");
  assert.deepEqual([next.foundation.color, next.foundation.shape, next.foundation.typography.fontFamily], [{ source: "#2563eb", overrides: { light: { danger: "#aa0000" }, dark: {} } }, { sm: 4, md: 8, lg: 24 }, "mono"]);
  assert.deepEqual(decode(encode(next)), next, "a valid design");
  assert.ok(changed.includes("button.radius: full → shape.sm") && changed.includes("color.overrides.dark.primary: #aabbcc → generated"));
  assert.ok(!changed.some(line => line.startsWith("button.height")), "an equal value is no change");
  const reset = patch(next, { foundation: { color: { source: null, overrides: null }, shape: { md: null }, typography: { fontFamily: null } }, components: { button: null }, include: null });
  assert.deepEqual(reset.design, create());
  assert.deepEqual(patch(design, {}), { design: before, changed: [] });
});

test("patch: every problem is reported at once, and hostile input is refused", () => {
  const input = JSON.parse('{"foundation":{"spacing":{"md":999,"xl":4},"nope":{},"color":{"source":"red","overrides":{"dim":{}}}},"components":{"button":{"radius":"shape.xl","nope":1,"fontFamily":"a;}b"},"nope":{},"__proto__":{"height":1}},"include":["nope"],"extra":1}');
  assert.throws(() => patch(create(), input), ({ message }) => {
    for (const part of ["spacing.md", "spacing.xl", "foundation.nope", "color.source", "overrides.dim", "button.radius", "button has height, paddingX", "button.fontFamily", "components.nope", "components.__proto__", "include: unknown component nope", "extra: unknown field"]) assert.ok(message.includes(part), `${part} in:\n${message}`);
    return true;
  });
  for (const bad of [null, [], "x", { components: [] }, { foundation: { shape: 4 } }, { include: "all" }, JSON.parse('{"foundation":{"shape":{"__proto__":{"md":1}}}}')]) assert.throws(() => patch(create(), bad), TypeError, JSON.stringify(bad));
  assert.equal({}.height, undefined);
});

test("generated text pairs reach 4.5:1 for a spread of brand colors", () => {
  const pairs = [["foreground", "background"], ["onPrimary", "primary"], ["onPrimary", "primaryHover"], ["onPrimarySubtle", "primarySubtle"], ["mutedForeground", "muted"], ["danger", "background"],
    ...["Secondary", "Success", "Warning", "Danger", "Info"].flatMap(role => [[`on${role}`, role.toLowerCase()], [`on${role}Subtle`, `${role.toLowerCase()}Subtle`], [`on${role}Subtle`, "background"]])];
  for (const source of ["#e8673c", "#2563eb", "#7a3cc8", "#0f8a6d", "#ffee00", "#000000", "#ffffff"]) {
    const design = create();
    design.foundation.color.source = source;
    for (const [mode, colors] of Object.entries(resolve(design))) for (const [text, fill] of pairs) {
      assert.ok(contrastRatio(colors[`color.${text}`], colors[`color.${fill}`]) >= 4.5, `${source} ${mode} ${text} on ${fill}`);
    }
  }
});

test("starters: valid designs whose text pairs reach 4.5:1", () => {
  const pairs = [["foreground", "background"], ["onPrimary", "primary"], ["onPrimary", "primaryHover"], ["onPrimarySubtle", "primarySubtle"], ["mutedForeground", "background"], ["mutedForeground", "muted"], ["foreground", "muted"]];
  for (const { name, design } of starters) {
    assert.deepEqual(normalize(design()), design(), name);
    assert.deepEqual(decode(encode(design())), design(), name);
    for (const [mode, colors] of Object.entries(resolve(design()))) for (const [text, fill] of pairs) {
      assert.ok(contrastRatio(colors[`color.${text}`], colors[`color.${fill}`]) >= 4.5, `${name} ${mode} ${text} on ${fill}`);
    }
  }
});

/** The rules of a component for a press, without those for forced colors. */
const presses = css => [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(([, selector, body]) => ({ selector: selector.trim(), body })).filter(({ selector }) => selector.includes(":active"));

test("css: what reacts to the pointer has a pressed style, in forced colors too, and locked controls have none", () => {
  const lock = ':not(:disabled, [aria-disabled="true"], [data-disabled], [data-readonly])';
  for (const { id, css } of list) {
    const parts = text => new Set([...text.matchAll(/\.(bui-[\w-]+)/g)].map(match => match[1])), rules = presses(css), pressed = new Set(rules.flatMap(({ selector }) => [...parts(selector)]));
    // The scrub area, rows and grouped buttons are not pressed themselves.
    const hovered = [...css.matchAll(/([^{}]+)\{[^{}]*\}/g)].filter(([, selector]) => selector.includes(":hover") && !["button-group"].includes(id) && !selector.includes("tbody")).flatMap(([, selector]) => [...parts(selector)]);
    assert.deepEqual(hovered.filter(part => !pressed.has(part)), [], `${id}: hover without a pressed style`);
    // The class each selector starts with: a pressed style must not ask for a parent that the hover style does without.
    const starts = selectors => selectors.flatMap(selector => { while (/\([^()]*\)/.test(selector)) selector = selector.replace(/\([^()]*\)/g, ""); return selector.split(",").map(one => /^\s*\w*\.(bui-[\w-]+)/.exec(one)?.[1]); });
    const first = starts(rules.map(({ selector }) => selector));
    assert.deepEqual(starts([...css.matchAll(/([^{}]+)\{/g)].map(([, selector]) => selector.trim()).filter(selector => selector.includes(":hover") && id !== "button-group" && !selector.includes("tbody"))).filter(name => !first.includes(name)), [], `${id}: pressed only inside a parent`);
    for (const { selector } of rules) if (!/slider-thumb|scroll-area-thumb|card-link/.test(selector)) assert.equal(selector.split(":active").length, selector.split(`:active${lock}`).length, `${id}: ${selector}`);
    // A fill would be lost there, or put its own color on what is filled with the system's. The confirm button of a dialog is a button too.
    const classes = rules => rules.flatMap(({ selector }) => (selector.match(/[^\s,]*(?=:active|:is\(:active)/g) ?? []).map(compound => compound.match(/bui-[\w-]+/g) ?? []).filter(names => names.length));
    const there = new Set(list.flatMap(({ forced = "" }) => classes(presses(forced))).flat());
    for (const names of classes(rules.filter(({ body }) => /background(-color)?:/.test(body)))) assert.ok(names.some(name => there.has(name)), `${id}: .${names} is pressed without a rule for forced colors`);
  }
});

test("starters: pressed text reaches 4.5:1, and pressed edges, thumbs and tracks 3:1", () => {
  const at = (id, name) => name.startsWith(`${id}-`) && list.find(c => c.id === id).tokens.find(({ key }) => kebab(key) === name.slice(id.length + 1));
  let count = 0;
  for (const { name, design } of starters) for (const [mode, colors] of Object.entries(resolve(design()))) {
    const color = (id, css) => { const [, variable] = /var\(--bui-([\w-]+)\)/.exec(css), token = at(id, variable); return colors[token ? value(design(), id, token.key) : `color.${variable.slice(6).replace(/-([a-z])/g, (_, letter) => letter.toUpperCase())}`]; };
    for (const { id, css } of list) for (const { selector, body } of presses(css)) {
      const fill = /background-color: (var[^;]+)/.exec(body)?.[1], text = /(?<![\w-])color: (var[^;]+)/.exec(body)?.[1] ?? (id === "button" && "var(--bui-button-text)");
      if (!fill || !text) continue;
      count++;
      assert.ok(contrastRatio(color(id, text), color(id, fill)) >= 4.5, `${name} ${mode} ${selector}`);
    }
    // [what, on what, limit]: links on their page, header or alert; the switch; rings of Checkbox and Radio; the dot and the mark; slider and scroll thumbs; the edge of a card.
    for (const [part, under, limit] of [
      ["foreground", "background", 4.5], ["onPrimarySubtle", "background", 4.5], ["onPrimarySubtle", "muted", 4.5], ["foreground", "borderSubtle", 4.5],
      ["background", "foreground", 3], ["background", "primaryActive", 3], ["foreground", "background", 3], ["onPrimary", "primaryActive", 3], ["primaryActive", "background", 3], ["dangerActive", "background", 3], ["foreground", "muted", 3],
      // At rest, off: the edge of Checkbox and Radio and the track of Switch, and its thumb.
      ["border", "background", 3], ["background", "border", 3],
    ]) assert.ok(contrastRatio(colors[`color.${part}`], colors[`color.${under}`]) >= limit, `${name} ${mode} ${part} on ${under}`);
  }
  assert.ok(count > 200, `${count} pairs`);
});

test("contrast report: low pairs on their real background, and nothing else", () => {
  const low = components => lowContrasts({ ...create(), components }).map(({ text, fill, mode }) => `${text} on ${fill}, ${mode}`);
  assert.deepEqual(starters.map(({ design }) => lowContrasts(design())), [[], [], []], "starters");
  assert.deepEqual(low({ table: { selectedBg: "#111111" } }), ["table.text on table.selectedBg, light"]);
  assert.deepEqual(low({ toast: { error: "#ffcccc" } }), ["toast.error on toast.bg, light"]);
  // Tabs that are black throughout are fine. With only tabBg black, the dark text of a hovered tab is a real failure; the white text is not.
  assert.deepEqual(low({ tabs: { tabBg: "#000000", tabActiveBg: "#000000", text: "#ffffff", textActive: "#ffffff" } }), []);
  assert.deepEqual(low({ tabs: { tabBg: "#000000", text: "#ffffff" } }), ["tabs.textActive on tabs.tabBg, light"]);
  // A transparent fill shows what is behind it: here the popup, not the page.
  assert.deepEqual(low({ menu: { popupBg: "#000000", itemHighlight: "transparent", itemHighlightText: "#ffffff" } }).filter(line => line.includes("itemHighlight")), []);
  assert.deepEqual(low({ menu: { itemHighlight: "transparent", itemHighlightText: "#ffffff" } }), ["menu.itemHighlightText on menu.popupBg, light"]);
  // Icons need 3:1, text 4.5:1. #888888 is 3.5:1 on white.
  assert.deepEqual(low({ accordion: { bg: "#ffffff", triggerHover: "#ffffff", text: "#000000", contentText: "#000000", icon: "#888888" } }), []);
  assert.deepEqual(low({ accordion: { bg: "#ffffff", triggerHover: "#ffffff", text: "#000000", contentText: "#888888", icon: "#000000" } }), ["accordion.contentText on accordion.bg, light", "accordion.contentText on accordion.bg, dark"]);
});

test("contrast report: a foundation color that is unreadable in unchanged components is named once, and left out components are not checked", () => {
  const design = create();
  design.foundation.color.overrides.light.success = "#ccffcc";
  assert.deepEqual(lowContrasts(design).map(({ text, fill }) => `${text} on ${fill}`), ["color.onSuccess on color.success", "color.success on color.background"]);
  assert.equal(contrasts(design, resolve(design).light, "toast").filter(({ low }) => low).length, 1);
  design.include = ["button"];
  assert.deepEqual(lowContrasts(design).map(({ text, fill }) => `${text} on ${fill}`), ["color.onSuccess on color.success"]);
});
