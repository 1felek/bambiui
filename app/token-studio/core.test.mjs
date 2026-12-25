import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import test from "node:test";
import { contrastRatio, create, decode, encode, files, groups, kebab, list, normalize, patch, resolve } from "./core.ts";
import { starters } from "./starters.ts";
import { createFoundation } from "./foundation/schema.ts";

// Everything @base-ui/react exports except providers, hooks, utilities and Radio, which is a part of Radio group.
const { exports: baseUi } = JSON.parse(readFileSync(new URL("../../node_modules/@base-ui/react/package.json", import.meta.url), "utf8"));
const notFamilies = ["csp-provider", "direction-provider", "merge-props", "radio", "types", "unstable-use-media-query", "use-render"];
const eligible = Object.keys(baseUi).filter(path => /^\.\/[a-z-]+$/.test(path)).map(path => path.slice(2)).filter(id => !notFamilies.includes(id));
const folder = new URL("./examples/", import.meta.url);
const example = id => readFileSync(new URL(`${id}.tsx`, folder), "utf8");
const defined = css => new Set([...css.matchAll(/(--bui-[\w-]+):/g)].map(m => m[1]));
const used = css => new Set([...css.matchAll(/var\((--bui-[\w-]+)\)/g)].map(m => m[1]));

test("catalog: every eligible Base UI family once, plus the ones Base UI lacks", () => {
  assert.equal(eligible.length, 37);
  const beyond = groups.at(-1)[1];
  assert.deepEqual(beyond, ["card", "item", "table", "badge", "kbd", "alert", "empty", "skeleton", "spinner", "breadcrumb", "pagination", "button-group", "input-group", "textarea", "native-select"]);
  assert.deepEqual(list.map(({ id }) => id).sort(), [...eligible, ...beyond].sort());
  assert.deepEqual(groups.flatMap(([, ids]) => ids).sort(), [...eligible, ...beyond].sort());
  assert.deepEqual(readdirSync(folder).map(name => name.replace(".tsx", "")).sort(), [...eligible, ...beyond].sort());
});

test("css: each component exports alone with every variable defined, and every token is read", () => {
  const all = files(create()).css, read = used(all);
  for (const { id, tokens } of list) {
    const { css } = files({ ...create(), include: [id] });
    assert.deepEqual([...used(css)].filter(name => !defined(css).has(name)), [], id);
    for (const { key } of tokens) assert.ok(read.has(`--bui-${id}-${kebab(key)}`), `${id}.${key} is never read`);
    for (const [, value] of example(id).matchAll(/className="([^"]+)"/g)) for (const name of value.split(" ")) {
      if (!["bui-progress-label", "bui-meter-label", "bui-drawer-content"].includes(name)) assert.ok(css.includes(`.${name}`), `${id} uses .${name}, which its own export lacks`);
    }
    assert.match(example(id), /^export (const|function) Default\b/m, `${id} has a Default variant`);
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
