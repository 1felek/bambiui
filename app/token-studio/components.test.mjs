/*
 * The component sources: what they export and import, their types, their markup beside the stored showcases, and each part in jsdom.
 * BAMBIUI_REACT=<folder> runs it with the React and the types installed there from scripts/react-18. See Reusable components in docs/token-studio.md.
 */
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve, sep } from "node:path";
import { after, before, test } from "node:test";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { JSDOM, VirtualConsole } from "jsdom";
import ts from "typescript";
import { create, included } from "./core.ts";
import { closure, exportsOf, importsOf, packages } from "./sources.ts";

const here = fileURLToPath(new URL("./", import.meta.url)), root = fileURLToPath(new URL("../../", import.meta.url));
const stored = JSON.parse(readFileSync(join(here, "showcases.json"), "utf8"));
/** The whole folder, as sources.ts takes it. */
const sources = Object.fromEntries(readdirSync(join(here, "components"), { recursive: true }).filter(path => /\.tsx?$/.test(path)).map(path => [path.replaceAll("\\", "/"), readFileSync(join(here, "components", path), "utf8")]));
const ids = Object.keys(stored), converted = ids.filter(id => `${id}.tsx` in sources);

/**
 * The exports of docs/mvp/component-api-matrix.md. `parts` are wrapped: the class, the element, and where needed the part it has to be `inside`,
 * the `props` it needs to show, and `native: true` for native markup, whose `className` is text and which has `render` only with `render: true`.
 * `client: false` is for a file that needs no "use client".
 * `same` are other modules' parts, unchanged: a sibling's file, or Base UI's. `alone` uses the family with only the files `add` will install.
 */
const families = {
  button: { parts: { Button: ["bui-button", "button"] }, alone: `import { Button } from "./components/bui/button";\nexport const use = <Button variant="soft" onClick={() => {}}>Save</Button>;` },
  input: { parts: { Input: ["bui-input", "input"] }, alone: `import { Input } from "./components/bui/input";\nexport const use = <label>Name <Input defaultValue="Forest house" /></label>;` },
  field: {
    parts: { Field: ["bui-field", "div"], FieldLabel: ["bui-field-label", "label", { inside: "Field" }], FieldDescription: ["bui-field-description", "p", { inside: "Field" }], FieldError: ["bui-field-error", "div", { inside: "Field", props: { match: true } }] },
    same: { FieldControl: page => page.components.input.Input, FieldItem: page => page.Base.Field.Item },
    alone: `import { Field, FieldControl, FieldDescription, FieldError, FieldItem, FieldLabel } from "./components/bui/field";\nexport const use = <Field><FieldItem><FieldLabel>Name</FieldLabel></FieldItem><FieldControl required /><FieldDescription>Shown to all.</FieldDescription><FieldError match="valueMissing">Enter it.</FieldError></Field>;`,
  },
};

/** The React under test and the versions it has to have: the repository's own, or those pinned in scripts/react-18. */
const other = process.env.BAMBIUI_REACT, modules = realpathSync(join(other ? resolve(other) : root, "node_modules"));
const pins = Object.assign({}, ...["devDependencies", "dependencies"].map(key => JSON.parse(readFileSync(join(root, other ? "scripts/react-18" : ".", "package.json"), "utf8"))[key]));
const folder = name => realpathSync(join(modules, name)), version = path => JSON.parse(readFileSync(join(path, "package.json"), "utf8")).version;
/** The folders of these packages among the files a tool read. */
const used = (files, name) => [...new Set(files.map(file => file.replaceAll("\\", "/")).filter(file => file.includes(`/node_modules/${name}/`)).map(file => realpathSync(file.slice(0, file.lastIndexOf(`/node_modules/${name}/`)) + `/node_modules/${name}`)))];

let script, inputs;
before(async () => {
  const from = (which, path) => ids.filter(id => which !== "components" || converted.includes(id)).map((id, i) => [`import * as ${which}${i} from ${JSON.stringify(path(id))};`, `${JSON.stringify(id)}: ${which}${i}`]);
  const sets = { stored: from("stored", id => `stored:${id}`), current: from("current", id => `./components/examples/${id}`), components: from("components", id => `./components/${id}`) };
  const result = await build({
    stdin: { resolveDir: here, loader: "tsx", contents: `import * as React from "react"; import * as ReactDOM from "react-dom"; import { createRoot } from "react-dom/client"; import * as Base from "@base-ui/react";
      ${Object.values(sets).flat().map(([line]) => line).join("\n")}
      Object.assign(window, { React, ReactDOM, createRoot, Base, ${Object.entries(sets).map(([name, lines]) => `${name}: { ${lines.map(([, entry]) => entry).join(", ")} }`).join(", ")} });` },
    bundle: true, write: false, metafile: true, absWorkingDir: root, format: "iife", jsx: "automatic", define: { "process.env.NODE_ENV": '"development"' }, logLevel: "error",
    alias: { react: folder("react"), "react-dom": folder("react-dom") },
    plugins: [{ name: "stored", setup(b) {
      b.onResolve({ filter: /^stored:/ }, ({ path }) => ({ path: path.slice(7), namespace: "stored" }));
      b.onLoad({ filter: /.*/, namespace: "stored" }, ({ path }) => ({ resolveDir: here, loader: "tsx", contents: stored[path] }));
    } }],
  });
  script = result.outputFiles[0].text;
  inputs = Object.keys(result.metafile.inputs).map(path => resolve(root, path));
});

