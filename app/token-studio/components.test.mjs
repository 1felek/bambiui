/*
 * The component sources: what they export and import, their types, their markup beside the stored showcases, and each part in jsdom.
 * What they are in a server page is in server-components.test.mjs.
 * BAMBIUI_REACT=<folder> runs it with the React and the types installed there from scripts/react-18. See Reusable components in docs/token-studio.md.
 */
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { dirname, join, resolve, sep } from "node:path";
import { after, before, test } from "node:test";
import { build } from "esbuild";
import { JSDOM, VirtualConsole } from "jsdom";
import ts from "typescript";
import { converted, families, here, ids, root, sources, stored } from "./component-families.mjs";
import { create, included } from "./core.ts";
import { closure, exportsOf, importsOf, packages } from "./sources.ts";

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
    stdin: { resolveDir: here, loader: "tsx", contents: `import * as React from "react"; import * as ReactDOM from "react-dom"; import { createRoot, hydrateRoot } from "react-dom/client"; import * as Base from "@base-ui/react";
      ${Object.values(sets).flat().map(([line]) => line).join("\n")}
      Object.assign(window, { React, ReactDOM, createRoot, hydrateRoot, Base, ${Object.entries(sets).map(([name, lines]) => `${name}: { ${lines.map(([, entry]) => entry).join(", ")} }`).join(", ")} });` },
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
    /** Takes over the HTML of a server. */
    hydrate: async (html, element) => { const div = document.body.appendChild(document.createElement("div")); div.innerHTML = html; at = window.hydrateRoot(div, element); await settled(); },
    clear: async () => { at?.unmount(); at = undefined; await settled(); document.body.replaceChildren(); },
    click: async (element, type = "click") => {
      if (type === "click") { for (const name of ["pointerdown", "mousedown", "pointerup", "mouseup"]) element.dispatchEvent(new window[name.startsWith("pointer") ? "PointerEvent" : "MouseEvent"](name, { bubbles: true, cancelable: true, button: 0, pointerId: 1 })); if (element.click) element.click(); else element.dispatchEvent(new window.MouseEvent("click", { bubbles: true, cancelable: true })); }
      else element.dispatchEvent(new window.MouseEvent(type, { bubbles: true, cancelable: true, button: 2 }));
      await settled();
    },
    key: async (key, element = document.activeElement) => { for (const type of ["keydown", "keyup"]) element.dispatchEvent(new window.KeyboardEvent(type, { key, bubbles: true, cancelable: true })); await settled(); },
    type: async (element, value) => { Object.getOwnPropertyDescriptor(Object.getPrototypeOf(element), "value").set.call(element, value); element.dispatchEvent(new window.InputEvent("input", { bubbles: true, inputType: "insertText" })); await settled(); },
    choose: async (select, index) => { select.selectedIndex = index; for (const type of ["input", "change"]) select.dispatchEvent(new window.Event(type, { bubbles: true })); await settled(); },
    focus: async element => { element.focus(); await settled(); },
    /** Waits for what a longer timer of Base UI brings. */
    until: async (done, what) => { for (const end = Date.now() + 20_000; !done(); await new Promise(next => setTimeout(next, 5))) assert.ok(Date.now() < end, what); await settled(); },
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
  for (const [id, { parts, bare = [], same = {}, client = true }] of Object.entries(families)) {
    const path = `${id}.tsx`, text = sources[path], values = [...Object.keys(parts), ...bare, ...Object.keys(same)];
    assert.deepEqual(exportsOf(text).sort(), [...values, ...[...Object.keys(parts), ...bare].map(name => `${name}Props`)].sort(), id);
    assert.deepEqual(Object.keys(window.components[id]).sort(), values.sort(), `${id}: what the module really has`);
    assert.equal(/^"use client";\n/.test(text), client, `${id}: "use client"`);
    assert.deepEqual([...stored[id].matchAll(/>\s*([A-Z][^<>{}]+?)\s*</g)].map(([, words]) => words).filter(words => new RegExp(`(?<!\\w)${words.replace(/[^\w\s]/g, "\\$&")}(?!\\w)`).test(text)), [], `${id}: text of a showcase`);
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
 * `known` are entries of `differences` to undo; those that were there are added to `met`.
 */
function picture({ window: { document } }, known = [], met = new Set()) {
  const undone = (element, what) => known.some(one => one.length === 2 && one[1] === what && element.matches(one[0]) && met.add(one));
  const gone = element => known.filter(one => one.length === 3 && element.matches(one[0]) && met.add(one)).map(([, name, value]) => ({ name, value }));
  const generated = /_r_[0-9a-z]+_|:r[0-9a-z]+:|«r[0-9a-z]+»|_R_[0-9a-zA-Z]+_|:R[0-9a-zA-Z]+:/g, all = [...document.body.querySelectorAll("*")], numbers = new Map(), places = new Map();
  all.forEach((element, place) => {
    if (!element.id || undone(element, "id")) return;
    if (!places.has(element.id)) places.set(element.id, place);
    for (const [id] of element.id.matchAll(generated)) if (!numbers.has(id)) numbers.set(id, numbers.size);
  });
  const stable = value => value.replace(generated, id => `#${numbers.get(id) ?? "?"}`);
  const lines = (node, indent) => {
    if (node.nodeType === 3) return node.data ? [indent + JSON.stringify(node.data)] : [];
    if (node.nodeType !== 1) return [];
    const attributes = [...[...node.attributes].filter(({ name }) => !undone(node, name)), ...gone(node)].map(({ name, value }) => `${name}="${references.includes(name) ? value.split(/\s+/).filter(Boolean).map(id => `${stable(id)} → ${places.get(id) ?? "nothing"}`).join(", ") : stable(value)}"`).sort();
    const now = [typeof node.value === "string" && node.localName !== "li" && `value ${JSON.stringify(node.value)}`, node.checked && "checked", node === document.activeElement && "focused"].filter(Boolean);
    // Text that React wrote in two pieces is one text. A server puts a comment between them.
    const children = [...node.childNodes].filter(child => child.nodeType !== 8).reduce((all, child) => { const last = all.at(-1); return child.nodeType === 3 && last?.nodeType === 3 ? [...all.slice(0, -1), { nodeType: 3, data: last.data + child.data }] : [...all, child]; }, []);
    return [`${indent}<${[undone(node, "<div>") ? "div" : node.localName, ...attributes].join(" ")}>${now.map(word => ` [${word}]`).join("")}`, ...children.flatMap(child => lines(child, `${indent}  `))];
  };
  return lines(document.body, "").join("\n");
}

const trigger = ['button.bui-button[tabindex="0"]:is([data-base-ui-tooltip-trigger], [data-trigger-disabled])', "tabindex"];
/** All that our markup may have different from the stored one, by family: a selector, and an attribute that is new there, with its value one that is gone, or the element it was. Each has to occur. */
const differences = {
  // The trigger is a `Button`, which writes the tab index that a button has anyway, as every other popup's trigger does.
  tooltip: [[...trigger]], kbd: [[...trigger]],
  // Outside a `Field` it is Base UI's control too, which has an id of its own and says that it is disabled.
  "native-select": [['.bui-native-select > select[id^="base-ui-"]:not([aria-labelledby])', "id"], ['.bui-native-select > select:disabled[data-disabled=""]', "data-disabled"]],
  // `SpinnerStatus` is always a `span`. One of eight variants was a `div`; the CSS makes both `display: flex`.
  spinner: [['span.bui-spinner-status[data-orientation="vertical"][role="status"]', "<div>"]],
  // The app's own button that adds a toast is a `Button`, with the tab index of the triggers above.
  toast: [['section > button.bui-button[tabindex="0"]', "tabindex"]],
};
/** What opens a popup or a part of a showcase, where it is not this: a button that says so. */
const opens = { toast: "button", tooltip: "button", kbd: "button", "preview-card": "a", "context-menu": ".bui-context-menu-area, [aria-haspopup]" };
/** What else can be used: each control gets text, another option, or arrow keys and a click, and then loses focus. */
const uses = "input:not([type=hidden]), textarea, select, button, [tabindex='0']";
/** Pictures of all variants of these families, closed, after each opening and after each use, in one page. So a prop that acts only later shows too. */
async function pictures(which, families) {
  const on = page(), { h, window, $, $$, settled } = on, taken = {}, met = new Set(), known = which === "current" ? differences : {};
  for (const id of families) {
    const opener = opens[id] ?? "[aria-haspopup], [role=combobox], [aria-expanded]";
    await on.show(h("div", null, Object.entries(window[which][id]).map(([name, Example]) => h("section", { key: name, "data-variant-name": name }, h(Example)))));
    taken[`${id}, closed`] = picture(on, known[id], met);
    for (const [i, element] of $$(opener).entries()) {
      if (!element.isConnected || element.disabled || element.getAttribute("aria-disabled") === "true") continue;
      const what = `${id}, ${element.closest("section")?.dataset.variantName}`;
      const outside = $$(opener);
      await on.focus(element);
      if (id === "preview-card") await on.until(() => $(".bui-preview-card-popup"), "it opens after its delay");
      if (["tooltip", "kbd", "preview-card"].includes(id)) taken[`${what}, focused ${i}`] = picture(on, known[id], met);
      await on.click(element, element.matches(".bui-context-menu-area") ? "contextmenu" : "click");
      if (element.tagName === "INPUT") await on.key("ArrowDown", element);
      taken[`${what}, opened by ${i}`] = picture(on, known[id], met);
      for (const [k, inner] of $$(opener).filter(one => !outside.includes(one) && !one.disabled && one.getAttribute("aria-disabled") !== "true").entries()) {
        await on.focus(inner);
        await on.click(inner);
        taken[`${what}, opened by ${i}, in it ${k}`] = picture(on, known[id], met);
        await on.key("Escape");
      }
      await on.click($(".bui-dialog-backdrop") ?? window.document.body);
      taken[`${what}, pressed outside ${i}`] = picture(on, known[id], met);
      await on.key("Escape");
    }
    // A tab stop that is new here has nothing to be compared with; the test of its family has it.
    const added = control => !control.matches("button") && (known[id] ?? []).some(([selector, what]) => what === "tabindex" && control.matches(selector));
    for (const [i, control] of $$(uses).filter(control => !added(control)).entries()) {
      if (!control.isConnected || control.disabled || control.closest(opener)) continue;
      const what = `${id}, ${control.closest("section")?.dataset.variantName}, used ${i}`, writes = control.matches("input:not([type=checkbox], [type=radio], [type=range]), textarea") && !control.readOnly;
      await on.focus(control);
      if (writes) await on.type(control, "1");
      else if (control.matches("select")) await on.choose(control, control.options.length - 1);
      else for (const key of ["ArrowDown", "ArrowRight"]) await on.key(key);
      taken[`${what}, on`] = picture(on, known[id], met);
      if (writes) await on.type(control, "");
      else await on.click(control);
      window.document.activeElement.blur();
      await settled();
      taken[`${what}, left`] = picture(on, known[id], met);
    }
    await on.clear();
  }
  return { taken, met, errors: on.errors };
}

test("markup: a family with a component renders each showcase as it was stored, and the example file of the others is the stored text", async () => {
  for (const id of ids.filter(id => !converted.includes(id))) assert.equal(sources[`examples/${id}.tsx`], stored[id], `${id}: change components/examples/${id}.tsx and its text in showcases.json together`);
  for (const id of converted) assert.deepEqual(exportsOf(sources[`examples/${id}.tsx`]), exportsOf(stored[id]), `${id}: the variants and their order`);
  const [before, now] = await Promise.all(["stored", "current"].map(which => pictures(which, converted)));
  assert.deepEqual(Object.keys(now.taken), Object.keys(before.taken));
  for (const id of converted) if (/\.Popup\b/.test(stored[id])) assert.ok(Object.keys(before.taken).some(what => what.startsWith(`${id}, `) && / class="bui-[a-z-]+-popup"/.test(before.taken[what])), `${id}: no popup opened, so none was compared`);
  for (const [what, role] of [["dialog, Nested", "dialog"], ["menu, Submenu", "menu"]]) assert.ok(Object.entries(before.taken).some(([name, text]) => name.startsWith(what) && text.split(` role="${role}"`).length === 3), `${what}: the one inside opened too`);
  for (const [what, text] of Object.entries(before.taken)) assert.equal(now.taken[what], text, `${what}: the markup is not that of showcases.json`);
  assert.deepEqual(Object.values(differences).flat().filter(one => !now.met.has(one)), [], "a difference that is not there any more");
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

/* ---------- rendered on a server ---------- */

test("rendered to HTML without a browser, and taken over by React there: each showcase, with the same markup and not a word in the console", async () => {
  const result = await build({
    stdin: { resolveDir: here, loader: "tsx", contents: `import * as React from "react"; import { renderToString, version } from "react-dom/server"; export { React, renderToString, version };
      ${converted.map((id, i) => `import * as e${i} from "./components/examples/${id}";`).join("\n")}
      export const examples = { ${converted.map((id, i) => `${JSON.stringify(id)}: e${i}`).join(", ")} };` },
    bundle: true, write: false, metafile: true, absWorkingDir: root, format: "cjs", platform: "node", jsx: "automatic", define: { "process.env.NODE_ENV": '"development"' }, logLevel: "error", alias: { react: folder("react"), "react-dom": folder("react-dom") },
  });
  const files = Object.keys(result.metafile.inputs).map(path => resolve(root, path)), said = [], say = (...words) => said.push(words.join(" ")), built = { exports: {} };
  for (const name of ["react", "react-dom"]) assert.deepEqual(used(files, name), [folder(name)], name);
  new Function("require", "module", "exports", "console", result.outputFiles[0].text)(createRequire(import.meta.url), built, built.exports, { ...console, error: say, warn: say });
  const { React, renderToString, version: served, examples } = built.exports, all = (react, modules) => react.createElement("div", null, Object.entries(modules).map(([name, Example]) => react.createElement("section", { key: name }, react.createElement(Example))));
  assert.equal(served, pins["react-dom"]);
  const on = page(), { window } = on;
  for (const id of converted) {
    const html = renderToString(all(React, examples[id]));
    for (const [, [own, , { inside } = {}]] of Object.entries(families[id].parts)) if (!inside) assert.ok(html.includes(own), `${id}: ${own} is in the HTML`);
    await on.show(all(window.React, window.current[id]));
    const rendered = picture(on);
    await on.clear();
    await on.hydrate(html, all(window.React, window.current[id]));
    // A server writes styles without spaces.
    for (const element of on.$$("[style]")) if (element.style.cssText) element.setAttribute("style", element.style.cssText); else element.removeAttribute("style"); // only properties jsdom does not know
    assert.equal(picture(on), rendered, id);
    await on.clear();
    assert.deepEqual([said, on.errors], [[], []], id);
  }
});

/* ---------- each part ---------- */

for (const [id, { parts, same = {} }] of Object.entries(families)) test(`${id}: ref, className, style, attributes, handlers and render on every wrapped part`, async t => {
  const on = page(), { h, $ } = on;
  for (const [name, [own, tag, { inside, props, native, looks = {}, popup, keeps = true, at = `.${own.replaceAll(" ", ".")}`, render: takesRender = !native, state: field = "disabled" } = {}]] of Object.entries(parts)) await t.test(name, async () => {
    const Part = on.components[id][name], around = (inside ?? []).map(step => [step].flat()), all = Object.assign({}, ...Object.values(on.components));
    const found = () => $(at), mine = `${own} mine`.trim(), show = more => on.show(around.reduceRight((child, [outer, given]) => h(all[outer] ?? outer, given, child), h(Part, { ...props, ...more })));
    const box = on.window.React.createRef(), seen = [], got = [], named = element => element.getAttribute("class") ?? ""; // an svg has another className
    await on.clear();
    const part = { ref: box, style: { marginTop: "3px" }, "data-own": "yes", title: "Mine", onClick: event => seen.push(event.currentTarget) };
    await show({ ...part, className: "mine" });
    assert.deepEqual(on.errors, [], "its first render logs nothing");
    const element = found();
    assert.equal(element?.localName, tag);
    assert.ok(box.current === element, "the ref is the element");
    assert.equal(named(element), mine, "ours first, then the app's");
    assert.deepEqual([element.style.marginTop, element.dataset.own, element.getAttribute("title")], ["3px", "yes", "Mine"]);
    await on.click(element);
    assert.ok(seen.length === 1 && seen[0] === element, "the handler runs once, on the element");
    await show({});
    assert.equal(named(found()), own);
    for (const [prop, look] of Object.entries(looks)) {
      const [value, attribute, written] = Array.isArray(look) ? look : [look, `data-${prop}`, look === true ? "" : look];
      for (const [more, expected] of [[{}, written], ...(attribute === "class" ? [] : [[{ [attribute]: "own" }, "own"]])]) {
        await show({ [prop]: value, ...more });
        assert.equal(found().getAttribute(attribute), expected, `${prop}, and one written by hand wins`);
      }
    }
    // React says each of these once in a page, so what counts is what became of the element.
    const refused = async (more, prop) => {
      assert.deepEqual(on.errors, [], "nothing was logged before");
      await show({ ref: box, ...more });
      assert.deepEqual(on.errors.splice(0).filter(error => !error.includes(prop)), [], `only about ${prop}`);
      return box.current;
    };
    if (native) assert.equal((await refused({ className: () => "mine" }, "className")).getAttribute("class"), null, "a part that takes a function is not a native one");
    else {
      await show({ className: state => { got.push(state); return "mine"; } });
      assert.equal(found().className, mine);
      assert.equal(field ? typeof got[0][field] : typeof got[0], field ? "boolean" : "object", "a function gets the state of the part");
      await show({ className: () => undefined });
      assert.equal(found().className, own);
    }
    if (!takesRender) assert.equal((await refused({ render: () => h("section") }, "render"))?.localName, tag, "it takes `render`, so its row has to say so");
    else for (const render of [h(tag, { "data-rendered": "" }), props => h(tag, { ...props, "data-rendered": "" })]) {
      await on.clear();
      await show({ ...part, ref: element => { box.current = element; }, className: "mine", render });
      assert.ok(box.current?.matches(`${tag}[data-rendered][data-own=yes]`), "render gives the element, and the ref is that one");
      assert.equal(box.current.className, mine);
      await on.click(box.current);
      assert.ok(seen.pop() === box.current);
    }
    assert.equal(!!popup, name.endsWith("Popup"), "the row of a popup says what is around it");
    if (popup) for (const keepMounted of keeps ? [false, true] : [true]) {
      await on.clear();
      await on.show(h(on.components[id][around[0][0]], keeps ? null : around[0][1], h(Part, { portal: keeps ? { keepMounted } : { className: "portal" }, ...(popup === "positioner" && { positioner: { id: "own" } }) })));
      assert.equal(!!found(), keepMounted, "closed, `portal` gets all its props");
      if (!keeps) assert.ok(found().closest(".portal"), "`portal` gets all its props");
      if (keepMounted && popup === "positioner") assert.equal(found().parentElement.id, "own", "and so does `positioner`");
      else if (keepMounted) assert.equal(found().closest(".bui-positioner"), null, "a popup with a positioner has a row that says so");
    }
    await on.clear();
    assert.equal(box.current, null);
    assert.deepEqual(on.errors, []);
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

test("checkbox: a mark for each state, controlled and not, the label, a form and a group", async t => {
  const on = page(), { h, $, $$, Base } = on, { Checkbox, CheckboxLabel } = on.components.checkbox;
  const mark = () => $(".bui-checkbox-indicator path")?.getAttribute("d") ?? null, box = () => $("[role=checkbox]"), tick = "m3.5 8.5 3 3 6-7", dash = "M4 8h8";
  await t.test("a tick, a dash and nothing; `indicator` replaces both", async () => {
    for (const [props, shown, state] of [[{}, null, "false"], [{ checked: true }, tick, "true"], [{ indeterminate: true }, dash, "mixed"], [{ checked: true, indeterminate: true }, dash, "mixed"]]) {
      await on.clear();
      await on.show(h(Checkbox, { "aria-label": "All", ...props }));
      assert.deepEqual([mark(), box().getAttribute("aria-checked")], [shown, state]);
      assert.ok($$("svg").every(svg => svg.getAttribute("aria-hidden") === "true"));
    }
    for (const props of [{ checked: true }, { indeterminate: true }]) for (const [indicator, html] of [[h("b", null, "x"), "<b>x</b>"], [null, ""]]) {
      await on.clear();
      await on.show(h(Checkbox, { ...props, indicator }));
      assert.equal($(".bui-checkbox-indicator").innerHTML, html);
    }
  });
  await t.test("uncontrolled by a click, its label and Space, once each, with the details", async () => {
    await on.clear();
    const changes = [];
    await on.show(h(CheckboxLabel, null, h(Checkbox, { onCheckedChange: (checked, details) => changes.push([checked, typeof details.cancel]) }), "Weekly digest"));
    await on.click(box());
    await on.click($(".bui-checkbox-label"));
    await on.focus(box());
    await on.key(" ");
    assert.deepEqual(changes, [[true, "function"], [false, "function"], [true, "function"]]);
    assert.equal(mark(), tick);
    assert.equal(on.window.document.getElementById(box().getAttribute("aria-labelledby")), $("label"), "named by its label");
  });
  await t.test("`id` is that of the hidden input, for a label elsewhere; the ref is the box", async () => {
    await on.clear();
    const ref = on.window.React.createRef();
    await on.show(h("div", null, h("label", { htmlFor: "terms" }, "Terms"), h(Checkbox, { id: "terms", ref })));
    assert.deepEqual([$("#terms").localName, $("#terms").type, ref.current === box()], ["input", "checkbox", true]);
    await on.click($("label"));
    assert.equal(mark(), tick);
  });
  await t.test("controlled, cancelled, stopped, read-only and disabled", async () => {
    await on.clear();
    function Controlled() { const [checked, set] = on.window.React.useState(false); return h(Checkbox, { checked, onCheckedChange: set }); }
    await on.show(h(Controlled));
    await on.click(box());
    assert.equal(mark(), tick);
    for (const props of [{ checked: false }, { onCheckedChange: (_, details) => details.cancel() }, { onClick: event => event.preventBaseUIHandler() }, { readOnly: true }, { disabled: true }]) {
      await on.clear();
      await on.show(h(Checkbox, props));
      await on.click(box());
      assert.equal(box().getAttribute("aria-checked"), "false", Object.keys(props)[0]);
    }
    assert.equal(box().getAttribute("aria-disabled"), "true");
  });
  await t.test("in a form: name and value, required, disabled, reset", async () => {
    await on.clear();
    await on.show(h("form", null, h(Checkbox, { name: "terms", value: "yes", required: true }), h(Checkbox, { name: "news", defaultChecked: true, uncheckedValue: "no" }), h(Checkbox, { name: "off", defaultChecked: true, disabled: true })));
    const form = $("form"), sent = () => [...new on.window.FormData(form)], [terms, news] = $$("[role=checkbox]");
    assert.deepEqual([sent(), form.checkValidity()], [[["news", "on"]], false]);
    await on.click(terms);
    await on.click(news);
    assert.deepEqual([sent(), form.checkValidity()], [[["terms", "yes"], ["news", "no"]], true]);
    // Base UI's checkbox does not follow a reset: the input in it does, the box goes on showing what was chosen. Ours is the same, until Base UI changes.
    const reset = [];
    for (const Part of [Base.Checkbox.Root, Checkbox]) {
      await on.clear();
      await on.show(h("form", null, h(Part, { name: "a" }), h(Part, { name: "b", defaultChecked: true })));
      for (const one of $$("[role=checkbox]")) await on.click(one);
      $("form").reset();
      await on.settled();
      reset.push([[...new on.window.FormData($("form"))], $$("[role=checkbox]").map(one => one.getAttribute("aria-checked"))]);
    }
    assert.deepEqual(reset[1], reset[0]);
    assert.deepEqual(reset[1][0], [["b", "on"]], "the form has its first values");
  });
  await t.test("one for a whole group shows the dash by itself", async () => {
    await on.clear();
    await on.show(h(Base.CheckboxGroup, { allValues: ["a", "b"], defaultValue: ["a"] }, h(Checkbox, { parent: true }), h(Checkbox, { value: "a" }), h(Checkbox, { value: "b" })));
    assert.deepEqual([box().getAttribute("aria-checked"), mark()], ["mixed", dash]);
    await on.click(box());
    assert.deepEqual($$("path").map(path => path.getAttribute("d")), [tick, tick, tick]);
  });
  assert.deepEqual(on.errors, []);
});

test("native-select: props on the right element, the arrow, a Field and a form", async t => {
  const on = page(), { h, $, $$ } = on, { NativeSelect } = on.components["native-select"], { Field, FieldDescription, FieldError, FieldLabel } = on.components.field;
  const options = ["Free", "Team", "Pro"].map(name => h("option", { key: name }, name)), select = () => $("select"), around = () => $(".bui-native-select");
  await t.test("className on the select, wrapper on the span, `size` ours and `htmlSize` the browser's", async () => {
    const box = on.window.React.createRef();
    await on.show(h(NativeSelect, { ref: box, className: "mine", size: "small", wrapper: { className: "outside", title: "Around", "data-own": "1" } }, options));
    assert.ok(box.current === select() && select().parentElement === around() && around().localName === "span");
    assert.deepEqual([select().className, around().className, around().dataset.size, around().title, around().dataset.own, select().title, select().hasAttribute("size")], ["bui-input mine", "bui-native-select outside", "small", "Around", "1", "", false]);
    await on.show(h(NativeSelect, { size: "small", wrapper: { "data-size": "own", style: { width: "9px" } } }, options));
    assert.deepEqual([around().dataset.size, around().style.width, select().style.width], ["own", "9px", ""]);
    await on.show(h(NativeSelect, { htmlSize: 2 }, options));
    assert.deepEqual([select().size, around().hasAttribute("data-size")], [2, false]);
  });
  await t.test("the arrow, another one, none, and none with multiple", async () => {
    await on.show(h(NativeSelect, null, options));
    assert.equal($(".bui-native-select > svg").getAttribute("aria-hidden"), "true");
    await on.show(h(NativeSelect, { icon: h("svg", { id: "own" }) }, options));
    assert.deepEqual($$("svg").map(svg => svg.id), ["own"]);
    await on.show(h(NativeSelect, { icon: null }, options));
    assert.equal($("svg"), null);
    await on.clear();
    const chosen = [];
    await on.show(h("form", null, h(NativeSelect, { name: "plans", multiple: true, defaultValue: ["Free", "Pro"], onChange: event => chosen.push([...event.target.selectedOptions].map(option => option.value)) }, options)));
    assert.deepEqual([select().multiple, $("svg"), new on.window.FormData($("form")).getAll("plans")], [true, null, ["Free", "Pro"]]);
    select().options[1].selected = true;
    select().dispatchEvent(new on.window.Event("change", { bubbles: true }));
    assert.deepEqual(chosen, [["Free", "Team", "Pro"]]);
  });
  await t.test("controlled and not", async () => {
    await on.clear();
    function Controlled() { const [value, set] = on.window.React.useState("Free"); return h(NativeSelect, { value, onChange: event => { if (event.target.value !== "Pro") set(event.target.value); } }, options); }
    await on.show(h(Controlled));
    await on.choose(select(), 1);
    assert.equal(select().value, "Team");
    await on.choose(select(), 2);
    assert.equal(select().value, "Team", "the app refused it");
    await on.clear();
    await on.show(h(NativeSelect, { defaultValue: "Team" }, options));
    assert.equal(select().value, "Team");
    await on.choose(select(), 2);
    assert.equal(select().value, "Pro");
  });
  await t.test("in a form: value, required, disabled, reset", async () => {
    await on.clear();
    await on.show(h("form", null, h(NativeSelect, { name: "plan", required: true, defaultValue: "" }, h("option", { value: "" }, "Choose"), options), h(NativeSelect, { name: "off", disabled: true }, options)));
    const form = $("form"), sent = () => [...new on.window.FormData(form)];
    assert.deepEqual([sent(), form.checkValidity(), $$("select")[1].disabled], [[["plan", ""]], false, true]);
    await on.choose(select(), 2);
    assert.deepEqual([sent(), form.checkValidity()], [[["plan", "Team"]], true]);
    form.reset();
    assert.deepEqual([sent(), form.checkValidity(), select().value], [[["plan", ""]], false, ""]);
  });
  await t.test("in a Field: label, description, error, states, and the browser's own check", async () => {
    await on.clear();
    await on.show(h(Field, { validationMode: "onBlur" }, h(FieldLabel, null, "Plan"), h(NativeSelect, { required: true, defaultValue: "Team", className: state => (state.valid === false ? "wrong" : "") }, h("option", { value: "" }, "Choose"), options), h(FieldDescription, null, "Billed monthly."), h(FieldError, { match: "valueMissing" }, "Choose a plan.")));
    const texts = name => (select().getAttribute(name) ?? "").split(" ").map(id => on.window.document.getElementById(id)?.textContent);
    assert.deepEqual([select().labels[0]?.textContent, texts("aria-describedby")], ["Plan", ["Billed monthly."]]);
    await on.focus(select());
    await on.choose(select(), 0);
    select().blur();
    await on.settled();
    assert.deepEqual([texts("aria-describedby").sort(), select().getAttribute("aria-invalid"), select().className], [["Billed monthly.", "Choose a plan."], "true", "bui-input wrong"]);
    await on.clear();
    await on.show(h(Field, { disabled: true }, h(NativeSelect, null, options)));
    assert.equal(select().disabled, true);
  });
  assert.deepEqual(on.errors, []);
});

test("kbd and spinner: every look, what screen readers get, and what is written by hand wins", async () => {
  const on = page(), { h, $ } = on, { Kbd, KbdGroup, KbdHidden } = on.components.kbd, { Spinner, SpinnerHidden, SpinnerStatus } = on.components.spinner;
  const at = async (element, selector) => { await on.clear(); await on.show(element); return Object.fromEntries([...$(selector).attributes].map(({ name, value }) => [name, value])); };
  for (const size of ["small", "large"]) for (const variant of ["raised", "plain"]) assert.deepEqual(await at(h(Kbd, { size, variant }, "K"), "kbd"), { class: "bui-kbd", "data-size": size, "data-variant": variant });
  assert.deepEqual(await at(h(Kbd, null, "K"), "kbd"), { class: "bui-kbd" });
  assert.deepEqual(await at(h(Kbd, { size: "small", "data-size": "own" }), "kbd"), { class: "bui-kbd", "data-size": "own" });
  assert.deepEqual(await at(h(KbdGroup, { render: h("span"), title: "Go to inbox" }, h(Kbd, null, "G"), "then", h(Kbd, null, "I")), "span"), { class: "bui-kbd-group", title: "Go to inbox" });
  assert.equal($("span").textContent, "GthenI");
  assert.deepEqual(await at(h(Kbd, null, h("span", { "aria-hidden": "true" }, "⌘"), h(KbdHidden, null, "Command")), ".bui-kbd-hidden"), { class: "bui-kbd-hidden" });
  for (const size of ["small", "large"]) assert.deepEqual(await at(h(Spinner, { size, tone: "current" }), ".bui-spinner"), { class: "bui-spinner", "data-size": size, "data-tone": "current", "aria-hidden": "true" });
  assert.deepEqual(await at(h(Spinner), ".bui-spinner"), { class: "bui-spinner", "aria-hidden": "true" });
  assert.deepEqual(await at(h(Spinner, { "aria-hidden": "false", role: "img", "aria-label": "Loading" }), ".bui-spinner"), { class: "bui-spinner", "aria-hidden": "false", role: "img", "aria-label": "Loading" });
  assert.deepEqual(await at(h(SpinnerStatus, { orientation: "vertical" }, h(Spinner), h(SpinnerHidden, null, "Loading")), ".bui-spinner-status"), { class: "bui-spinner-status", "data-orientation": "vertical", role: "status" });
  assert.equal($("[role=status]").textContent, "Loading");
  assert.deepEqual(await at(h(SpinnerStatus, { role: "alert" }), ".bui-spinner-status"), { class: "bui-spinner-status", role: "alert" });
  assert.deepEqual(on.errors, []);
});

test("dialog: names, focus, closing, its own container, controlled and by a handle", async t => {
  const on = page(), { h, $, $$ } = on, { Button } = on.components.button, m = on.components.dialog, document = on.window.document;
  const popup = () => $("[role=dialog]"), trigger = () => $("#open"), open = h(m.DialogTrigger, { id: "open", render: h(Button, { variant: "outline" }) }, "Open");
  const inside = (props, ...more) => h(m.DialogPopup, props, h(m.DialogTitle, null, "Delete it?"), h(m.DialogDescription, null, "For everyone."), ...more, h(m.DialogActions, null, h(m.DialogClose, { id: "keep", render: h(Button) }, "Keep it")));
  const start = async element => { await on.clear(); await on.show(element); await on.focus(trigger()); await on.click(trigger()); };
  await t.test("the title names it, the description describes it; focus goes in and comes back", async () => {
    await start(h(m.Dialog, null, open, inside()));
    assert.deepEqual(["aria-labelledby", "aria-describedby"].map(name => document.getElementById(popup().getAttribute(name))?.textContent), ["Delete it?", "For everyone."]);
    assert.ok($(".bui-dialog-backdrop") && document.activeElement === $("#keep") && trigger().dataset.variant === "outline");
    for (const close of [() => on.key("Escape"), () => on.click($("#keep"))]) {
      await close();
      assert.ok(!popup() && document.activeElement === trigger(), "closed, and back at the trigger");
      await on.click(trigger());
    }
  });
  await t.test("no backdrop, or one with props; a container with its own mode; initialFocus and finalFocus", async () => {
    await start(h(m.Dialog, { modal: false }, open, inside({ backdrop: false })));
    assert.ok(popup() && !$(".bui-dialog-backdrop"));
    await on.clear();
    const dark = document.body.appendChild(document.createElement("div")), first = on.window.React.createRef();
    dark.dataset.buiMode = "dark";
    await on.show(h(m.Dialog, null, h("input", { id: "back" }), open, inside({ backdrop: { className: "dim", title: "Behind" }, portal: { container: dark }, initialFocus: first, finalFocus: () => $("#back") }, h("input", { ref: first }))));
    await on.click(trigger());
    assert.ok(dark.contains(popup()) && dark.contains($(".bui-dialog-backdrop.dim[title=Behind]")) && document.activeElement === first.current);
    await on.key("Escape");
    assert.ok(document.activeElement === $("#back"));
  });
  await t.test("controlled: the app can refuse to close, by reason", async () => {
    const reasons = [];
    function Controlled() {
      const [shown, set] = on.window.React.useState(false);
      return h(m.Dialog, { open: shown, onOpenChange: (next, details) => { reasons.push(details.reason); if (details.reason === "escape-key") details.cancel(); else set(next); } }, open, inside());
    }
    await start(h(Controlled));
    await on.key("Escape");
    assert.ok(popup(), "still open");
    await on.click($("#keep"));
    assert.equal(popup(), null);
    assert.deepEqual(reasons, ["trigger-press", "escape-key", "close-press"]);
  });
  await t.test("event.preventBaseUIHandler() on a part keeps it open, and a dialog in a dialog closes alone", async () => {
    await start(h(m.Dialog, null, open, h(m.DialogPopup, null, h(m.DialogTitle, null, "Outer"), h(m.DialogClose, { id: "stay", onClick: event => event.preventBaseUIHandler() }, "Stay"),
      h(m.Dialog, null, h(m.DialogTrigger, { id: "second" }, "More"), h(m.DialogPopup, { className: "second" }, h(m.DialogTitle, null, "Inner"), h(m.DialogClose, null, "Back"))))));
    await on.click($("#stay"));
    assert.equal($$("[role=dialog]").length, 1);
    await on.focus($("#second"));
    await on.click($("#second"));
    assert.ok($$("[role=dialog]").length === 2 && $(".second").contains(document.activeElement));
    await on.key("Escape");
    assert.ok($$("[role=dialog]").length === 1 && document.activeElement === $("#second"));
  });
  await t.test("a dialog in a dialog has no backdrop of its own, except with `forceRender`", async () => {
    for (const [backdrop, count] of [[undefined, 1], [{ forceRender: true }, 2]]) {
      await on.clear();
      await on.show(h(m.Dialog, { defaultOpen: true }, h(m.DialogPopup, null, h(m.Dialog, { defaultOpen: true }, h(m.DialogPopup, { backdrop })))));
      assert.deepEqual([$$("[role=dialog]").length, $$(".bui-dialog-backdrop").length], [2, count]);
    }
  });
  await t.test("a handle opens it from a trigger elsewhere, with its payload", async () => {
    const handle = m.createDialogHandle();
    await start(h("div", null, h(m.DialogTrigger, { id: "open", handle, payload: "INV-0042" }, "Pay"), h(m.Dialog, { handle }, ({ payload }) => h(m.DialogPopup, null, h(m.DialogTitle, null, payload)))));
    assert.equal($(".bui-dialog-title").textContent, "INV-0042");
    handle.close();
    await on.settled();
    assert.ok(!popup() && document.activeElement === trigger());
  });
  assert.deepEqual(on.errors, []);
});

/** Gives a page a size, and each trigger of a popup a place in the middle of it, which jsdom does not. */
function placed({ window }) {
  for (const [name, value] of [["clientWidth", 1000], ["clientHeight", 800]]) Object.defineProperty(window.document.documentElement, name, { value });
  window.Element.prototype.getBoundingClientRect = function () { return this.matches("[aria-haspopup], [data-base-ui-tooltip-trigger], .bui-preview-card-trigger, .bui-navigation-menu-trigger") ? new window.DOMRect(500, 400, 100, 30) : new window.DOMRect(); };
}
/** How far the popup, which has no size here, is from such a trigger, on its side. */
function distance(positioner) {
  const [x, y] = /translate\((\S+)px, (\S+)px\)/.exec(positioner.getAttribute("style")).slice(1).map(Number);
  return { bottom: y - 430, top: 400 - y, left: 500 - x, right: x - 600, "inline-end": x - 600 }[positioner.dataset.side];
}

test("menu: keys, submenus, marks, links, distance and container", async t => {
  const on = page(), { h, $, $$ } = on, { Button } = on.components.button, m = on.components.menu, document = on.window.document, at = () => document.activeElement.textContent;
  placed(on);
  const trigger = () => $("#open"), start = async (popup, ...items) => {
    await on.clear();
    await on.show(h(m.Menu, null, h(m.MenuTrigger, { id: "open", render: h(Button, { variant: "outline" }) }, "Edit"), h(m.MenuPopup, popup, ...items)));
    await on.focus(trigger());
    await on.click(trigger());
  };
  await t.test("arrows, Home, End and typing move, Enter chooses, focus returns to a Button", async () => {
    const chosen = [], seen = [];
    await start(null, ...["Rename", "Duplicate", "Delete"].map(name => h(m.MenuItem, { tone: name === "Delete" ? "danger" : undefined, onClick: () => chosen.push(name) }, name)));
    assert.ok(trigger().hasAttribute("data-popup-open") && trigger().dataset.variant === "outline" && at() === "Rename");
    assert.deepEqual($$("[role=menuitem]").map(item => item.dataset.tone), [undefined, undefined, "danger"]);
    for (const key of ["ArrowDown", "End", "Home", "d", "ArrowUp"]) { await on.key(key); seen.push(at()); }
    assert.deepEqual(seen, ["Duplicate", "Delete", "Rename", "Duplicate", "Rename"]);
    assert.ok(document.activeElement.hasAttribute("data-highlighted"));
    await on.key("Enter");
    assert.ok(chosen.join() === "Rename" && !$("[role=menu]") && document.activeElement === trigger());
  });
  await t.test("a submenu by key and by click, at distance 2; Escape in it closes only it", async () => {
    await start(null, h(m.MenuItem, null, "Open"), h(m.MenuSubmenu, null, h(m.MenuSubmenuTrigger, null, "Export"), h(m.MenuSubmenuPopup, { className: "sub" }, h(m.MenuItem, null, "PDF"), h(m.MenuItem, null, "PNG"))));
    const sub = $("[role=menuitem][aria-haspopup]");
    assert.equal(sub.innerHTML, 'Export <span aria-hidden="true">›</span>');
    await on.focus(sub);
    await on.key("ArrowRight");
    assert.ok($(".bui-menu-popup.sub") && at() === "PDF" && sub.hasAttribute("data-popup-open"));
    assert.equal(distance($(".sub").parentElement), 2);
    await on.key("ArrowLeft");
    assert.ok(!$(".sub") && document.activeElement === sub && $("[role=menu]"));
    await on.click(sub);
    assert.ok($(".sub"));
    await on.key("Escape");
    assert.ok(!$(".sub") && $("[role=menu]"), "the first menu stays");
  });
  await t.test("another icon for a submenu, and an arrow that widens its distance", async () => {
    await start(null, h(m.MenuSubmenu, null, h(m.MenuSubmenuTrigger, { icon: h("svg") }, "Export"), h(m.MenuSubmenuPopup, { className: "sub", arrow: true }, h(m.MenuItem, null, "PDF"))));
    assert.equal($("[role=menuitem]").innerHTML, 'Export <span aria-hidden="true"><svg></svg></span>');
    await on.click($("[role=menuitem]"));
    assert.ok($(".sub > .bui-menu-arrow"));
    assert.equal(distance($(".sub").parentElement), 10);
  });
  await t.test("checkbox and radio items keep the menu open and draw their mark, or another one", async () => {
    const changes = [];
    await start(null,
      h(m.MenuCheckboxItem, { defaultChecked: true, onCheckedChange: value => changes.push(value) }, "Rulers"), h(m.MenuCheckboxItem, { indicator: "on" }, "Grid"),
      h(m.MenuRadioGroup, { defaultValue: "date", onValueChange: value => changes.push(value) }, h(m.MenuRadioItem, { value: "date" }, "Date"), h(m.MenuRadioItem, { value: "name", indicator: "on" }, "Name")));
    const marks = () => $$("[role^=menuitem]").map(item => item.querySelector(".bui-menu-item-indicator")?.innerHTML.replace(/<svg.*aria-hidden="true".*<\/svg>/, "mark") ?? "");
    assert.deepEqual(marks(), ["mark", "", "mark", ""]);
    for (const item of $$("[role^=menuitem]:not([aria-checked=true][role=menuitemradio])")) await on.click(item);
    assert.deepEqual([marks(), changes], [["", "on", "", "on"], [false, "name"]]);
  });
  await t.test("a group has the name of its label, a link is a link, and `render` makes it a router's", async () => {
    await start(null, h(m.MenuGroup, null, h(m.MenuGroupLabel, null, "Project"), h(m.MenuItem, { disabled: true }, "Move")), h(m.MenuSeparator), h(m.MenuLinkItem, { href: "#docs", tone: "danger" }, "Docs"), h(m.MenuLinkItem, { render: h("a", { href: "#own", "data-router": "" }) }, "Own"));
    assert.equal(document.getElementById($("[role=group]").getAttribute("aria-labelledby"))?.textContent, "Project");
    assert.deepEqual([$("[role=separator]").className, $("[role=menuitem]").getAttribute("aria-disabled")], ["bui-menu-separator", "true"]);
    assert.deepEqual($$("a[role=menuitem]").map(link => [link.getAttribute("href"), link.dataset.tone, link.dataset.router]), [["#docs", "danger", undefined], ["#own", undefined, ""]]);
  });
  await t.test("distance 6, with an arrow 10, or what the app says; side, align and more of the positioner", async () => {
    for (const [props, expected] of [[null, [6, "bottom", "center"]], [{ arrow: true }, [10, "bottom", "center"]], [{ sideOffset: 3, side: "top", align: "end" }, [3, "top", "end"]], [{ arrow: true, sideOffset: 0 }, [0, "bottom", "center"]], [{ positioner: { sideOffset: 7, className: "mine", id: "own" } }, [7, "bottom", "center"]]]) {
      await start(props, h(m.MenuItem, null, "One"));
      const positioner = $(".bui-positioner");
      assert.deepEqual([distance(positioner), positioner.dataset.side, positioner.dataset.align], expected, JSON.stringify(props));
      assert.equal(!!$(".bui-menu-popup > .bui-menu-arrow"), !!props?.arrow);
      assert.deepEqual([positioner.className, positioner.id], props?.positioner ? ["bui-positioner mine", "own"] : ["bui-positioner", ""]);
    }
  });
  await t.test("alignOffset moves it along the trigger", async () => {
    const places = [];
    for (const alignOffset of [undefined, 9]) { await start({ align: "start", alignOffset }, h(m.MenuItem, null, "One")); places.push(/translate\((\d+)px/.exec($(".bui-positioner").getAttribute("style"))[1]); }
    assert.deepEqual(places, ["500", "509"]);
  });
  await t.test("a container with its own mode, controlled, and a handle", async () => {
    await on.clear();
    const dark = document.body.appendChild(document.createElement("div")), handle = m.createMenuHandle(), changes = [];
    dark.dataset.buiMode = "dark";
    function Controlled() {
      const [open, set] = on.window.React.useState(false);
      return h("div", null, h(m.MenuTrigger, { id: "open", handle }, "Edit"), h(m.Menu, { handle, open, onOpenChange: (next, details) => { changes.push(details.reason); if (details.reason === "escape-key") details.cancel(); else set(next); } }, h(m.MenuPopup, { portal: { container: dark } }, h(m.MenuItem, null, "One"))));
    }
    await on.show(h(Controlled));
    await on.focus(trigger());
    await on.click(trigger());
    assert.ok(dark.contains($("[role=menu]")));
    await on.key("Escape");
    assert.ok($("[role=menu]"), "the app refused");
    await on.click($("[role=menuitem]"));
    assert.equal($("[role=menu]"), null);
    assert.deepEqual(changes, ["trigger-press", "escape-key", "item-press"]);
  });
  assert.deepEqual(on.errors, []);
});

test("tooltip: focus and pointer open it, Escape closes it, one provider shares the delay, distance and container", async t => {
  const on = page(), { h, $, $$ } = on, { Button } = on.components.button, m = on.components.tooltip, document = on.window.document;
  placed(on);
  const hint = (name, popup, trigger, root) => h(m.Tooltip, { key: name, ...root }, h(m.TooltipTrigger, { id: name, render: h(Button, { variant: "ghost" }), ...trigger }, name), h(m.TooltipPopup, popup, `About ${name}`)), shown = () => $$(".bui-tooltip-popup").map(popup => popup.textContent);
  const enter = async element => { for (const type of ["pointerenter", "mouseenter", "mousemove"]) element.dispatchEvent(new on.window.MouseEvent(type, { bubbles: type === "mousemove" })); await on.settled(); };
  const leave = async element => { element.dispatchEvent(new on.window.MouseEvent("mouseleave", { relatedTarget: document.body })); await on.settled(); };
  await t.test("by focus, until Escape or blur; the trigger keeps its own name", async () => {
    await on.show(hint("one", null, { "aria-label": "Save" }));
    await on.focus($("#one"));
    assert.deepEqual([shown(), $("#one").getAttribute("aria-label"), $("#one").dataset.variant], [["About one"], "Save", "ghost"]);
    await on.key("Escape");
    assert.deepEqual(shown(), []);
    $("#one").blur();
    await on.focus($("#one"));
    assert.deepEqual(shown(), ["About one"]);
    $("#one").blur();
    await on.settled();
    assert.deepEqual(shown(), []);
  });
  await t.test("the second one in a provider opens without the delay, one outside waits", async () => {
    for (const [Around, props, expected] of [[m.TooltipProvider, { delay: 60_000 }, ["About two"]], ["div", null, []]]) {
      await on.clear();
      await on.show(h(Around, props, hint("one", null, { delay: 0 }), hint("two", null, props ? null : { delay: 60_000 })));
      await enter($("#one"));
      assert.deepEqual(shown(), ["About one"]);
      await leave($("#one"));
      await enter($("#two"));
      assert.deepEqual(shown().filter(text => text === "About two"), expected);
    }
  });
  await t.test("the showcase that follows the pointer does so on the same axis as the stored one", async () => {
    const styles = await Promise.all(["stored", "current"].map(async which => {
      const own = page(), { window } = own;
      placed(own);
      await own.show(own.h(window[which].tooltip.FollowsCursor));
      const trigger = own.$("button"), move = type => trigger.dispatchEvent(new window.MouseEvent(type, { bubbles: type === "mousemove", clientX: 560, clientY: 410 }));
      for (const type of ["mouseenter", "mousemove"]) move(type);
      for (const end = Date.now() + 20_000; !own.$(".bui-positioner"); await new Promise(done => setTimeout(done, 5))) assert.ok(Date.now() < end, "it opens after its delay");
      await own.settled();
      move("mousemove");
      await own.settled();
      assert.deepEqual(own.errors, []);
      return own.$(".bui-positioner").getAttribute("style");
    }));
    assert.equal(styles[1], styles[0]);
    assert.match(styles[1], /translate\(560px, 392px\)/, "at the pointer from side to side, above the trigger as before");
  });
  await t.test("distance 8, with an arrow 10, or what the app says; container, handle and disabled", async () => {
    for (const [props, expected] of [[null, [8, "top", "center"]], [{ arrow: true }, [10, "top", "center"]], [{ side: "bottom", align: "start", sideOffset: 3 }, [3, "bottom", "start"]], [{ positioner: { className: "mine", side: "right" } }, [8, "right", "center"]]]) {
      await on.clear();
      await on.show(hint("one", props));
      await on.focus($("#one"));
      const positioner = $(".bui-positioner");
      assert.deepEqual([distance(positioner), positioner.dataset.side, positioner.dataset.align], expected, JSON.stringify(props));
      assert.equal(!!$(".bui-tooltip-popup > .bui-tooltip-arrow"), !!props?.arrow);
      assert.equal(positioner.className, props?.positioner ? "bui-positioner mine" : "bui-positioner");
    }
    await on.clear();
    await on.show(hint("one", { align: "start", alignOffset: 9 }));
    await on.focus($("#one"));
    assert.match($(".bui-positioner").getAttribute("style"), /translate\(509px, /, "9 along the trigger");
    await on.clear();
    const dark = document.body.appendChild(document.createElement("div")), handle = m.createTooltipHandle();
    await on.show(h("div", null, h(m.TooltipTrigger, { id: "one", handle }, "one"), h(m.Tooltip, { handle }, h(m.TooltipPopup, { portal: { container: dark } }, "Far"))));
    await on.focus($("#one"));
    assert.ok(dark.contains($(".bui-tooltip-popup")));
    await on.clear();
    await on.show(hint("one", null, null, { disabled: true }));
    await on.focus($("#one"));
    assert.deepEqual(shown(), []);
  });
  assert.deepEqual(on.errors, []);
});

/* ---------- package e: popups, menus and toasts ---------- */

/** What the stored showcase and ours look like after the same steps, each in a page of its own. */
async function same(id, name, steps) {
  const [before, now] = await Promise.all(["stored", "current"].map(async which => {
    const on = page(), taken = [], known = which === "current" ? differences[id] : [];
    await on.show(on.h("section", null, on.h(on.window[which][id][name])));
    await steps(on, () => taken.push(picture(on, known)));
    assert.deepEqual(on.errors, []);
    return taken;
  }));
  assert.ok(before.length && new Set(before).size === before.length, "each step changes something");
  before.forEach((text, i) => assert.equal(now[i], text, `${id}, ${name}, step ${i}`));
}

test("autocomplete: typing, keys, modes, groups, the empty text, a Field and a form", async t => {
  const on = page(), { h, $, $$, Base } = on, m = on.components.autocomplete, { Field, FieldDescription, FieldError, FieldLabel } = on.components.field, document = on.window.document;
  placed(on);
  const tags = ["animation", "bug", "docs", "donate"], input = () => $("input"), options = () => $$("[role=option]").map(option => option.textContent), lit = () => document.getElementById(input().getAttribute("aria-activedescendant"))?.textContent;
  const list = (popup, ...more) => h(m.AutocompletePopup, popup, h(m.AutocompleteEmpty, null, "None."), ...(more.length ? more : [h(m.AutocompleteList, { key: 1 }, tag => h(m.AutocompleteItem, { key: tag, value: tag }, tag))]));
  const start = async (root, field, popup, ...more) => { await on.clear(); await on.show(h(m.Autocomplete, { items: tags, ...root }, h(m.AutocompleteInput, { "aria-label": "Tag", ...field }), list(popup, ...more))); await on.focus(input()); };
  await t.test("filters what is typed; arrows light an item, Enter takes its text, Escape closes and then clears", async () => {
    const changes = [], opened = [];
    await start({ onValueChange: (value, details) => changes.push([value, details.reason]), onOpenChange: open => opened.push(open) });
    await on.type(input(), "do");
    assert.deepEqual([options(), lit()], [["docs", "donate"], undefined]);
    await on.key("ArrowDown");
    assert.equal(lit(), "docs");
    assert.ok($("[role=option]").hasAttribute("data-highlighted"));
    await on.key("Enter");
    assert.deepEqual([input().value, options()], ["docs", []]);
    await on.key("ArrowDown");
    await on.key("Escape");
    assert.deepEqual([input().value, options()], ["docs", []]);
    assert.deepEqual([changes, opened], [[["do", "input-change"], ["docs", "item-press"]], [true, false, true, false]]);
  });
  await t.test("a disabled item says so and cannot be chosen", async () => {
    await start(null, null, null, h(m.AutocompleteList, { key: 1 }, tag => h(m.AutocompleteItem, { key: tag, value: tag, disabled: tag === "docs" }, tag)));
    await on.type(input(), "do");
    assert.deepEqual($$("[role=option]").map(option => [option.textContent, option.getAttribute("aria-disabled") === "true", option.hasAttribute("data-disabled")]), [["docs", true, true], ["donate", false, false]]);
    await on.click($("[role=option]"));
    assert.equal(input().value, "do");
    await on.click($$("[role=option]")[1]);
    assert.equal(input().value, "donate");
  });
  await t.test("nothing found: the class is inside the part that stays in the page", async () => {
    await start();
    await on.type(input(), "bu");
    const empty = $(".bui-autocomplete-popup > [role=status]");
    assert.ok(empty && !$(".bui-autocomplete-empty"));
    await on.type(input(), "zzz");
    assert.ok($(".bui-autocomplete-empty").parentElement === empty && empty.textContent === "None.");
  });
  await t.test("autoHighlight, mode, limit and a filter of the app", async () => {
    await start({ autoHighlight: true });
    await on.type(input(), "do");
    assert.equal(lit(), "docs");
    await start({ mode: "both" });
    await on.type(input(), "do");
    await on.key("ArrowDown");
    assert.equal(input().value, "docs", "filled in while it is lit");
    await start({ mode: "none" });
    await on.type(input(), "do");
    assert.equal(options().length, 4);
    await start({ limit: 1 });
    await on.type(input(), "do");
    assert.deepEqual(options(), ["docs"]);
    function Ends() { const { endsWith } = m.useAutocompleteFilter(); return h(m.Autocomplete, { items: tags, filter: endsWith }, h(m.AutocompleteInput), list()); }
    await on.clear();
    await on.show(h(Ends));
    await on.focus(input());
    await on.type(input(), "e");
    assert.deepEqual(options(), ["donate"]);
  });
  await t.test("groups with their labels, a separator, and objects as items", async () => {
    const chosen = [];
    await start({ items: [{ label: "Work", items: [{ id: 1, value: "Docs" }] }, { label: "Look", items: [{ id: 2, value: "Design" }] }], openOnInputClick: true, onValueChange: value => chosen.push(value) }, null, null, h(m.AutocompleteList, null, group =>
      h(m.AutocompleteGroup, { key: group.label, items: group.items }, h(m.AutocompleteGroupLabel, null, group.label), h(m.AutocompleteCollection, null, item => h(m.AutocompleteItem, { key: item.id, value: item }, `#${item.id} ${item.value}`)), h(m.AutocompleteSeparator))));
    await on.click(input());
    assert.deepEqual($$("[role=group]").map(group => [document.getElementById(group.getAttribute("aria-labelledby"))?.textContent, group.querySelector("[role=option]").textContent]), [["Work", "#1 Docs"], ["Look", "#2 Design"]]);
    assert.equal($$(".bui-autocomplete-separator[role=presentation]").length, 2);
    await on.click($$("[role=option]")[1]);
    assert.deepEqual([chosen, input().value], [["Design"], "Design"]);
  });
  await t.test("controlled, cancelled, read-only and disabled", async () => {
    await on.clear();
    function Controlled() { const [value, set] = on.window.React.useState(""); return h(m.Autocomplete, { items: tags, value, onValueChange: next => set(next.toUpperCase()) }, h(m.AutocompleteInput), list()); }
    await on.show(h(Controlled));
    await on.focus(input());
    await on.type(input(), "do");
    assert.deepEqual([input().value, options()], ["DO", ["docs", "donate"]]);
    await start({ onOpenChange: (_, details) => details.cancel() });
    await on.type(input(), "do");
    assert.deepEqual([input().value, options()], ["do", []]);
    await start({ readOnly: true, defaultValue: "docs" });
    assert.ok(input().readOnly && input().value === "docs");
    await start({ disabled: true });
    assert.equal(input().disabled, true);
  });
  await t.test("distance 6, or what the app says, and a container", async () => {
    for (const [popup, expected] of [[null, [6, "bottom", "center", "bui-positioner"]], [{ side: "top", align: "end", sideOffset: 2, positioner: { className: "mine" } }, [2, "top", "end", "bui-positioner mine"]]]) {
      await start(null, null, popup);
      await on.type(input(), "do");
      const positioner = $(".bui-positioner");
      assert.deepEqual([distance(positioner), positioner.dataset.side, positioner.dataset.align, positioner.className], expected);
    }
    await start(null, null, { align: "start", alignOffset: 9 });
    await on.type(input(), "do");
    assert.match($(".bui-positioner").getAttribute("style"), /translate\(509px, /);
    const dark = document.body.appendChild(document.createElement("div"));
    await start(null, null, { portal: { container: dark } });
    document.body.append(dark);
    await on.type(input(), "do");
    assert.ok(dark.contains($("[role=listbox]")));
    dark.remove();
  });
  await t.test("in a Field: label, description, error and states; in a form: name, value, required and reset", async () => {
    await on.clear();
    await on.show(h("form", null, h(Field, { invalid: true, name: "tag" }, h(FieldLabel, null, "Tag"), h(m.Autocomplete, { items: tags, required: true }, h(m.AutocompleteInput), list()), h(FieldDescription, null, "One."), h(FieldError, { match: true }, "Pick one."))));
    assert.deepEqual([input().labels[0]?.textContent, input().getAttribute("aria-describedby").split(" ").map(id => document.getElementById(id)?.textContent).sort(), input().getAttribute("aria-invalid"), $("form").checkValidity()], ["Tag", ["One.", "Pick one."], "true", false]);
    const reset = [];
    for (const [Root, Text] of [[Base.Autocomplete.Root, Base.Autocomplete.Input], [m.Autocomplete, m.AutocompleteInput]]) {
      await on.clear();
      await on.show(h("form", null, h(Root, { items: tags, name: "tag", defaultValue: "bug" }, h(Text))));
      const sent = () => [new on.window.FormData($("form")).getAll("tag"), input().value];
      await on.type(input(), "docs");
      reset.push([sent()]);
      $("form").reset();
      await on.settled();
      reset.at(-1).push(sent());
    }
    assert.deepEqual(reset[1], reset[0], "as Base UI's own");
    assert.deepEqual(reset[1][0], [["docs"], "docs"]);
  });
  await t.test("typed into, the showcases look as the stored ones, with items, without, and with one lit", async () => {
    for (const name of ["Default", "InlineCompletion", "Grouped"]) await same("autocomplete", name, async (on, take) => {
      const input = on.$("input");
      await on.focus(input);
      for (const text of ["d", "zzz", "do"]) { await on.type(input, text); take(); }
      for (const key of ["ArrowDown", "Enter"]) { await on.key(key, input); take(); }
    });
  });
  assert.deepEqual(on.errors, []);
});

test("context-menu: opens at the pointer by right click and long press, with the items of a menu", async t => {
  const on = page(), { h, $, $$, window } = on, m = on.components["context-menu"], document = window.document;
  const area = () => $("#area"), items = [h(m.ContextMenuItem, { key: 1 }, "Copy"), h(m.ContextMenuItem, { key: 2, tone: "danger" }, "Delete")];
  const start = async (root, popup, children = items, trigger = h(m.ContextMenuArea, { id: "area" }, "Here")) => { await on.clear(); await on.show(h(m.ContextMenu, root, trigger, h(m.ContextMenuPopup, { "aria-label": "Photo", ...popup }, children))); };
  const right = async (x, y) => { const event = new window.MouseEvent("contextmenu", { bubbles: true, cancelable: true, button: 2, clientX: x, clientY: y }); area().dispatchEvent(event); await on.settled(); return event.defaultPrevented; };
  const at = () => $(".bui-positioner").getAttribute("style").match(/translate\(([^)]*)\)/)?.[1];
  await t.test("at the pointer, in place of the browser's menu, with side, align and offsets of the app", async () => {
    placed(on);
    await start();
    assert.equal(await right(120, 90), true);
    const first = at();
    assert.deepEqual([$("[role=menu]").getAttribute("aria-label"), $(".bui-positioner").dataset.side, $(".bui-positioner").dataset.align], ["Photo", "bottom", "start"]);
    await on.key("Escape");
    assert.equal($("[role=menu]"), null);
    await right(150, 130);
    const [a, b] = [first, at()].map(text => text.split(",").map(parseFloat));
    assert.deepEqual([b[0] - a[0], b[1] - a[1]], [30, 40]);
    await start(null, { side: "right", align: "end", sideOffset: 20, positioner: { id: "own", className: "mine" } });
    await right(120, 90);
    assert.deepEqual([$("#own").dataset.side, $("#own").dataset.align, $("#own").className, parseFloat(at()) - a[0]], ["right", "end", "bui-positioner mine", 20 - (a[0] - 120)]);
    await start(null, { alignOffset: 9 });
    await right(120, 90);
    assert.equal(parseFloat(at()) - 120, 9);
  });
  await t.test("a long press of a finger opens it, a short one does not", async () => {
    await start();
    const touch = type => { const event = new window.Event(type, { bubbles: true, cancelable: true }), touches = type === "touchend" ? [] : [{ clientX: 40, clientY: 50, identifier: 1, target: area() }]; Object.assign(event, { touches, changedTouches: touches, targetTouches: touches }); area().dispatchEvent(event); };
    touch("touchstart");
    touch("touchend");
    await on.settled();
    assert.equal($("[role=menu]"), null);
    touch("touchstart");
    await on.until(() => $("[role=menu]"), "a long press opens it");
    touch("touchend");
  });
  await t.test("any content as the trigger; keys, handlers, a submenu and disabled", async () => {
    const chosen = [];
    await start(null, null, [h(m.ContextMenuItem, { key: 1, onClick: () => chosen.push("Copy") }, "Copy"), h(m.ContextMenuSubmenu, { key: 2 }, h(m.ContextMenuSubmenuTrigger, null, "More"), h(m.ContextMenuSubmenuPopup, { className: "sub" }, h(m.ContextMenuItem, null, "Print")))], h(m.ContextMenuTrigger, { id: "area", render: h("figure") }, h("img", { alt: "" })));
    assert.deepEqual([area().localName, area().className], ["figure", ""]);
    await right(10, 10);
    assert.ok(area().hasAttribute("data-popup-open"));
    for (const key of ["ArrowDown", "ArrowDown", "ArrowRight"]) await on.key(key);
    assert.ok($(".bui-menu-popup.sub") && document.activeElement.textContent === "Print");
    await on.key("ArrowLeft");
    await on.key("Home");
    await on.key("Enter");
    assert.deepEqual([chosen, $("[role=menu]")], [["Copy"], null]);
    await start({ disabled: true });
    await right(10, 10);
    assert.equal($("[role=menu]"), null);
  });
  await t.test("controlled, refused, and in a container with its own mode", async () => {
    const reasons = [];
    await start({ onOpenChange: (open, details) => { reasons.push([open, details.reason]); details.cancel(); } });
    await right(10, 10);
    assert.deepEqual([reasons.length, reasons[0]?.[0], $("[role=menu]")], [1, true, null]);
    const dark = document.createElement("div");
    await start({ defaultOpen: false }, { portal: { container: dark } });
    document.body.append(dark);
    await right(10, 10);
    assert.ok(dark.contains($("[role=menu]")) && $$("[role=menuitem]")[1].dataset.tone === "danger");
  });
  assert.deepEqual(on.errors, []);
});

test("menubar: arrows between the menus, open or not, vertical, one tab stop, and handlers", async t => {
  const on = page(), { h, $, $$ } = on, m = on.components.menubar, document = on.window.document, at = () => document.activeElement.textContent;
  placed(on);
  const menu = (label, ...items) => h(m.MenubarMenu, { key: label }, h(m.MenubarTrigger, null, label), h(m.MenubarPopup, { align: "start" }, items.map(item => h(m.MenubarItem, { key: item }, item))));
  const start = async (bar, ...menus) => { await on.clear(); await on.show(h(m.Menubar, { "aria-label": "Editor", ...bar }, menus.length ? menus : [menu("File", "New", "Open"), menu("Edit", "Undo", "Redo")])); await on.focus($(".bui-menubar-trigger")); };
  await t.test("one tab stop; arrows move, and Down opens", async () => {
    await start();
    assert.deepEqual([$("[role=menubar]").getAttribute("aria-label"), $$(".bui-menubar-trigger").map(trigger => [trigger.getAttribute("role"), trigger.tabIndex])], ["Editor", [["menuitem", 0], ["menuitem", -1]]]);
    await on.key("ArrowRight");
    assert.equal(at(), "Edit");
    await on.key("ArrowDown");
    assert.equal(at(), "Undo");
    assert.deepEqual([distance($(".bui-positioner")), $(".bui-positioner").dataset.side, $(".bui-positioner").dataset.align], [6, "bottom", "start"]);
  });
  await t.test("the arrows go round, unless the app says not to; the pointer moves an open menu and opens none", async () => {
    for (const [bar, last] of [[null, "File"], [{ loopFocus: false }, "Edit"]]) {
      await start(bar);
      for (const label of ["Edit", last]) { await on.key("ArrowRight"); assert.equal(at(), label); }
    }
    // Base UI decides about hover in a bar, whatever `openOnHover` says: closed it opens nothing, and an open menu moves.
    for (const [open, props, shown] of [[false, { openOnHover: true }, []], [true, null, ["Undo"]]]) {
      await start(null, ...[["File", "New"], ["Edit", "Undo"]].map(([label, item]) => h(m.MenubarMenu, { key: label }, h(m.MenubarTrigger, { delay: 0, ...props }, label), h(m.MenubarPopup, null, h(m.MenubarItem, null, item)))));
      if (open) await on.click($(".bui-menubar-trigger"));
      for (const type of ["pointerenter", "mouseenter", "mousemove"]) $$(".bui-menubar-trigger")[1].dispatchEvent(new on.window.MouseEvent(type, { bubbles: type === "mousemove" }));
      await on.settled();
      assert.deepEqual($$("[role=menu]").map(menu => menu.textContent), shown);
    }
  });
  await t.test("with a menu open, the arrows open the next one; Escape goes back to its trigger", async () => {
    await start();
    await on.click($(".bui-menubar-trigger"));
    assert.deepEqual($$("[role=menu]").map(menu => menu.textContent), ["NewOpen"]);
    await on.focus($("[role=menuitem].bui-menu-item"));
    await on.key("ArrowRight");
    assert.deepEqual($$("[role=menu]").map(menu => menu.textContent), ["UndoRedo"]);
    await on.key("Escape");
    assert.ok(!$("[role=menu]") && at() === "Edit");
  });
  await t.test("vertical: up and down move, and it opens to the side by itself", async () => {
    await start({ orientation: "vertical" });
    assert.equal($(".bui-menubar").dataset.orientation, "vertical");
    await on.key("ArrowDown");
    assert.equal(at(), "Edit");
    await on.key("ArrowRight");
    assert.deepEqual([at(), $(".bui-positioner").dataset.side, distance($(".bui-positioner"))], ["Undo", "inline-end", 6]);
  });
  await t.test("disabled, not modal, a handler that stops ours, and a trigger that is another element", async () => {
    await start({ disabled: true });
    await on.click($(".bui-menubar-trigger"));
    assert.ok(!$("[role=menu]") && $(".bui-menubar-trigger").disabled);
    for (const modal of [true, false]) {
      await start({ modal });
      await on.click($(".bui-menubar-trigger"));
      assert.equal(document.body.style.overflow === "hidden" || document.documentElement.style.overflow === "hidden" || document.documentElement.hasAttribute("data-base-ui-scroll-locked") || !!$("[role=presentation][data-base-ui-inert]"), modal, `modal is ${modal}`);
    }
    let stop = true;
    await start(null, h(m.MenubarMenu, { key: 1 }, h(m.MenubarTrigger, { onMouseDown: event => { if (stop) event.preventBaseUIHandler(); }, onClick: event => { if (stop) event.preventBaseUIHandler(); } }, "File"), h(m.MenubarPopup, null, h(m.MenubarItem, null, "New"))));
    await on.click($(".bui-menubar-trigger"));
    assert.equal($("[role=menu]"), null);
    stop = false;
    await on.click($(".bui-menubar-trigger"));
    assert.ok($("[role=menu]"));
  });
  assert.deepEqual(on.errors, []);
});

test("alert-dialog: stays through a press outside, starts on an action, and Confirm acts, then closes, unless the app waits", async t => {
  const on = page(), { h, $, $$ } = on, { Button } = on.components.button, m = on.components["alert-dialog"], document = on.window.document;
  const popup = () => $("[role=alertdialog]"), trigger = () => $("#open"), confirm = () => $(".bui-alert-dialog-confirm");
  const inside = (props, act) => h(m.AlertDialogPopup, props, h(m.AlertDialogTitle, null, "Delete it?"), h(m.AlertDialogDescription, null, "For everyone."), h(m.AlertDialogActions, null, h(m.AlertDialogClose, { id: "keep", render: h(Button, { variant: "ghost" }) }, "Keep it"), h(m.AlertDialogConfirm, act, "Delete")));
  const start = async (root, ...more) => { await on.clear(); await on.show(h(m.AlertDialog, root, h(m.AlertDialogTrigger, { id: "open", render: h(Button, { variant: "outline" }) }, "Delete"), ...more)); await on.focus(trigger()); await on.click(trigger()); };
  await t.test("names, focus, a press outside, Escape and the way back", async () => {
    await start(null, inside());
    assert.deepEqual(["aria-labelledby", "aria-describedby"].map(name => document.getElementById(popup().getAttribute(name))?.textContent), ["Delete it?", "For everyone."]);
    assert.ok(document.activeElement === $("#keep"));
    await on.click($(".bui-alert-dialog-backdrop"));
    assert.ok(popup(), "still open");
    await on.key("Escape");
    assert.ok(!popup() && document.activeElement === trigger());
  });
  await t.test("Confirm is the red Button: it runs the handler once, then closes", async () => {
    const seen = [];
    await start({ onOpenChange: (open, details) => seen.push([open, details.reason]) }, inside(null, { onClick: () => seen.push(["click", !!popup()]) }));
    assert.deepEqual([confirm().localName, confirm().type, confirm().className], ["button", "button", "bui-button bui-alert-dialog-confirm"]);
    await on.click(confirm());
    assert.deepEqual([seen, popup()], [[[true, "trigger-press"], ["click", true], [false, "close-press"]], null]);
  });
  await t.test("a request that can fail: it stays open until the app closes it", async () => {
    let settle;
    function Remove() {
      const [open, set] = on.window.React.useState(false), [failed, fail] = on.window.React.useState(false);
      return h(m.AlertDialog, { open, onOpenChange: set }, h(m.AlertDialogTrigger, { id: "open" }, "Delete"), h(m.AlertDialogPopup, null, h(m.AlertDialogTitle, null, failed ? "Could not delete it" : "Delete it?"),
        h(m.AlertDialogConfirm, { onClick: event => { event.preventBaseUIHandler(); new Promise((done, stop) => { settle = { done, stop }; }).then(() => set(false), () => fail(true)); } }, "Delete")));
    }
    await on.clear();
    await on.show(h(Remove));
    await on.click(trigger());
    for (const [how, title] of [["stop", "Could not delete it"], ["done", undefined]]) {
      await on.click(confirm());
      assert.ok(popup(), "open while it waits");
      settle[how]();
      await on.settled();
      assert.equal($(".bui-alert-dialog-title")?.textContent, title);
    }
  });
  await t.test("Confirm disabled, and as another element with the look of the button", async () => {
    await start(null, inside(null, { disabled: true }));
    assert.equal(confirm().disabled, true);
    await on.click(confirm());
    assert.ok(popup());
    await start(null, inside(null, { nativeButton: false, render: h("div") }));
    assert.deepEqual([confirm().localName, confirm().getAttribute("role"), confirm().className], ["div", "button", "bui-button bui-alert-dialog-confirm"]);
    await on.focus(confirm());
    await on.key("Enter");
    assert.equal(popup(), null);
  });
  await t.test("no backdrop, or one with props; a container, and a handle with a payload", async () => {
    await start(null, inside({ backdrop: false }));
    assert.ok(popup() && !$(".bui-alert-dialog-backdrop"));
    const dark = document.createElement("div"), handle = m.createAlertDialogHandle();
    await on.clear();
    document.body.append(dark);
    await on.show(h("div", null, h(m.AlertDialogTrigger, { id: "open", handle, payload: "INV-0042" }, "Pay"), h(m.AlertDialog, { handle }, ({ payload }) => h(m.AlertDialogPopup, { backdrop: { className: "dim", title: "Behind" }, portal: { container: dark } }, h(m.AlertDialogTitle, null, payload)))));
    await on.click(trigger());
    assert.ok(dark.contains(popup()) && dark.contains($(".bui-alert-dialog-backdrop.dim[title=Behind]")) && $(".bui-alert-dialog-title").textContent === "INV-0042");
    for (const [backdrop, count] of [[undefined, 1], [{ forceRender: true }, 2]]) {
      await on.clear();
      await on.show(h(m.AlertDialog, { defaultOpen: true }, h(m.AlertDialogPopup, null, h(m.AlertDialog, { defaultOpen: true }, h(m.AlertDialogPopup, { backdrop })))));
      assert.deepEqual([$$("[role=alertdialog]").length, $$(".bui-alert-dialog-backdrop").length], [2, count]);
    }
  });
  assert.deepEqual(on.errors, []);
});

test("drawer: its edge, names, focus, closing, the viewport, and Base UI's own root", async t => {
  const on = page(), { h, $, $$, Base } = on, { Button } = on.components.button, m = on.components.drawer, document = on.window.document;
  const popup = () => $("[role=dialog]"), trigger = () => $("#open"), view = () => $(".bui-drawer-viewport");
  const inside = props => h(m.DrawerPopup, props, h(m.DrawerTitle, null, "Filters"), h(m.DrawerDescription, null, "Newest first."), h(m.DrawerActions, null, h(m.DrawerClose, { id: "done", render: h(Button) }, "Done")));
  const start = async (root, popup, Root = m.Drawer) => { await on.clear(); await on.show(h(Root, root, h(m.DrawerTrigger, { id: "open", render: h(Button, { variant: "soft" }) }, "Filters"), inside(popup))); await on.focus(trigger()); await on.click(trigger()); };
  await t.test("the direction is on the popup and on the viewport, and `down` when left out", async () => {
    for (const swipeDirection of ["right", "left", "down", "up", undefined]) {
      await start({ swipeDirection });
      assert.deepEqual([popup().dataset.swipeDirection, view().dataset.side], [swipeDirection ?? "down", swipeDirection ?? "down"]);
    }
    await start({ swipeDirection: "left" }, null, Base.Drawer.Root);
    assert.deepEqual([popup().dataset.swipeDirection, view().hasAttribute("data-side")], ["left", false], "nothing is made up under Base UI's own root");
  });
  await t.test("names, focus, Escape, the button and a press outside", async () => {
    await start({ swipeDirection: "right" });
    assert.deepEqual(["aria-labelledby", "aria-describedby"].map(name => document.getElementById(popup().getAttribute(name))?.textContent), ["Filters", "Newest first."]);
    assert.ok(document.activeElement === popup() && $(".bui-drawer-popup > .bui-drawer-content > .bui-drawer-title"));
    for (const close of [() => on.key("Escape"), () => on.click($("#done")), () => on.click($(".bui-drawer-backdrop"))]) {
      await close();
      assert.ok(!popup() && document.activeElement === trigger());
      await on.click(trigger());
    }
  });
  await t.test("not modal and without a backdrop, the page stays usable; props of backdrop, viewport and portal", async () => {
    await start({ modal: false, disablePointerDismissal: true }, { backdrop: false });
    await on.click(document.body);
    assert.ok(popup() && !$(".bui-drawer-backdrop"));
    const dark = document.createElement("div");
    await on.clear();
    document.body.append(dark);
    await on.show(h(m.Drawer, { defaultOpen: true }, inside({ backdrop: { className: "dim", title: "Behind" }, viewport: { className: "mine", id: "view", style: { padding: "3px" }, "data-side": "own" }, portal: { container: dark } })));
    assert.ok(dark.contains(popup()) && dark.contains($(".bui-drawer-backdrop.dim[title=Behind]")));
    assert.deepEqual([view().className, view().id, view().style.padding, view().dataset.side], ["bui-drawer-viewport mine", "view", "3px", "own"]);
    for (const [backdrop, count] of [[undefined, 1], [{ forceRender: true }, 2]]) {
      await on.clear();
      await on.show(h(m.Drawer, { defaultOpen: true }, h(m.DrawerPopup, null, h(m.Drawer, { defaultOpen: true, swipeDirection: "up" }, h(m.DrawerPopup, { backdrop })))));
      assert.deepEqual([$$(".bui-drawer-viewport").map(view => view.dataset.side), $$(".bui-drawer-backdrop").length], [["down", "up"], count]);
    }
  });
  await t.test("controlled and refused, and a handle with a payload", async () => {
    const reasons = [], handle = m.createDrawerHandle();
    function Controlled() { const [open, set] = on.window.React.useState(false); return h(m.Drawer, { open, onOpenChange: (next, details) => { reasons.push(details.reason); if (details.reason === "escape-key") details.cancel(); else set(next); } }, h(m.DrawerTrigger, { id: "open" }, "Open"), inside()); }
    await on.clear();
    await on.show(h(Controlled));
    await on.click(trigger());
    await on.key("Escape");
    assert.ok(popup());
    await on.click($("#done"));
    assert.deepEqual([popup(), reasons], [null, ["trigger-press", "escape-key", "close-press"]]);
    await on.clear();
    await on.show(h("div", null, h(m.DrawerTrigger, { id: "open", handle, payload: "INV-0042" }, "Pay"), h(m.Drawer, { handle }, ({ payload }) => h(m.DrawerPopup, null, h(m.DrawerTitle, null, payload)))));
    await on.click(trigger());
    assert.equal($(".bui-drawer-title").textContent, "INV-0042");
  });
  assert.deepEqual(on.errors, []);
});

test("popover: names, focus, sides and distance, a backdrop only when asked for, modal, hover and a handle", async t => {
  const on = page(), { h, $ } = on, { Button } = on.components.button, m = on.components.popover, document = on.window.document;
  placed(on);
  const popup = () => $(".bui-popover-popup"), trigger = () => $("#open");
  const inside = props => h(m.PopoverPopup, props, h(m.PopoverTitle, null, "Last release"), h(m.PopoverDescription, null, "Yesterday."), h(m.PopoverClose, { render: h(Button, { variant: "soft" }) }, "Got it"));
  const start = async (props, root, more) => { await on.clear(); await on.show(h(m.Popover, root, h(m.PopoverTrigger, { id: "open", render: h(Button, { variant: "outline" }), ...more }, "Details"), inside(props))); await on.focus(trigger()); await on.click(trigger()); };
  await t.test("the title names it; focus goes in and comes back by Escape, the button and a press outside", async () => {
    await start();
    assert.deepEqual([popup().getAttribute("role"), ...["aria-labelledby", "aria-describedby"].map(name => document.getElementById(popup().getAttribute(name))?.textContent)], ["dialog", "Last release", "Yesterday."]);
    assert.deepEqual([$(".bui-popover-close").className, $(".bui-popover-close").dataset.variant], ["bui-button bui-popover-close", "soft"]);
    assert.ok(document.activeElement === $(".bui-popover-close"));
    for (const close of [() => on.key("Escape"), () => on.click($(".bui-popover-close"))]) {
      await close();
      assert.ok(!popup() && document.activeElement === trigger());
      await on.click(trigger());
    }
    await on.click(document.body);
    assert.equal(popup(), null);
  });
  await t.test("distance 8, with an arrow 12, or what the app says, on every side", async () => {
    for (const [props, expected] of [[null, [8, "bottom", "center"]], ...["bottom", "top", "left", "right"].map(side => [{ side, arrow: true }, [12, side, "center"]]), [{ side: "top", align: "end", sideOffset: 3 }, [3, "top", "end"]], [{ arrow: true, sideOffset: 0 }, [0, "bottom", "center"]], [{ positioner: { className: "mine", side: "left" } }, [8, "left", "center"]], [{ positioner: { className: "mine", collisionPadding: 380 } }, [8, "top", "center"]]]) {
      await start(props);
      const positioner = $(".bui-positioner");
      assert.deepEqual([distance(positioner), positioner.dataset.side, positioner.dataset.align], expected, JSON.stringify(props));
      assert.deepEqual([!!$(".bui-popover-popup > .bui-popover-arrow"), positioner.className], [!!props?.arrow, props?.positioner ? "bui-positioner mine" : "bui-positioner"]);
    }
    const places = [];
    for (const alignOffset of [undefined, 9]) { await start({ align: "start", alignOffset }); places.push(/translate\((\d+)px/.exec($(".bui-positioner").getAttribute("style"))[1]); }
    assert.deepEqual(places, ["500", "509"]);
  });
  await t.test("a backdrop only when given, its props, modal, and a container", async () => {
    await start(null, { modal: true });
    assert.equal($(".bui-popover-backdrop"), null);
    const dark = document.createElement("div");
    await start({ backdrop: { className: "dim", title: "Behind" }, portal: { container: dark } }, { modal: true });
    document.body.append(dark);
    assert.ok(dark.contains(popup()) && dark.contains($(".bui-popover-backdrop.dim[title=Behind]")));
    await start({ backdrop: {} });
    assert.equal($(".bui-popover-backdrop").className, "bui-popover-backdrop");
  });
  await t.test("by hover, controlled and refused, a handler that stops ours, and a handle", async () => {
    await on.clear();
    await on.show(h(m.Popover, null, h(m.PopoverTrigger, { id: "open", openOnHover: true, delay: 0 }, "Details"), inside()));
    for (const type of ["pointerenter", "mouseenter", "mousemove"]) trigger().dispatchEvent(new on.window.MouseEvent(type, { bubbles: type === "mousemove" }));
    await on.settled();
    assert.ok(popup());
    const reasons = [];
    await start(null, { onOpenChange: (open, details) => { reasons.push(details.reason); if (!open && details.reason === "escape-key") details.cancel(); } });
    await on.key("Escape");
    assert.ok(popup() && reasons.join() === "trigger-press,escape-key");
    await start(null, null, { onClick: event => event.preventBaseUIHandler() });
    assert.equal(popup(), null);
    const handle = m.createPopoverHandle();
    await on.clear();
    await on.show(h("div", null, h(m.PopoverTrigger, { id: "open", handle, payload: "INV-0042" }, "Pay"), h(m.Popover, { handle }, ({ payload }) => h(m.PopoverPopup, null, h(m.PopoverTitle, null, payload)))));
    await on.click(trigger());
    assert.equal($(".bui-popover-title").textContent, "INV-0042");
  });
  assert.deepEqual(on.errors, []);
});

test("preview-card: a link that shows a card by focus and pointer, sides and distance, and a handle", async t => {
  const on = page(), { h, $ } = on, m = on.components["preview-card"], document = on.window.document;
  placed(on);
  const card = () => $(".bui-preview-card-popup"), link = () => $("a"), start = async (popup, trigger, root) => { await on.clear(); await on.show(h(m.PreviewCard, root, h(m.PreviewCardTrigger, { href: "#docs", delay: 0, closeDelay: 0, ...trigger }, "Docs"), h(m.PreviewCardPopup, popup, h(m.PreviewCardTitle, null, "The docs"), h(m.PreviewCardDescription, null, "All of them.")))); };
  await t.test("focus opens it and stays on the link; Escape and blur close it", async () => {
    await start();
    assert.equal(link().getAttribute("href"), "#docs");
    await on.focus(link());
    await on.until(card, "focus opens it");
    assert.ok(document.activeElement === link() && card().textContent === "The docsAll of them.");
    await on.key("Escape");
    assert.equal(card(), null);
    link().blur();
    await on.focus(link());
    await on.until(card, "focus opens it again");
    link().blur();
    await on.until(() => !card(), "blur closes it");
  });
  await t.test("the pointer opens it, and a press follows the link", async () => {
    const pressed = [];
    await start(null, { onClick: event => { pressed.push(event.defaultPrevented); event.preventDefault(); } });
    for (const type of ["pointerenter", "mouseenter", "mousemove"]) link().dispatchEvent(new on.window.MouseEvent(type, { bubbles: type === "mousemove" }));
    await on.until(card, "the pointer opens it");
    await on.click(link());
    assert.deepEqual(pressed, [false]);
  });
  await t.test("it opens at once only when the app says so", async () => {
    const opened = [], one = (id, delay) => h(m.PreviewCard, { key: id, onOpenChange: open => open && opened.push(id) }, h(m.PreviewCardTrigger, { id, href: "#docs", ...delay }, id), h(m.PreviewCardPopup, null, id));
    await on.clear();
    await on.show(h("div", null, one("later"), one("now", { delay: 0 })));
    // Both get the pointer at once, the slow one first.
    for (const id of ["later", "now"]) for (const type of ["pointerenter", "mouseenter", "mousemove"]) $(`#${id}`).dispatchEvent(new on.window.MouseEvent(type, { bubbles: type === "mousemove" }));
    await on.until(() => opened.length, "the pointer opens it");
    assert.equal(opened[0], "now");
  });
  await t.test("distance 8, with an arrow 12, or what the app says; a container; refused; and a handle", async () => {
    for (const [props, expected] of [[null, [8, "bottom", "center"]], [{ arrow: true, side: "top" }, [12, "top", "center"]], [{ side: "right", align: "start", sideOffset: 3 }, [3, "right", "start"]], [{ positioner: { className: "mine", sideOffset: 5 } }, [5, "bottom", "center"]]]) {
      await start(props);
      await on.focus(link());
      await on.until(card, "it opens");
      const positioner = $(".bui-positioner");
      assert.deepEqual([distance(positioner), positioner.dataset.side, positioner.dataset.align], expected, JSON.stringify(props));
      assert.deepEqual([!!$(".bui-preview-card-popup > .bui-preview-card-arrow"), positioner.className], [!!props?.arrow, props?.positioner ? "bui-positioner mine" : "bui-positioner"]);
    }
    await start({ align: "start", alignOffset: 9 });
    await on.focus(link());
    await on.until(card, "it opens");
    assert.match($(".bui-positioner").getAttribute("style"), /translate\(509px, /);
    const asked = [];
    await start(null, null, { onOpenChange: (open, details) => { asked.push([open, details.reason]); details.cancel(); } });
    await on.focus(link());
    await on.until(() => asked.length, "it asks the app");
    assert.deepEqual([asked[0], card()], [[true, "trigger-focus"], null]);
    const dark = document.createElement("div"), handle = m.createPreviewCardHandle();
    await on.clear();
    document.body.append(dark);
    await on.show(h("div", null, h(m.PreviewCardTrigger, { handle, payload: "INV-0042", href: "#pay", delay: 0 }, "Pay"), h(m.PreviewCard, { handle }, ({ payload }) => h(m.PreviewCardPopup, { portal: { container: dark } }, h(m.PreviewCardTitle, null, payload)))));
    await on.focus(link());
    await on.until(card, "it opens");
    assert.ok(dark.contains(card()) && $("strong").textContent === "INV-0042");
  });
  assert.deepEqual(on.errors, []);
});

test("navigation-menu: opens by click and key, moves between items, links, vertical, controlled and a router's link", async t => {
  const on = page(), { h, $, $$ } = on, m = on.components["navigation-menu"], document = on.window.document;
  placed(on);
  const item = (name, props) => h(m.NavigationMenuItem, { key: name, value: name }, h(m.NavigationMenuTrigger, { id: name, ...props }, name), h(m.NavigationMenuContent, null, h(m.NavigationMenuLink, { href: `#${name}`, id: `${name}-link` }, h(m.NavigationMenuLinkTitle, null, `All of ${name}`), h(m.NavigationMenuLinkDescription, null, "Read more."))));
  const site = (root, popup, ...more) => h(m.NavigationMenu, { "aria-label": "Site", ...root }, h(m.NavigationMenuList, null, item("Product"), item("Company"), h(m.NavigationMenuItem, { key: "p" }, h(m.NavigationMenuTriggerLink, { href: "#pricing", active: true }, "Pricing")), ...more), h(m.NavigationMenuPopup, popup));
  const start = async (...all) => { await on.clear(); await on.show(site(...all)); }, content = () => $(".bui-navigation-menu-viewport .bui-navigation-menu-content")?.textContent;
  await t.test("a click opens the content in the popup, another trigger changes it, Escape goes back", async () => {
    const changes = [];
    await start({ onValueChange: (value, details) => changes.push([value, details.reason]) });
    assert.deepEqual([$("nav").getAttribute("aria-label"), $("#Product").getAttribute("aria-expanded"), $("#Product .bui-navigation-menu-icon > svg").getAttribute("aria-hidden")], ["Site", "false", "true"]);
    await on.focus($("#Product"));
    await on.click($("#Product"));
    assert.deepEqual([content(), $("#Product").getAttribute("aria-expanded")], ["All of ProductRead more.", "true"]);
    await on.click($("#Company"));
    assert.equal($$(".bui-navigation-menu-viewport .bui-navigation-menu-content").at(-1).textContent, "All of CompanyRead more.");
    assert.equal($$(".bui-navigation-menu-popup").length, 1);
    await on.key("Escape");
    assert.equal($(".bui-navigation-menu-popup"), null);
    assert.deepEqual(changes, [["Product", "trigger-press"], ["Company", "trigger-press"], [null, "escape-key"]]);
  });
  await t.test("arrows move along the bar, also to a plain link; Down opens, and Tab goes into the content", async () => {
    await start();
    await on.focus($("#Product"));
    const seen = [];
    for (const key of ["ArrowRight", "ArrowRight", "ArrowLeft"]) { await on.key(key); seen.push(document.activeElement.textContent); }
    assert.deepEqual(seen, ["Company", "Pricing", "Company"]);
    await on.key("ArrowDown");
    assert.equal(content(), "All of CompanyRead more.");
    // The next Tab stop is a guard of Base UI, which passes focus on.
    assert.ok(document.activeElement.nextElementSibling.matches("[data-base-ui-focus-guard][tabindex='0']"));
    await on.focus(document.activeElement.nextElementSibling);
    assert.equal(document.activeElement.id, "Company-link");
  });
  await t.test("the current page, another icon or none, and a link of a router that closes the menu", async () => {
    const followed = [];
    await start(null, null, h(m.NavigationMenuItem, { key: "x", value: "x" }, h(m.NavigationMenuTrigger, { id: "x", icon: h("b", null, "+") }, "More"), h(m.NavigationMenuContent, null, h(m.NavigationMenuLink, { closeOnClick: true, render: h("a", { href: "#own", "data-router": "", onClick: event => { followed.push("own"); event.preventDefault(); } }) }, "Own"))));
    assert.deepEqual([$("a[href='#pricing']").getAttribute("aria-current"), $("a[href='#pricing']").className, $("#x .bui-navigation-menu-icon").innerHTML], ["page", "bui-navigation-menu-trigger", "<b>+</b>"]);
    await on.click($("#x"));
    const link = $("a[data-router]");
    assert.equal(link.className, "bui-navigation-menu-link");
    await on.click(link);
    assert.deepEqual([followed, $(".bui-navigation-menu-popup")], [["own"], null]);
    await on.click($("#Product"));
    await on.click($("#Product-link"));
    assert.ok($(".bui-navigation-menu-popup"), "a link closes it only when the app says so");
  });
  await t.test("vertical: said on the root for the CSS, up and down move, and the popup is where the app puts it", async () => {
    await start({ orientation: "vertical" }, { side: "right", align: "start", sideOffset: 4, positioner: { className: "mine", id: "own" } });
    assert.deepEqual([$("nav").dataset.orientation, $("nav").hasAttribute("orientation")], ["vertical", false]);
    await on.focus($("#Product"));
    await on.key("ArrowDown");
    assert.equal(document.activeElement.id, "Company");
    await on.click(document.activeElement);
    const { dataset, className, id } = $(".bui-positioner");
    assert.deepEqual([dataset.side, dataset.align, className, id], ["right", "start", "bui-positioner bui-navigation-menu-positioner mine", "own"]);
    await start();
    assert.equal($("nav").hasAttribute("data-orientation"), false);
  });
  await t.test("distance 8 or the app's, and offset along the trigger", async () => {
    const at = async popup => { await start(null, { align: "start", ...popup }); await on.click($("#Product")); const style = $(".bui-positioner").style; return [parseFloat(style.top), parseFloat(style.left)]; };
    const [top, left] = await at();
    assert.deepEqual([await at({ sideOffset: 3 }), await at({ alignOffset: 9 })], [[top - 5, left], [top, left + 9]]);
    assert.equal(top, 438);
  });
  await t.test("controlled, refused, a container, and other children of the popup", async () => {
    await start({ value: "Product", onValueChange: () => {} });
    await on.key("Escape");
    assert.equal(content(), "All of ProductRead more.");
    await start({ onValueChange: (_, details) => details.cancel() });
    await on.click($("#Product"));
    assert.equal($(".bui-navigation-menu-popup"), null);
    const dark = document.createElement("div");
    await start(null, { portal: { container: dark }, children: h("div", { id: "around" }, h(on.Base.NavigationMenu.Viewport, { className: "own" })) });
    document.body.append(dark);
    await on.click($("#Product"));
    assert.ok(dark.contains($(".bui-navigation-menu-popup > #around > .own .bui-navigation-menu-content") ?? $("#around .own")) && !$(".bui-navigation-menu-viewport"));
  });
  await t.test("the showcase that opens slower does so, as the stored one", async () => {
    for (const which of ["stored", "current"]) {
      const own = page(), showcases = own.window[which]["navigation-menu"], opened = [];
      await own.show(own.h("div", null, ["SlowerOpening", "Default"].map(name => own.h("section", { key: name, id: name }, own.h(showcases[name])))));
      // Both get the pointer at once, the slow one first.
      const first = ["SlowerOpening", "Default"].map(name => own.$(`#${name} .bui-navigation-menu-trigger`));
      for (const trigger of first) for (const type of ["mouseover", "mouseenter", "mousemove"]) trigger.dispatchEvent(new own.window.MouseEvent(type, { bubbles: type !== "mouseenter" }));
      for (const trigger of [first[1], first[0]]) await own.until(() => { for (const one of first) if (one.getAttribute("aria-expanded") === "true" && !opened.includes(one)) opened.push(one); return opened.includes(trigger); }, "it opens under the pointer");
      assert.deepEqual(opened.map(trigger => trigger.closest("section").id), ["Default", "SlowerOpening"], which);
      assert.deepEqual(own.errors, []);
    }
  });
  assert.deepEqual(on.errors, []);
});

test("toast: drawn by default or by the app, its action and close, where focus goes, a promise, and a manager outside of React", async t => {
  const on = page(), { h, $, $$, window } = on, m = on.components.toast, document = window.document;
  const texts = () => $$(".bui-toast").map(toast => toast.textContent);
  let manager;
  const Give = () => { manager = m.useToastManager(); return h("button", { id: "app" }, "Save"); };
  const start = async (viewport, provider) => { await on.clear(); await on.show(h(m.ToastProvider, { timeout: 0, ...provider }, h(Give), h(m.ToastViewport, viewport))); };
  const add = async options => { const id = manager.add(options); await on.settled(); return id; };
  await t.test("by default: title, description, action and close, and only what the toast has", async () => {
    await start();
    const pressed = [];
    await add({ title: "Archived", description: "Just now.", type: "success", actionProps: { children: "Undo", onClick: () => pressed.push("undo") } });
    const toast = $(".bui-toast");
    assert.deepEqual([toast.getAttribute("role"), toast.dataset.type, ...["aria-labelledby", "aria-describedby"].map(name => document.getElementById(toast.getAttribute(name))?.textContent), $("[role=region]").getAttribute("aria-label")], ["dialog", "success", "Archived", "Just now.", "Notifications"]);
    assert.deepEqual([$(".bui-toast > .bui-toast-content > .bui-toast-text > .bui-toast-title").textContent, $(".bui-toast-close").getAttribute("aria-label"), $(".bui-toast-close").textContent], ["Archived", "Dismiss", "×"]);
    await on.click($(".bui-toast-action"));
    assert.deepEqual(pressed, ["undo"]);
    await on.click($(".bui-toast-close"));
    assert.deepEqual(texts(), []);
    await add({ title: "Saved" });
    assert.deepEqual([$(".bui-toast-action"), $(".bui-toast-description"), texts()], [null, null, ["Saved×"]]);
  });
  await t.test("a function draws it another way, with its data, own texts and names", async () => {
    await start({ children: toast => h(m.Toast, { toast, className: "mine", swipeDirection: "left" }, h(m.ToastTitle, null, `New: ${toast.title}`), h("em", null, toast.data.by), h(m.ToastAction, null, "Open"), h(m.ToastClose, { "aria-label": "Close it" }, "Close")), id: "own", portal: { id: "around" } });
    await add({ title: "Note", data: { by: "Ada" } });
    assert.deepEqual([texts(), $(".bui-toast.mine > .bui-toast-content > em").textContent, $(".bui-toast-close").getAttribute("aria-label")], [["New: NoteAdaOpenClose"], "Ada", "Close it"]);
    assert.ok($("#around > #own.bui-toast-viewport"));
  });
  await t.test("focus goes back to where it was when the toast that had it closes, and not when it went elsewhere", async () => {
    const seen = [], scrolls = [];
    await start({ onFocus: () => seen.push("focus"), onBlur: () => seen.push("blur") });
    await on.focus($("#app"));
    $("#app").focus = function (options) { scrolls.push(options); on.window.HTMLElement.prototype.focus.call(this, options); };
    for (const title of ["One", "Two"]) await add({ title });
    for (const left of [1, 0]) {
      await on.focus($(".bui-toast-close"));
      await on.click($(".bui-toast-close"));
      assert.deepEqual([texts().length, document.activeElement === (left ? $(".bui-toast") : $("#app"))], [left, true], "to the next toast, which Base UI does, and after the last one back");
    }
    assert.deepEqual(scrolls.map(options => options?.preventScroll), [true], "and the page does not jump there");
    assert.ok(seen.includes("focus") && seen.includes("blur"), "the app's handlers run as well");
    const other = document.body.appendChild(document.createElement("input"));
    await add({ title: "Note" });
    await on.focus($(".bui-toast-close"));
    await on.focus(other);
    other.blur();
    await on.click($(".bui-toast-close"));
    assert.ok(document.activeElement === document.body, "it is not taken back to a place that was left");
    other.remove();
  });
  await t.test("F6 goes to the toasts, and Shift+Tab from there back", async () => {
    await start();
    await on.focus($("#app"));
    await add({ title: "Saved" });
    await on.key("F6");
    assert.ok(document.activeElement === $(".bui-toast-viewport") && $(".bui-toast").hasAttribute("data-expanded"));
    document.activeElement.dispatchEvent(new window.KeyboardEvent("keydown", { key: "Tab", shiftKey: true, bubbles: true, cancelable: true }));
    await on.settled();
    assert.ok(document.activeElement === $("#app"));
  });
  await t.test("a swipe takes it away, in its direction only", async () => {
    await start();
    await add({ title: "Saved" });
    const swipe = async x => {
      const fire = (type, clientX) => $(".bui-toast").dispatchEvent(new window.PointerEvent(type, { bubbles: true, cancelable: true, button: 0, buttons: 1, pointerId: 1, pointerType: "mouse", clientX, clientY: 100, movementX: clientX - 100 }));
      fire("pointerdown", 100);
      for (const part of [0.2, 0.6, 1]) fire("pointermove", 100 + x * part);
      await on.settled();
      fire("pointerup", 100 + x);
      await on.settled();
    };
    await swipe(-120);
    assert.equal(texts().length, 1);
    await swipe(120);
    assert.equal(texts().length, 0);
  });
  await t.test("a promise goes through its states, update changes one, and an urgent one is announced at once", async () => {
    await start();
    for (const [how, last] of [["done", "Uploaded: a.png"], ["stop", "Failed"]]) {
      let settle;
      const work = manager.promise(new Promise((done, stop) => { settle = { done, stop }; }), { loading: "Uploading", success: name => ({ title: `Uploaded: ${name}` }), error: { title: "Failed" } }).catch(() => {});
      await on.settled();
      assert.deepEqual([$(".bui-toast").dataset.type, $(".bui-toast-text").textContent], ["loading", "Uploading"]);
      settle[how]("a.png");
      await work;
      await on.settled();
      assert.deepEqual([$(".bui-toast").dataset.type, $(".bui-toast-text").textContent.includes(last)], [how === "done" ? "success" : "error", true]);
      manager.close();
      await on.settled();
    }
    const id = await add({ title: "One", priority: "high" });
    assert.deepEqual([$(".bui-toast").getAttribute("role"), $("[role=alert]").textContent], ["alertdialog", "One"]);
    manager.update(id, { title: "Two" });
    await on.settled();
    assert.equal($(".bui-toast-title").textContent, "Two");
  });
  await t.test("a manager outside of React, the limit, and a container with its own mode", async () => {
    const outside = m.createToastManager(), dark = document.createElement("div");
    await start({ portal: { container: dark } }, { toastManager: outside, limit: 1 });
    document.body.append(dark);
    for (const title of ["One", "Two"]) outside.add({ title });
    await on.settled();
    assert.deepEqual([$$(".bui-toast").map(toast => [toast.querySelector("h2").textContent, toast.hasAttribute("data-limited")]), dark.contains($(".bui-toast"))], [[["Two", false], ["One", true]], true]);
  });
  await t.test("the showcase of a promise looks as the stored one when it is kept", async () => {
    await same("toast", "Promise", async (on, take) => {
      await on.click(on.$("button"));
      take();
      await on.until(() => on.$(".bui-toast[data-type=success]"), "the upload is finished");
      take();
    });
  });
  assert.deepEqual(on.errors, []);
});