const pages = [];
after(() => pages.forEach(({ window }) => window.close()));
/** A page of its own with everything above on its window. */
function page() {
  const errors = [], planned = new Map(), virtualConsole = new VirtualConsole();
  virtualConsole.on("jsdomError", error => { if (!/Could not parse CSS|Not implemented/.test(error.message)) errors.push(error.message); });
  for (const level of ["error", "warn"]) virtualConsole.on(level, (...args) => errors.push(args.join(" ").slice(0, 300)));
  const { window } = new JSDOM("<!doctype html><body></body>", { url: "http://localhost/", runScripts: "outside-only", pretendToBeVisual: true, virtualConsole });
  window.ResizeObserver = window.IntersectionObserver = class { observe() {} unobserve() {} disconnect() {} };
  window.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
  window.PointerEvent ??= window.MouseEvent;
  window.scrollTo = window.Element.prototype.scrollIntoView = window.Element.prototype.scrollTo = () => {};
  window.Element.prototype.getAnimations = () => [];
  // Timers and frames planned for the next 100 ms, in which React and Base UI work, as in studio.test.mjs.
  for (const [plan, cancel] of [["setTimeout", "clearTimeout"], ["requestAnimationFrame", "cancelAnimationFrame"]]) {
    const start = window[plan].bind(window), stop = window[cancel].bind(window);
    window[plan] = (run, delay = 0, ...args) => {
      const id = start((...given) => { planned.delete(plan + id); run(...given); }, delay, ...args);
      if (delay <= 100) planned.set(plan + id, run);
      return id;
    };
    window[cancel] = id => { planned.delete(plan + id); stop(id); };
  }
  window.eval(script);
  const settled = async () => {
    await new Promise(setImmediate);
    for (const end = Date.now() + 20_000; planned.size; await new Promise(done => setTimeout(done, 1))) assert.ok(Date.now() < end, "waited 20 s for the page to finish its work");
  };
  const { document } = window;
  let at;
  const self = {
    window, errors, settled, h: window.React.createElement, components: window.components, Base: window.Base,
    $: selector => document.querySelector(selector), $$: selector => [...document.querySelectorAll(selector)],
    /** Renders over what was there, so a second call with the same component is an update. */
    show: async element => { at ??= window.createRoot(document.body.appendChild(document.createElement("div"))); at.render(element); await settled(); },
    clear: async () => { at?.unmount(); at = undefined; await settled(); document.body.replaceChildren(); },
    click: async (element, type = "click") => {
      if (type === "click") { for (const name of ["pointerdown", "mousedown", "pointerup", "mouseup"]) element.dispatchEvent(new window.MouseEvent(name, { bubbles: true, cancelable: true, button: 0 })); element.click(); }
      else element.dispatchEvent(new window.MouseEvent(type, { bubbles: true, cancelable: true, button: 2 }));
      await settled();
    },
    key: async (key, element = document.activeElement) => { for (const type of ["keydown", "keyup"]) element.dispatchEvent(new window.KeyboardEvent(type, { key, bubbles: true, cancelable: true })); await settled(); },
    type: async (element, value) => { Object.getOwnPropertyDescriptor(Object.getPrototypeOf(element), "value").set.call(element, value); element.dispatchEvent(new window.Event("input", { bubbles: true })); await settled(); },
    focus: async element => { element.focus(); await settled(); },
  };
  pages.push(self);
  return self;
}

/* ---------- which React ---------- */

test(`the React under test is ${pins.react}, for the code and for the types`, () => {
  const { window } = page();
  assert.deepEqual([window.React.version, window.ReactDOM.version, version(folder("react")), version(folder("react-dom"))], [pins.react, pins["react-dom"], pins.react, pins["react-dom"]]);
  for (const name of ["react", "react-dom"]) assert.deepEqual(used(inputs, name), [folder(name)], `the bundle has one ${name}, from ${modules}`);
  assert.equal(used(inputs, "scheduler").length, 1);
  if (other) assert.ok(used(inputs, "scheduler")[0].startsWith(modules + sep), "its scheduler comes from there too");
  for (const name of ["@types/react", "@types/react-dom"]) assert.equal(version(folder(name)).split(".")[0], pins.react.split(".")[0], name);
  if (other) for (const name of Object.keys(pins)) assert.equal(version(folder(name)), pins[name], name);
});

/* ---------- files, imports and exports ---------- */

test("files: each component has its row, the exports of the matrix, and imports only Base UI and its siblings", () => {
  assert.deepEqual(Object.keys(sources).filter(path => !path.startsWith("examples/")).sort(), [...converted.map(id => `${id}.tsx`), "cx.ts"].sort());
  assert.deepEqual(Object.keys(sources).filter(path => path.startsWith("examples/")).sort(), ids.map(id => `examples/${id}.tsx`).sort());
  assert.deepEqual(Object.keys(families).sort(), [...converted].sort());
  assert.deepEqual(exportsOf(sources["cx.ts"]), ["cx"]);
  const { window } = page();
  for (const [id, { parts, same = {}, client = true }] of Object.entries(families)) {
    const path = `${id}.tsx`, text = sources[path], values = [...Object.keys(parts), ...Object.keys(same)];
    assert.deepEqual(exportsOf(text).sort(), [...values, ...Object.keys(parts).map(name => `${name}Props`)].sort(), id);
    assert.deepEqual(Object.keys(window.components[id]).sort(), values.sort(), `${id}: what the module really has`);
    assert.equal(/^"use client";\n/.test(text), client, `${id}: "use client"`);
    assert.deepEqual([...stored[id].matchAll(/>\s*([A-Z][^<>{}]+?)\s*</g)].map(([, words]) => words).filter(words => text.includes(words)), [], `${id}: text of a showcase`);
    for (const [, specifier] of text.matchAll(/\bfrom\s*"([^"]+)"/g)) assert.match(specifier, /^(react|@base-ui\/react\/[a-z-]+|\.\/[a-z-]+)$/, id);
    const own = included({ ...create(), include: [id] }).map(family => `${family.id}.tsx`);
    assert.deepEqual(closure(sources, [path]).filter(file => file !== "cx.ts" && !own.includes(file)), [], `${id}: imports a family whose CSS it does not bring along`);
  }
});

test("files: sources.ts sees every import of every file, and nothing imports in a circle", () => {
  for (const [path, text] of Object.entries(sources)) {
    const relative = [...text.matchAll(/["'](\.\.?\/[^"']*)["']/g)].map(([, specifier]) => specifier.replace(/^.*\//, "")).sort();
    assert.deepEqual(importsOf(sources, path).map(one => one.path.replace(/^.*\/|\.tsx?$/g, "").replace(/\.tsx?$/, "")).sort(), relative, path);
    assert.doesNotMatch(text, /\bimport\s*\(|\brequire\s*\(|^[ \t]+(import|export)\b/m, `${path}: a form sources.ts does not read`);
    assert.notEqual(exportsOf(text), null, path);
    const example = path.startsWith("examples/");
    if (example) assert.ok(exportsOf(text).includes("Default"), `${path} has a Default variant`);
    if (example) assert.match(text, /^"use client";\n/, `${path}: every showcase has the directive, for a server page that renders it`);
    if (example) for (const one of importsOf(sources, path)) assert.doesNotMatch(one.path, /^examples\//, `${path}: an example of another family`);
  }
  assert.equal(closure(sources, Object.keys(sources)).length, Object.keys(sources).length);
});

test("sources.ts: what a family brings along, dependencies first and once", () => {
  assert.deepEqual(closure(sources, ["button.tsx"]), ["cx.ts", "button.tsx"]);
  assert.deepEqual(closure(sources, ["field.tsx"]), ["cx.ts", "input.tsx", "field.tsx"]);
  assert.deepEqual(closure(sources, ["examples/button.tsx"]), ["cx.ts", "button.tsx", "examples/button.tsx"]);
  assert.deepEqual(closure(sources, ["button.tsx", "field.tsx", "button.tsx", "input.tsx"]), ["cx.ts", "button.tsx", "input.tsx", "field.tsx"]);
  assert.deepEqual(closure(sources, []), []);
  assert.deepEqual(importsOf(sources, "field.tsx"), [{ path: "cx.ts", names: ["cx"] }, { path: "input.tsx", names: ["Input"] }]);
  assert.deepEqual(importsOf(sources, "examples/input.tsx"), [{ path: "input.tsx", names: ["Input"] }]);
  assert.deepEqual(packages(sources, ["button.tsx"]), ["@base-ui/react", "react"]);
  assert.deepEqual(packages(sources, ["cx.ts"]), []);
  assert.deepEqual(packages(sources, ["examples/button.tsx"]), [], "exactly these files, not what they import");
  assert.deepEqual(packages(sources, ["examples/table.tsx"]), ["@base-ui/react", "@tanstack/react-table", "react"]);
});

test("sources.ts: imports in every form, and what is not one", () => {
  const files = {
    "a.tsx": `"use client";\nimport A, { type B, C as D } from "./b";\nimport type { E } from "./b";\nimport * as all from './c.ts';\nimport "./d";\nexport { F as G, type H } from "./e";\nexport * from "./f";\nimport {\n  I,\n  J, // the last\n} from "./e";\nimport x from "pkg/deep";\nimport "@scope/name/style.css";\nimport type T from "types";\n`,
    "b.tsx": "", "c.ts": "", "d.ts": "", "e.tsx": "", "f/x.ts": "", "f.ts": `// import { a } from "./gone";\n/*\nimport { a } from "./gone";\n*/\nconst text = \`\nimport { a } from "./gone";\n\`;\nconst url = "https://example.com"; const from = "./gone";\nexport const Text = () => <p>Don't</p>;\n`,
    "f/y.ts": `import { x } from "./x";\nimport { b } from "../b";`,
  };
  assert.deepEqual(importsOf(files, "a.tsx"), [{ path: "b.tsx", names: ["default", "B", "C", "E"] }, { path: "c.ts", names: ["*"] }, { path: "d.ts", names: [] }, { path: "e.tsx", names: ["F", "H", "I", "J"] }, { path: "f.ts", names: ["*"] }]);
  assert.deepEqual(packages(files, ["a.tsx"]), ["@scope/name", "pkg", "types"]);
  assert.deepEqual(importsOf(files, "f.ts"), []);
  assert.deepEqual(closure(files, ["f/y.ts"]), ["f/x.ts", "b.tsx", "f/y.ts"]);
  const crlf = Object.fromEntries(Object.entries(files).map(([path, text]) => [path, `\uFEFF${text.replaceAll("\n", "\r\n")}`]));
  assert.deepEqual(closure(crlf, ["a.tsx"]), closure(files, ["a.tsx"]), "line endings and a BOM change nothing");
});

test("sources.ts: an unknown path, one outside and a circle are errors that name it", () => {
  assert.throws(() => closure(sources, ["nope.tsx"]), /nope\.tsx is not one/);
  assert.throws(() => closure(sources, ["constructor"]), /constructor is not one/);
  assert.throws(() => packages(sources, ["nope.tsx"]), /nope\.tsx/);
  assert.throws(() => closure({ "a.tsx": 'import "./b";' }, ["a.tsx"]), /a\.tsx imports \.\/b, which is not one/);
  assert.throws(() => closure({ "a.tsx": 'import "../a";' }, ["a.tsx"]), /outside the components/);
  assert.throws(() => closure({ "a.ts": 'import "./b";', "b.ts": 'export * from "./c";', "c.ts": 'import type { B } from "./b";' }, ["a.ts"]), /b\.ts → c\.ts → b\.ts/);
  assert.throws(() => closure({ "a.ts": 'import "./a";' }, ["a.ts"]), /a\.ts → a\.ts/);
});

test("sources.ts: exported names of a component, a showcase and a user's file, or null when they cannot be known", () => {
  assert.deepEqual(exportsOf(sources["field.tsx"]).sort(), ["Field", "FieldControl", "FieldDescription", "FieldDescriptionProps", "FieldError", "FieldErrorProps", "FieldItem", "FieldLabel", "FieldLabelProps", "FieldProps"]);
  assert.deepEqual(exportsOf(stored.button), ["Default", "Soft", "Outline", "Ghost", "Disabled", "FocusableWhenDisabled", "RenderedAsDiv"]);
  for (const [text, names] of [
    ["", []], ["const a = 1;", []], ["module.exports = {};", []],
    ["export { a as b, type C, d };", ["b", "C", "d"]], ["export {\n  a,\n  b as default, // why\n} from './x';", ["a", "default"]], ["export type { A, B as C } from \"./x\";", ["A", "C"]],
    ["export type A = 1;\nexport interface B {}\nexport enum C {}\nexport const enum D {}\nexport declare const E: 1;\nexport abstract class F {}", ["A", "B", "C", "D", "E", "F"]],
    ["export function a(): void;\nexport function a() {}\nexport async function b() {}\nexport function* c() {}\nexport let d = 1;\nexport default function E() {}", ["a", "b", "c", "d", "default"]],
    ["export * as all from \"./x\";", ["all"]],
    ["// export const A = 1;\n/*\nexport const B = 1;\n*/\nconst t = `\nexport const C = 1;\n`;\nexport const D = \"/*\";\nexport const E = 1;", ["D", "E"]],
    ["\uFEFFexport const A = 1;\r\nexport const B = 1;\r\n", ["A", "B"]],
    ["export * from \"./x\";", null], ["export const A = 1;\nexport * from \"./x\";", null], ["export type * from \"./x\";", null], ["export const { a, b } = c;", null], ["export const Düğme = 1;\nexport { a as Çay, 名 };", ["Düğme", "Çay", "名"]],
    ["export const A = 1, B = 2;", null], ["export const A = f(1, 2),\n  B = 2;", null], ["export let a, b;", null], ["export let a, b\nf()", null],
    ["export const A = React.forwardRef<HTMLElement, Props>(function A() {});\nexport const B: Record<string, C> = {}\nconst c = 1, d = 2;\nexport const E = f<\n  X,\n  Y\n>(1)", ["A", "B", "E"]],
    // Lines that look like an export and are none: X may never be claimed.
    ["const t = `a ${`\nexport const X = 1;\n`} b`;", null], ["const T = () => <p>`</p>;\nconst t = `\nexport const X = 1;\n`;", null], ["const T = () => <p>don't</p> /* it's\nexport const X = 1;\n*/;", null],
    ["const T = () => <p>\nexport const X = 1\n</p>;", null], ["const T = () => (\n<p>\nexport const X = 1\n</p>\n);", []], ["export const T = () => {\n  return <p>\nexport const X = 1\n</p>;\n};", ["T"]],
    ["declare module \"x\" {\nexport const X: 1;\n}\nexport const A = 1;", ["A"]], ["namespace N {\n  export const X = 1;\n}", []],
    // Real ones that it does not read, so it does not say that they are missing either.
    ["  export const A = 1;", null], ["const a = 1; export { a };", null], ["export { a as \"b c\" };", null], ["export const A = (1;", null], ["export const [a] = c;", null], ["export = a;", null], ["export import a = b;", null],
  ]) assert.deepEqual(exportsOf(text), names, text);
});

/* ---------- types ---------- */

test("types: every use in component-types.tsx, and each family alone with only the files it brings along", () => {
  const dir = realpathSync(mkdtempSync(join(tmpdir(), "bambiui-components-")));
  try {
    const alone = Object.entries(families).map(([id, { alone }]) => {
      for (const path of closure(sources, [`${id}.tsx`])) { mkdirSync(dirname(join(dir, id, "components/bui", path)), { recursive: true }); writeFileSync(join(dir, id, "components/bui", path), sources[path]); }
      writeFileSync(join(dir, id, "use.tsx"), alone);
      return join(dir, id, "use.tsx");
    });
    const paths = Object.fromEntries([["react", "@types/react"], ["react-dom", "@types/react-dom"]].flatMap(([name, types]) => [[name, [folder(types)]], [`${name}/*`, [`${folder(types)}/*`]]]));
    paths["@base-ui/react/*"] = [`${realpathSync(join(root, "node_modules/@base-ui/react"))}/*`];
    const program = ts.createProgram([join(here, "component-types.tsx"), ...converted.map(id => join(here, `components/examples/${id}.tsx`)), ...alone], {
      noEmit: true, strict: true, exactOptionalPropertyTypes: true, noUncheckedIndexedAccess: true, skipLibCheck: true, types: [], paths,
      jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.ESNext, moduleResolution: ts.ModuleResolutionKind.Bundler, target: ts.ScriptTarget.ES2022,
    });
    assert.deepEqual(ts.getPreEmitDiagnostics(program).map(d => `${d.file?.fileName.replace(/^.*\/(?=.*\/)/, "")}:${d.file?.getLineAndCharacterOfPosition(d.start).line + 1} ${ts.flattenDiagnosticMessageText(d.messageText, "\n")}`), []);
    const files = program.getSourceFiles().map(({ fileName }) => fileName);
    assert.deepEqual(used(files, "@types/react"), [folder("@types/react")], "one version of React's types");
    assert.deepEqual(used(files, "react"), [], "and none of its own");
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

/* ---------- markup ---------- */

const references = ["for", "aria-labelledby", "aria-describedby", "aria-controls", "aria-owns", "aria-activedescendant", "aria-details", "aria-errormessage", "list", "form"];
/**
 * What the page holds, one line per element. An id made by React's useId gets the number of its place, everywhere the same one,
 * and a reference also names the element it leads to, so ids may differ between two pages but not what they connect.
 */
function picture({ window: { document } }) {
  const generated = /_r_[0-9a-z]+_|:r[0-9a-z]+:|«r[0-9a-z]+»/g, all = [...document.body.querySelectorAll("*")], numbers = new Map(), places = new Map();
  all.forEach((element, place) => {
    if (!element.id) return;
    if (!places.has(element.id)) places.set(element.id, place);
    for (const [id] of element.id.matchAll(generated)) if (!numbers.has(id)) numbers.set(id, numbers.size);
  });
  const stable = value => value.replace(generated, id => `#${numbers.get(id) ?? "?"}`);
  const lines = (node, indent) => {
    if (node.nodeType === 3) return node.data ? [indent + JSON.stringify(node.data)] : [];
    if (node.nodeType !== 1) return [];
    const attributes = [...node.attributes].map(({ name, value }) => `${name}="${references.includes(name) ? value.split(/\s+/).filter(Boolean).map(id => `${stable(id)} → ${places.get(id) ?? "nothing"}`).join(", ") : stable(value)}"`).sort();
    const now = [typeof node.value === "string" && node.localName !== "li" && `value ${JSON.stringify(node.value)}`, node.checked && "checked", node === document.activeElement && "focused"].filter(Boolean);
    return [`${indent}<${[node.localName, ...attributes].join(" ")}>${now.map(word => ` [${word}]`).join("")}`, ...[...node.childNodes].flatMap(child => lines(child, `${indent}  `))];
  };
  return lines(document.body, "").join("\n");
}

/** What opens a popup or a part of a showcase, where it is not this: a button that says so. */
const opens = { toast: "button", tooltip: "button", kbd: "button", "preview-card": "a", "context-menu": ".bui-context-menu-area, [aria-haspopup]" };
/** What else can be used: each control gets text, or arrow keys and a click, and then loses focus. */
const uses = "input:not([type=hidden]), textarea, button, [tabindex='0']";
/** Pictures of all variants of these families, closed, after each opening and after each use, in one page. So a prop that acts only later shows too. */
async function pictures(which, families) {
  const on = page(), { h, window, $$, settled } = on, taken = {};
  for (const id of families) {
    const opener = opens[id] ?? "[aria-haspopup], [role=combobox], [aria-expanded]";
    await on.show(h("div", null, Object.entries(window[which][id]).map(([name, Example]) => h("section", { key: name, "data-variant-name": name }, h(Example)))));
    taken[`${id}, closed`] = picture(on);
    for (const [i, element] of $$(opener).entries()) {
      if (!element.isConnected || element.disabled || element.getAttribute("aria-disabled") === "true") continue;
      await on.focus(element);
      await on.click(element, element.matches(".bui-context-menu-area") ? "contextmenu" : "click");
      if (element.tagName === "INPUT") await on.key("ArrowDown", element);
      taken[`${id}, ${element.closest("section")?.dataset.variantName}, opened by ${i}`] = picture(on);
      await on.key("Escape");
    }
    for (const [i, control] of $$(uses).entries()) {
      if (!control.isConnected || control.disabled || control.closest(opener)) continue;
      const what = `${id}, ${control.closest("section")?.dataset.variantName}, used ${i}`, writes = control.matches("input:not([type=checkbox], [type=radio], [type=range]), textarea") && !control.readOnly;
      await on.focus(control);
      if (writes) await on.type(control, "1");
      else for (const key of ["ArrowDown", "ArrowRight"]) await on.key(key);
      taken[`${what}, on`] = picture(on);
      if (writes) await on.type(control, "");
      else await on.click(control);
      window.document.activeElement.blur();
      await settled();
      taken[`${what}, left`] = picture(on);
    }
    await on.clear();
  }
  return { taken, errors: on.errors };
}

test("markup: a family with a component renders each showcase as it was stored, and the example file of the others is the stored text", async () => {
  for (const id of ids.filter(id => !converted.includes(id))) assert.equal(sources[`examples/${id}.tsx`], stored[id], `${id}: change components/examples/${id}.tsx and its text in showcases.json together`);
  for (const id of converted) assert.deepEqual(exportsOf(sources[`examples/${id}.tsx`]), exportsOf(stored[id]), `${id}: the variants and their order`);
  const [before, now] = await Promise.all(["stored", "current"].map(which => pictures(which, converted)));
  assert.deepEqual(Object.keys(now.taken), Object.keys(before.taken));
  for (const id of converted) if (/\.Popup\b/.test(stored[id])) assert.ok(Object.keys(before.taken).some(what => what.startsWith(`${id}, `) && before.taken[what] !== before.taken[`${id}, closed`]), `${id}: no popup opened, so none was compared`);
  for (const [what, text] of Object.entries(before.taken)) assert.equal(now.taken[what], text, `${what}: the markup is not that of showcases.json`);
  assert.deepEqual([before.errors, now.errors], [[], []]);
});

test("markup: the comparison lets ids differ, but not what they connect", async () => {
  const on = page(), { h, $, $$ } = on;
  await on.show(h("div", null, h(on.window.current.field.Default), h(on.window.current.field.Invalid)));
  const whole = picture(on), linked = references.flatMap(name => $$(`.bui-field [${name}]`).map(element => [name, element]));
  assert.deepEqual([...new Set(linked.map(([name]) => name))].sort(), ["aria-describedby", "aria-labelledby", "for"].filter(name => $(`[${name}]`)).sort());
  assert.ok(linked.length >= 4, "labels, a description and an error");
  for (const [name, element] of linked) {
    const right = element.getAttribute(name);
    for (const wrong of ["base-ui-_r_zz_", "", ...$$("[id]").map(({ id }) => id).filter(id => id !== right)]) {
      element.setAttribute(name, wrong);
      assert.notEqual(picture(on), whole, `${name}="${wrong}" in place of "${right}"`);
    }
    element.setAttribute(name, right);
    assert.equal(picture(on), whole);
  }
  const renamed = value => value.replace(/_r_([0-9a-z]+)_|:r([0-9a-z]+):/g, (_, a, b) => `_r_9${a ?? b}_`);
  for (const name of ["id", ...references]) for (const element of $$(`[${name}]`)) element.setAttribute(name, renamed(element.getAttribute(name)));
  assert.equal(picture(on), whole, "all ids renamed together");
});

/* ---------- each part ---------- */

for (const [id, { parts, same = {} }] of Object.entries(families)) test(`${id}: ref, className, style, attributes, handlers and render on every wrapped part`, async t => {
  const on = page(), { h, $ } = on;
  for (const [name, [own, tag, { inside, props, native, render: takesRender = !native } = {}]] of Object.entries(parts)) await t.test(name, async () => {
    const Part = on.components[id][name], show = more => on.show(h(inside ? on.components[id][inside] : on.window.React.Fragment, null, h(Part, { ...props, ...more })));
    const box = on.window.React.createRef(), seen = [], got = [];
    const part = { ref: box, style: { marginTop: "3px" }, "data-own": "yes", title: "Mine", onClick: event => seen.push(event.currentTarget) };
    await show({ ...part, className: "mine" });
    const element = $(`.${own}`);
    assert.equal(element?.localName, tag);
    assert.ok(box.current === element, "the ref is the element");
    assert.equal(element.className, `${own} mine`, "ours first, then the app's");
    assert.deepEqual([element.style.marginTop, element.dataset.own, element.title], ["3px", "yes", "Mine"]);
    await on.click(element);
    assert.ok(seen.length === 1 && seen[0] === element, "the handler runs once, on the element");
    await show({});
    assert.equal($(`.${own}`).className, own);
    if (native) {
      await show({ className: () => "mine" });
      assert.match(on.errors.splice(0).join(), /className/, "a part that takes a function is not a native one");
    } else {
      await show({ className: state => { got.push(state); return "mine"; } });
      assert.equal($(`.${own}`).className, `${own} mine`);
      assert.equal(typeof got[0].disabled, "boolean", "a function gets the state of the part");
      await show({ className: () => undefined });
      assert.equal($(`.${own}`).className, own);
    }
    if (takesRender) for (const render of [h(tag, { "data-rendered": "" }), props => h(tag, { ...props, "data-rendered": "" })]) {
      await on.clear();
      await show({ ...part, ref: element => { box.current = element; }, className: "mine", render });
      assert.ok(box.current?.matches(`${tag}[data-rendered][data-own=yes]`), "render gives the element, and the ref is that one");
      assert.equal(box.current.className, `${own} mine`);
      await on.click(box.current);
      assert.ok(seen.pop() === box.current);
    }
    await on.clear();
    assert.equal(box.current, null);
  });
  for (const [name, original] of Object.entries(same)) assert.ok(on.components[id][name] === original(on), `${name} is unchanged`);
  assert.deepEqual(on.errors, []);
});

test("button: variant, disabled with focus, another element by key, and a trigger of every popup", async t => {
  const on = page(), { h, $, $$, Base } = on, { Button } = on.components.button;
  let clicks = 0;
  const onClick = () => { clicks++; };
  await t.test("variant sets data-variant, and one written by hand wins", async () => {
    for (const variant of ["soft", "outline", "ghost"]) { await on.show(h(Button, { variant })); assert.equal($("button").dataset.variant, variant); }
    await on.show(h(Button));
    assert.ok(!$("button").hasAttribute("data-variant"));
    await on.show(h(Button, { variant: "soft", "data-variant": "own" }));
    assert.equal($("button").dataset.variant, "own");
  });
  await t.test("focusableWhenDisabled keeps focus and blocks the click", async () => {
    await on.show(h(Button, { onClick, focusableWhenDisabled: true }, "Save"));
    await on.focus($("button"));
    await on.click($("button"));
    assert.equal(clicks, 1);
    await on.show(h(Button, { onClick, focusableWhenDisabled: true, disabled: true }, "Saving"));
    const button = $("button");
    assert.deepEqual([button.disabled, button.getAttribute("aria-disabled"), button.tabIndex, on.window.document.activeElement === button], [false, "true", 0, true]);
    await on.click(button);
    await on.key("Enter");
    assert.equal(clicks, 1);
    await on.show(h(Button, { onClick, disabled: true }, "Save"));
    assert.equal($("button").disabled, true);
  });
  await t.test("a div has the role and the keys, and preventBaseUIHandler stops them", async () => {
    await on.clear();
    clicks = 0;
    let stop = false;
    await on.show(h(Button, { nativeButton: false, render: h("div"), onClick, onKeyDown: event => { if (stop) event.preventBaseUIHandler(); } }, "Custom"));
    const div = $("div[role=button]");
    assert.equal(div.tabIndex, 0);
    await on.focus(div);
    await on.key("Enter");
    await on.key(" ");
    assert.equal(clicks, 2);
    stop = true;
    await on.key("Enter");
    assert.equal(clicks, 2);
  });
  for (const [name, role] of [["Dialog", "dialog"], ["AlertDialog", "alertdialog"], ["Drawer", "dialog"], ["Popover", "dialog"], ["Menu", "menu"], ["Tooltip"]]) await t.test(`${name}: a trigger that is a Button`, async () => {
    await on.clear();
    const Part = Base[name], around = Part.Positioner ?? Part.Viewport, popup = h(Part.Popup, { className: "popup" }, "Hello"), box = on.window.React.createRef();
    await on.show(h(Part.Root, null, h(Part.Trigger, { ref: box, render: h(Button, { variant: "soft" }) }, "Open"), h(Part.Portal, null, around ? h(around, null, popup) : popup)));
    const trigger = $(".bui-button");
    assert.ok(box.current === trigger && trigger.dataset.variant === "soft");
    assert.equal($$(".popup").length, 0);
    await on.focus(trigger);
    if (role) await on.click(trigger);
    assert.equal($$(`.popup${role ? `[role=${role}]` : ""}`).length, 1, "it opened");
    if (role) assert.ok(trigger.hasAttribute("data-popup-open"));
    await on.key("Escape");
  });
  await on.clear();
  assert.deepEqual(on.errors, []);
});

test("input: controlled and not, with the details of a change; cancel() keeps a Field from checking it", async () => {
  const on = page(), { h, $ } = on, { Input } = on.components.input, { Field, FieldError } = on.components.field, changes = [];
  await on.show(h(Input, { defaultValue: "a", onValueChange: (value, details) => changes.push([value, details.reason, details.event.type, typeof details.cancel]) }));
  await on.type($("input"), "ab");
  assert.equal($("input").value, "ab");
  assert.deepEqual(changes, [["ab", "none", "input", "function"]]);
  await on.clear();
  function Controlled() {
    const [value, set] = on.window.React.useState("1");
    return h(Input, { value, onValueChange: next => set(next.replace(/\D/g, "")) });
  }
  await on.show(h(Controlled));
  await on.type($("input"), "12x");
  assert.equal($("input").value, "12");
  await on.clear();
  // As in Base UI, the text stays: only a controlled value can refuse it.
  for (const cancel of [false, true]) {
    let after;
    await on.show(h(Field, { validationMode: "onChange", validate: () => "Wrong." }, h(Input, { onValueChange: (value, details) => { if (cancel) details.cancel(); after = details.isCanceled; } }), h(FieldError)));
    await on.type($("input"), "z");
    assert.deepEqual([after, $("input").value, $(".bui-field-error")?.textContent], [cancel, "z", cancel ? undefined : "Wrong."]);
    await on.clear();
  }
  const natives = [];
  await on.show(h(Input, { defaultValue: "", onChange: event => { natives.push(event.target.value); event.preventBaseUIHandler(); }, onValueChange: value => changes.push(value) }));
  await on.type($("input"), "z");
  assert.deepEqual([natives, changes.length], [["z"], 1], "the native event comes first and can stop ours");
  assert.deepEqual(on.errors, []);
});

test("field: label, description and error belong to the control, whatever the control is", async t => {
  const on = page(), { h, $, $$, Base } = on, { Field, FieldControl, FieldLabel, FieldDescription, FieldError, FieldItem } = on.components.field;
  const named = element => [...$$("label").filter(label => label.htmlFor && label.htmlFor === element.id), ...(element.getAttribute("aria-labelledby") ?? "").split(" ").map(id => id && on.window.document.getElementById(id)).filter(Boolean)].map(label => label.textContent);
  const parts = control => [h(FieldLabel, { key: 1 }, "Email"), h(on.window.React.Fragment, { key: 2 }, control), h(FieldDescription, { key: 3 }, "For receipts."), h(FieldError, { key: 4, match: true }, "Not an address.")];
  const controls = {
    FieldControl: [h(FieldControl), "input"], "a textarea": [h(FieldControl, { render: h("textarea") }), "textarea"], "a native select": [h(FieldControl, { render: h("select") }), "select"],
    Select: [h(Base.Select.Root, null, h(Base.Select.Trigger, null, "Pick")), "[role=combobox]"], Checkbox: [h(Base.Checkbox.Root), "[role=checkbox]"],
  };
  for (const [name, [control, selector]] of Object.entries(controls)) for (const [outer, Root] of [["Field", Field], ["Base UI's Field.Root", Base.Field.Root]]) await t.test(`${name} in ${outer}`, async () => {
    await on.clear();
    await on.show(h(Root, { invalid: true }, parts(control)));
    const element = $(selector);
    assert.ok(named(element).length && named(element).every(text => text === "Email"), "named by the label");
    assert.deepEqual(element.getAttribute("aria-describedby")?.split(" ").map(id => on.window.document.getElementById(id)?.className).sort(), ["bui-field-description", "bui-field-error"]);
    assert.equal(element.getAttribute("aria-invalid"), "true");
  });
  await t.test("match shows the error of the browser's own check, after blur", async () => {
    await on.clear();
    await on.show(h(Field, { validationMode: "onBlur" }, h(FieldLabel, null, "Company"), h(FieldControl, { required: true }), h(FieldError, { match: "valueMissing" }, "Enter your company.")));
    await on.type($("input"), "a");
    await on.type($("input"), "");
    assert.equal($(".bui-field-error"), null);
    await on.focus($("input"));
    $("input").blur();
    await on.settled();
    assert.equal($(".bui-field-error")?.textContent, "Enter your company.");
    assert.equal($("input").getAttribute("aria-invalid"), "true");
  });
  await t.test("validate gives the text of the error and takes it away", async () => {
    await on.clear();
    await on.show(h(Field, { validationMode: "onChange", validate: value => (value.length < 3 ? "At least 3 letters." : null) }, h(FieldLabel, null, "Name"), h(FieldControl), h(FieldError)));
    await on.type($("input"), "ab");
    assert.equal($(".bui-field-error")?.textContent, "At least 3 letters.");
    await on.type($("input"), "abc");
    assert.equal($(".bui-field-error"), null);
  });
  await t.test("options in FieldItems have a name each", async () => {
    await on.clear();
    await on.show(h(Field, null, h(Base.RadioGroup, { "aria-label": "Plan" }, ["Free", "Team"].map(name => h(FieldItem, { key: name }, h(Base.Radio.Root, { value: name }), h(FieldLabel, null, name))))));
    assert.deepEqual($$("[role=radio]").map(named).map(names => [...new Set(names)]), [["Free"], ["Team"]]);
  });
  assert.deepEqual(on.errors, []);
});
