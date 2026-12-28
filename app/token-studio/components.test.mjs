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
    // What a select has chosen is its value below. A server also writes it on the option.
    const attributes = [...[...node.attributes].filter(({ name }) => !(name === "selected" && node.localName === "option") && !undone(node, name)), ...gone(node)].map(({ name, value }) => `${name}="${references.includes(name) ? value.split(/\s+/).filter(Boolean).map(id => `${stable(id)} → ${places.get(id) ?? "nothing"}`).join(", ") : stable(value)}"`).sort();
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
  pagination: [['.bui-native-select > select[id^="base-ui-"]:not([aria-labelledby])', "id"]],
  // `SpinnerStatus` is always a `span`. One of eight variants was a `div`; the CSS makes both `display: flex`.
  spinner: [['span.bui-spinner-status[data-orientation="vertical"][role="status"]', "<div>"]],
  // Each `Skeleton` is hidden itself, not only through the stack or row around it, and so is the dot, as the matrix asks: neither holds anything to read.
  skeleton: [['[aria-hidden="true"] .bui-skeleton[aria-hidden="true"]', "aria-hidden"]], badge: [['.bui-badge-dot[aria-hidden="true"]', "aria-hidden"]],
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
      if (["tooltip", "kbd"].includes(id)) taken[`${what}, focused ${i}`] = picture(on, known[id], met);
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
    // A page has the style that Base UI hides a scrollbar with in its head. Here it comes with the HTML.
    window.document.head.append(...on.$$("style[data-href='base-ui-disable-scrollbar']"));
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
  window.Element.prototype.getBoundingClientRect = function () { return this.matches("[aria-haspopup], [data-base-ui-tooltip-trigger]") ? new window.DOMRect(500, 400, 100, 30) : new window.DOMRect(); };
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

/* Package f: display and navigation. */
/** What a framework brings: a link with an address of its own, and a picture that sets more than the app writes. */
function framework({ window: { React } }) {
  return {
    Link: React.forwardRef(function Link({ to, ...props }, ref) { return React.createElement("a", { ref, href: to, "data-router": "", ...props }); }),
    Image: React.forwardRef(function Image({ priority, ...props }, ref) { return React.createElement("img", { ref, "data-framework": "", loading: priority ? "eager" : "lazy", ...props }); }),
  };
}
/** The elements that Tab reaches, in order. */
const stops = ({ $$ }) => $$("a[href], button, input, select, textarea, [tabindex]").filter(element => !element.disabled && element.tabIndex >= 0);
/** What a screen reader has to read: the text outside `aria-hidden`. */
const read = element => [...element.childNodes].map(node => (node.nodeType === 3 ? node.data : node.nodeType !== 1 || node.getAttribute("aria-hidden") === "true" ? "" : read(node))).join("");
const attributesOf = (element, ...names) => names.map(name => element.getAttribute(name));

test("accordion: one and several open, headings, panels that stay, controlled, refused and disabled", async t => {
  const on = page(), { h, $, $$ } = on, { Accordion, AccordionItem, AccordionPanel, AccordionTrigger } = on.components.accordion, { createRef, useState } = on.window.React;
  const item = (value, { trigger, panel, ...props } = {}) => h(AccordionItem, { key: value, value, ...props }, h(AccordionTrigger, { id: value, ...trigger }, `About ${value}`), h(AccordionPanel, panel, `All of ${value}`));
  const shown = () => $$(".bui-accordion-panel:not([hidden])").map(panel => panel.textContent), expanded = () => $$("button").map(button => button.getAttribute("aria-expanded"));
  await t.test("one at a time, or several; by click and by a handler that hears it once", async () => {
    for (const [multiple, both] of [[false, ["All of b"]], [true, ["All of a", "All of b"]]]) {
      await on.clear();
      const changes = [];
      await on.show(h(Accordion, { multiple, defaultValue: ["a"], onValueChange: (value, details) => changes.push([value.join(), details.reason]) }, item("a"), item("b")));
      assert.deepEqual([shown(), expanded()], [["All of a"], ["true", "false"]]);
      await on.click($("#b"));
      assert.deepEqual(shown(), both);
      assert.deepEqual(changes, [[multiple ? "a,b" : "b", "trigger-press"]]);
      await on.click($("#b"));
      assert.deepEqual(shown(), multiple ? ["All of a"] : [], "all can be closed");
    }
  });
  await t.test("the button is in a heading and controls its panel, which has its name; the arrow is hidden", async () => {
    await on.clear();
    const heading = createRef(), button = createRef();
    await on.show(h(Accordion, { defaultValue: ["a"] }, item("a", { trigger: { ref: button, header: { ref: heading, render: h("h2"), className: "mine", title: "Heading" } } }), item("b")));
    assert.ok(button.current === $("#a") && heading.current === $("h2") && heading.current.firstChild === button.current);
    assert.deepEqual([heading.current.className, heading.current.title, button.current.title, $$("h3").length], ["bui-accordion-header mine", "Heading", "", 1]);
    const panel = $(".bui-accordion-panel");
    assert.deepEqual([attributesOf(button.current, "aria-controls"), attributesOf(panel, "role", "aria-labelledby")], [[panel.id], ["region", "a"]]);
    assert.deepEqual([$(".bui-accordion-icon svg").getAttribute("aria-hidden"), read(button.current)], ["true", "About a"]);
    assert.ok(panel.firstChild.matches(".bui-accordion-content") && panel.children.length === 1, "the padding is on a box inside");
    await on.clear();
    await on.show(h(Accordion, null, item("a", { trigger: { icon: h("i", { "aria-hidden": true }, "+") } }), item("b", { trigger: { icon: null } })));
    assert.deepEqual($$(".bui-accordion-icon").map(icon => icon.innerHTML), ['<i aria-hidden="true">+</i>', ""]);
  });
  await t.test("a closed panel is gone, or stays hidden, or can be found by the browser", async () => {
    for (const [props, hidden] of [[{}, undefined], [{ keepMounted: true }, ""], [{ hiddenUntilFound: true }, "until-found"]]) for (const place of ["root", "panel"]) {
      await on.clear();
      await on.show(h(Accordion, place === "root" ? props : null, item("a", { panel: place === "panel" ? props : undefined })));
      assert.equal($(".bui-accordion-panel")?.getAttribute("hidden"), hidden, `${Object.keys(props)} on the ${place}`);
    }
    $(".bui-accordion-panel").dispatchEvent(new on.window.Event("beforematch", { bubbles: true }));
    await on.settled();
    assert.deepEqual([shown(), expanded()], [["All of a"], ["true"]], "found");
  });
  await t.test("controlled with values that are not text, refused by the item and by the app, stopped, disabled", async () => {
    await on.clear();
    function Controlled() { const [value, set] = useState([2]); return h(Accordion, { value, onValueChange: set }, [1, 2].map(n => h(AccordionItem, { key: n, value: n }, h(AccordionTrigger, null, n), h(AccordionPanel, null, `Number ${n}`)))); }
    await on.show(h(Controlled));
    assert.deepEqual(shown(), ["Number 2"]);
    await on.click($("button"));
    assert.deepEqual(shown(), ["Number 1"]);
    const heard = [];
    for (const [name, root, props] of [["value", { value: [] }], ["cancel", { onValueChange: (_, details) => details.cancel() }], ["the item", {}, { onOpenChange: (open, details) => { heard.push(open); details.cancel(); } }], ["the event", {}, { trigger: { onClick: event => event.preventBaseUIHandler() } }], ["disabled", { disabled: true }], ["disabled item", {}, { disabled: true }]]) {
      await on.clear();
      await on.show(h(Accordion, root, item("a", props)));
      await on.click($("#a"));
      assert.deepEqual([shown(), expanded()], [[], ["false"]], name);
    }
    assert.deepEqual([heard, $("#a").getAttribute("aria-disabled")], [[true], "true"]);
  });
  assert.deepEqual(on.errors, []);
});

test("collapsible: the button controls its panel, controlled and not, a panel that stays, its arrow", async () => {
  const on = page(), { h, $ } = on, { Collapsible, CollapsiblePanel, CollapsibleTrigger } = on.components.collapsible, { createRef, useState } = on.window.React;
  const parts = (trigger, panel) => [h(CollapsibleTrigger, { key: 1, ...trigger }, "Order details"), h(CollapsiblePanel, { key: 2, ...panel }, "Two books")], panel = () => $(".bui-collapsible-panel"), changes = [], button = createRef();
  await on.show(h(Collapsible, { onOpenChange: (open, details) => changes.push([open, details.reason]) }, parts({ ref: button })));
  assert.deepEqual([panel(), attributesOf($("button"), "aria-expanded", "type"), read($("button"))], [null, ["false", "button"], "Order details"]);
  await on.click($("button"));
  assert.ok(button.current === $("button") && panel().firstChild.matches(".bui-collapsible-content") && panel().textContent === "Two books");
  assert.deepEqual(attributesOf($("button"), "aria-expanded", "aria-controls"), ["true", panel().id]);
  await on.click($("button"));
  assert.deepEqual([panel(), changes], [null, [[true, "trigger-press"], [false, "trigger-press"]]]);
  for (const [props, hidden] of [[{ keepMounted: true }, ""], [{ hiddenUntilFound: true }, "until-found"]]) {
    await on.clear();
    await on.show(h(Collapsible, null, parts(null, props)));
    assert.equal(panel().getAttribute("hidden"), hidden);
    await on.click($("button"));
    assert.equal(panel().hidden, false);
  }
  await on.clear();
  function Controlled() { const [open, set] = useState(true); return h("div", null, h("b", null, String(open)), h(Collapsible, { open, onOpenChange: set }, parts())); }
  await on.show(h(Controlled));
  await on.click($("button"));
  assert.deepEqual([$("b").textContent, panel()], ["false", null]);
  for (const props of [{ open: false }, { onOpenChange: (_, details) => details.cancel() }, { disabled: true }]) {
    await on.clear();
    await on.show(h(Collapsible, props, parts()));
    await on.click($("button"));
    assert.equal(panel(), null, Object.keys(props)[0]);
  }
  for (const [icon, html] of [[h("i", { "aria-hidden": true }, "+"), '<i aria-hidden="true">+</i>'], [null, ""]]) {
    await on.show(h(Collapsible, null, parts({ icon })));
    assert.equal($(".bui-collapsible-icon").innerHTML, html);
  }
  assert.deepEqual(on.errors, []);
});

test("avatar: the fallback until the image has loaded and when it cannot, and a framework's image", async () => {
  const on = page(), { h, $ } = on, { Avatar, AvatarFallback, AvatarImage } = on.components.avatar, { Image } = framework(on), loads = [], states = [];
  // jsdom loads no pictures, so the test says when one has loaded.
  on.window.Image = class { constructor() { loads.push(this); } };
  const one = image => h(Avatar, null, h(AvatarImage, { src: "/deniz.jpg", alt: "Deniz Acar", onLoadingStatusChange: status => states.push(status), ...image }), h(AvatarFallback, null, "DA")), shown = () => [$("img")?.getAttribute("alt") ?? null, $(".bui-avatar-fallback")?.textContent ?? null];
  await on.show(one());
  assert.deepEqual([shown(), loads.at(-1).src], [[null, "DA"], "/deniz.jpg"]);
  loads.at(-1).onload();
  await on.settled();
  assert.deepEqual([shown(), states], [["Deniz Acar", null], ["loading", "loaded"]]);
  await on.clear();
  await on.show(one());
  loads.at(-1).onerror();
  await on.settled();
  assert.deepEqual([shown(), states.at(-1)], [[null, "DA"], "error"]);
  await on.clear();
  await on.show(one({ keepMounted: true, width: 40, render: h(Image, { priority: true }) }));
  const image = $("img.bui-avatar-image[data-framework][loading=eager][width='40']");
  Object.defineProperties(image, { complete: { value: true }, naturalWidth: { value: 40 } });
  assert.deepEqual([shown(), image.getAttribute("aria-hidden")], [["Deniz Acar", "DA"], "true"], "one of the two is read");
  image.dispatchEvent(new on.window.Event("load"));
  await on.settled();
  assert.deepEqual([shown(), image.getAttribute("aria-hidden"), states.at(-1)], [["Deniz Acar", null], null, "loaded"]);
  await on.show(h("p", null, h(Avatar, { "aria-hidden": true }, h(AvatarFallback, null, "DA")), "Deniz Acar"));
  assert.equal(read($("p")), "Deniz Acar");
  assert.deepEqual(on.errors, []);
});

for (const [id, name, role] of [["progress", "Progress", "progressbar"], ["meter", "Meter", "meter"]]) test(`${id}: the name, the range, the text of the value and the filled part`, async () => {
  const on = page(), { h, $ } = on, m = on.components[id], [Root, Label, Value, Track] = ["", "Label", "Value", "Track"].map(part => m[name + part]);
  const bar = () => $(`[role=${role}]`), text = () => $(`.bui-${id}-value`).textContent, filled = () => $(`.bui-${id}-track > .bui-${id}-indicator`).style.width;
  const show = async (props, child) => { await on.clear(); await on.show(h(Root, { locale: "en-US", ...props }, h(Label, null, "Storage"), h(Value, null, child), h(Track))); return [attributesOf(bar(), "aria-valuemin", "aria-valuenow", "aria-valuemax", "aria-valuetext"), text(), filled()]; };
  for (const [props, now, shown, width] of [[{ value: 0 }, ["0", "0", "100", "0%"], "0%", "0%"], [{ value: 100 }, ["0", "100", "100", "100%"], "100%", "100%"], [{ value: 6, max: 8 }, ["0", "6", "8", "75%"], "75%", "75%"], [{ value: 30, min: 20, max: 40 }, ["20", "30", "40", "50%"], "50%", "50%"]]) assert.deepEqual(await show(props), [now, shown, width], JSON.stringify(props));
  assert.equal(on.window.document.getElementById(bar().getAttribute("aria-labelledby")).className, `bui-${id}-label`);
  assert.equal(read(bar()).replace(/x$/, ""), "Storage", "the text is read as the value, not twice"); // Base UI ends it with a hidden letter
  assert.deepEqual(await show({ value: 1234.5, max: 5000, format: { style: "currency", currency: "USD" } }), [["0", "1234.5", "5000", "$1,234.50"], "$1,234.50", "24.69%"]);
  assert.equal((await show({ value: 6, max: 8 }, (formatted, value) => `${value} of 8 (${formatted})`))[1], "6 of 8 (75%)");
  assert.equal((await show({ value: 6, max: 8, getAriaValueText: (_, value) => `${value} seats` }))[0][3], "6 seats");
  await on.show(h(Root, { value: 5, "aria-label": "Disk" }, h(Track, null, h("i"))));
  assert.deepEqual([bar().getAttribute("aria-label"), $(`.bui-${id}-track`).innerHTML], ["Disk", "<i></i>"]);
  if (id === "progress") {
    assert.deepEqual(await show({ value: null }), [["0", null, "100", "indeterminate progress"], "", ""]);
    assert.ok([bar(), $(".bui-progress-track"), $(".bui-progress-indicator")].every(element => element.hasAttribute("data-indeterminate")), "for the CSS that moves it");
    assert.equal((await show({ value: null }, formatted => (formatted === "indeterminate" ? "Starting…" : formatted)))[1], "Starting…");
  }
  assert.deepEqual(on.errors, []);
});

test("scroll-area: a Tab stop only while it scrolls, which bars, the props and the ref of what scrolls", async t => {
  const on = page(), { h, $, $$ } = on, { ScrollArea } = on.components["scroll-area"], { createRef } = on.window.React, viewport = () => $(".bui-scroll-area-viewport");
  // jsdom has no layout: the box is 100 by 100, its content as large as the test says.
  const content = { width: 100, height: 100 };
  for (const [name, size] of [["clientWidth", () => 100], ["clientHeight", () => 100], ["scrollWidth", () => content.width], ["scrollHeight", () => content.height]]) Object.defineProperty(on.window.HTMLElement.prototype, name, { configurable: true, get() { return this.matches(".bui-scroll-area-viewport") ? size() : 0; } });
  const show = async (size, props) => { await on.clear(); Object.assign(content, { width: 100, height: 100 }, size); await on.show(h(ScrollArea, props, h("p", null, "Notes"))); return $$(".bui-scroll-area-scrollbar").map(bar => bar.dataset.orientation); };
  await t.test("each direction that does not fit has a bar, unless `scrollbars` names one", async () => {
    for (const [size, scrollbars, bars, tab] of [[{}, undefined, [], -1], [{ height: 300 }, undefined, ["vertical"], 0], [{ width: 300 }, undefined, ["horizontal"], 0], [{ width: 300, height: 300 }, undefined, ["vertical", "horizontal"], 0], [{ width: 300, height: 300 }, "vertical", ["vertical"], 0], [{ width: 300, height: 300 }, "horizontal", ["horizontal"], 0]]) {
      assert.deepEqual([await show(size, { scrollbars }), viewport().tabIndex], [bars, tab], JSON.stringify([size, scrollbars]));
      assert.equal($$(".bui-scroll-area-scrollbar > .bui-scroll-area-thumb").length, bars.length);
      if (bars.length === 2) assert.ok($(".bui-scroll-area > [aria-hidden=true]:last-child:not(.bui-scroll-area-scrollbar)"), "and the corner between them");
    }
  });
  await t.test("the ref and the look are of the box, `viewport` is of what scrolls", async () => {
    const box = createRef(), scrolls = createRef(), scrolled = [];
    await show({ height: 300 }, { ref: box, className: "mine", style: { height: 100 }, viewport: { ref: scrolls, className: "inner", role: "region", "aria-label": "Notes", onScroll: event => scrolled.push(event.currentTarget) } });
    assert.ok(box.current === $(".bui-scroll-area.mine") && scrolls.current === viewport() && box.current.style.height === "100px");
    assert.deepEqual([viewport().className.replace(" base-ui-disable-scrollbar", ""), ...attributesOf(viewport(), "role", "aria-label"), $(".bui-scroll-area-viewport > .bui-scroll-area-content > p").textContent], ["bui-scroll-area-viewport inner", "region", "Notes", "Notes"]);
    viewport().dispatchEvent(new on.window.Event("scroll"));
    assert.ok(scrolled.length === 1 && scrolled[0] === viewport());
  });
  await t.test("`fade` is for the CSS of what scrolls", async () => {
    for (const [props, fade] of [[{}, null], [{ fade: false }, null], [{ fade: true }, "true"], [{ fade: true, viewport: { "data-fade": "own" } }, "own"]]) {
      await show({ height: 300 }, props);
      assert.deepEqual([viewport().getAttribute("data-fade"), $(".bui-scroll-area").hasAttribute("fade")], [fade, false]);
    }
  });
  assert.deepEqual(on.errors, []);
});

test("separator: a separator in both directions, or only a line", async () => {
  const on = page(), { h, $ } = on, { Separator } = on.components.separator, names = ["role", "aria-orientation", "data-orientation", "aria-hidden"];
  for (const [props, expected] of [[null, ["separator", "horizontal", "horizontal", null]], [{ orientation: "vertical" }, ["separator", "vertical", "vertical", null]], [{ "aria-hidden": true }, ["separator", "horizontal", "horizontal", "true"]], [{ render: h("li"), role: "presentation" }, ["presentation", "horizontal", "horizontal", null]]]) {
    await on.show(h(Separator, props));
    assert.deepEqual(attributesOf($(".bui-separator"), ...names), expected);
  }
  assert.deepEqual(on.errors, []);
});

test("card: a form, a heading of another level, a framework's image, and a link that is the only Tab stop", async () => {
  const on = page(), { h, $, $$ } = on, { Button } = on.components.button, { Card, CardAction, CardBody, CardContent, CardDescription, CardFooter, CardHeader, CardLink, CardMedia, CardTitle } = on.components.card, { Link, Image } = framework(on), sent = [], opened = [];
  await on.show(h(Card, { render: h("form", { "aria-label": "Plan" }), onSubmit: event => { event.preventDefault(); sent.push(new on.window.FormData(event.currentTarget).get("name")); } }, h(CardHeader, null, h(CardTitle, { render: h("h2") }, "Plan"), h(CardDescription, null, "Monthly"), h(CardAction, { render: h(Button, { variant: "ghost" }) }, "Help")), h(CardContent, null, h("input", { name: "name", defaultValue: "Team" })), h(CardFooter, null, h(Button, { type: "submit" }, "Save"))));
  assert.ok($("form.bui-card[aria-label=Plan] > header.bui-card-header > h2.bui-card-title") && !$("article"));
  assert.deepEqual([$(".bui-card-action").className.split(" ").sort(), $(".bui-card-action").dataset.variant, $(".bui-card-action").type], [["bui-button", "bui-card-action"], "ghost", "button"], "one element, both classes");
  await on.click($("footer button"));
  assert.deepEqual(sent, ["Team"]);
  await on.clear();
  await on.show(h(Card, { orientation: "horizontal" }, h(CardMedia, { alt: "Two hills", src: "/hills.jpg", render: h(Image, { priority: true }) }), h(CardBody, null, h(CardHeader, null, h(CardTitle, null, h(CardLink, { render: h(Link, { to: "#walk" }), onClick: event => opened.push(event.currentTarget.getAttribute("href")) }, "Walk"))))));
  assert.ok($("article > img.bui-card-media[data-framework][loading=eager][alt='Two hills']") && $("article > .bui-card-body h3 > a.bui-card-link[data-router]"));
  assert.deepEqual(stops(on), [$(".bui-card-link")], "one link in the tab order");
  await on.click($("a"));
  assert.deepEqual([opened, $$("a").length], [["#walk"], 1]);
  assert.deepEqual(on.errors, []);
});

test("item: a row that is a link or a button with only phrasing content in it, and a list with lines", async () => {
  const on = page(), { h, $, $$ } = on, { Item, ItemActions, ItemChevron, ItemContent, ItemDescription, ItemFooter, ItemGroup, ItemHeader, ItemImage, ItemMedia, ItemTitle } = on.components.item, { Link, Image } = framework(on), clicks = [], span = h("span");
  const inside = [h(ItemHeader, { key: 1, render: span }, "New"), h(ItemMedia, { key: 2, variant: "icon" }, h(ItemImage, { alt: "", src: "/hills.jpg", render: h(Image) })), h(ItemContent, { key: 3, render: span }, h(ItemTitle, null, "Walk"), h(ItemDescription, null, "14 km")), h(ItemActions, { key: 4, render: span }, h(ItemChevron)), h(ItemFooter, { key: 5, render: span }, "Today")];
  for (const [name, render, selector] of [["a", h("a", { href: "#walk" }), "a[href='#walk']"], ["router", h(Link, { to: "#walk" }), "a[data-router][href='#walk']"], ["button", h("button", { type: "button" }), "button[type=button]"]]) {
    await on.clear();
    await on.show(h(Item, { render, onClick: () => clicks.push(name) }, inside));
    const row = $(`${selector}.bui-item`);
    assert.deepEqual([stops(on), $$(".bui-item *").filter(element => !["span", "img", "svg", "path"].includes(element.localName))], [[row], []], name);
    assert.deepEqual([read(row), $(".bui-item-chevron").getAttribute("aria-hidden"), $("img").alt, $("img").hasAttribute("data-framework"), $(".bui-item-media").dataset.variant], ["NewWalk14 kmToday", "true", "", true, "icon"]);
    await on.click($(".bui-item-title"));
  }
  assert.deepEqual(clicks, ["a", "router", "button"]);
  await on.clear();
  await on.show(h(ItemGroup, { divided: true, "aria-label": "Walks" }, ["Hills", "Lake"].map(name => h("li", { key: name }, h(Item, null, h(ItemTitle, { render: h("h3") }, name))))));
  assert.deepEqual([$$("ul.bui-item-group[data-divided=''] > li > div.bui-item > h3.bui-item-title").length, $$(".bui-item-group > :not(li)").length], [2, 0]);
  await on.show(h(ItemGroup));
  assert.equal($("ul").hasAttribute("data-divided"), false);
  await on.show(h(ItemChevron, { viewBox: "0 0 8 8" }, h("circle", { r: 2 })));
  assert.deepEqual([$("svg").getAttribute("viewBox"), $("svg").innerHTML], ["0 0 8 8", '<circle r="2"></circle>']);
  assert.deepEqual(on.errors, []);
});

test("badge: four looks in seven tones, a link, what is read, and one that can be removed", async () => {
  const on = page(), { h, $, $$ } = on, { Badge, BadgeDot, BadgeHidden, BadgeRemove, BadgeText } = on.components.badge, { useState } = on.window.React;
  for (const variant of [undefined, "soft", "outline", "ghost"]) for (const tone of [undefined, "info", "success", "warning", "danger", "neutral", "secondary"]) {
    await on.show(h(Badge, { variant, tone }, "Paid"));
    assert.deepEqual([...$(".bui-badge").attributes].map(({ name, value }) => [name, value]), [["class", "bui-badge"], ...(variant ? [["data-variant", variant]] : []), ...(tone ? [["data-tone", tone]] : [])]);
  }
  await on.show(h(Badge, { render: h("a", { href: "#paid" }), size: "large" }, h(BadgeDot), h(BadgeText, null, "3"), h(BadgeHidden, null, " unpaid")));
  assert.deepEqual([$("a.bui-badge").getAttribute("href"), $("a").dataset.size, read($("a")), stops(on).length, $(".bui-badge-dot").getAttribute("aria-hidden")], ["#paid", "large", "3 unpaid", 1, "true"]);
  await on.clear();
  function Tags() { const [tags, set] = useState(["Design", "Code"]); return h("form", { onSubmit: () => assert.fail("it is not a submit button") }, tags.map(tag => h(Badge, { key: tag }, tag, h(BadgeRemove, { "aria-label": `Remove ${tag}`, onClick: () => set(tags.filter(other => other !== tag)) })))); }
  await on.show(h(Tags));
  assert.ok($$(".bui-badge-remove > svg[aria-hidden=true]").length === 2 && read($(".bui-badge")) === "Design");
  await on.click($("[aria-label='Remove Design']"));
  assert.deepEqual($$(".bui-badge").map(badge => badge.textContent), ["Code"]);
  await on.show(h(BadgeRemove, { "aria-label": "Remove", disabled: true }, "x"));
  assert.deepEqual([$("button").textContent, $("button").disabled], ["x", true]);
  assert.deepEqual(on.errors, []);
});

test("alert: an icon for each tone, another one or none, the app's role, a list, a link and the close button", async () => {
  const on = page(), { h, $ } = on, { Alert, AlertAction, AlertActions, AlertClose, AlertContent, AlertDescription, AlertTitle } = on.components.alert, icons = {};
  for (const tone of ["info", "success", "warning", "danger", undefined]) {
    await on.show(h(Alert, { tone }, "Saved"));
    icons[tone] = $(".bui-alert > .bui-alert-icon > svg[aria-hidden=true]").innerHTML;
    assert.deepEqual([$(".bui-alert").getAttribute("data-tone"), read($(".bui-alert"))], [tone ?? null, "Saved"]);
  }
  assert.deepEqual([new Set(Object.values(icons)).size, icons.undefined], [4, icons.info]);
  await on.clear();
  for (const [icon, html] of [[false, null], [null, null], [h("i", { "aria-hidden": true }), '<i aria-hidden="true"></i>']]) {
    await on.show(h(Alert, { icon, tone: "danger" }, "Failed"));
    assert.equal($(".bui-alert-icon")?.innerHTML ?? null, html);
  }
  assert.equal($(".bui-alert").getAttribute("role"), null, "it is there from the start");
  const clicks = [];
  await on.show(h("form", { onSubmit: () => assert.fail("none of them submits") }, h(Alert, { role: "alert", shape: "banner", variant: "solid" }, h(AlertContent, null, h(AlertTitle, { render: h("h2") }, "Not saved"), h(AlertDescription, { render: h("div") }, h("ul", null, h("li", null, "No name"))), h(AlertActions, null, h(AlertAction, { onClick: () => clicks.push("again") }, "Again"), h(AlertAction, { render: h("a", { href: "#help" }) }, "Help"))), h(AlertClose, { onClick: () => clicks.push("close") }))));
  assert.ok($("[role=alert] h2.bui-alert-title") && $("div.bui-alert-description > ul > li") && $("a.bui-alert-action[href='#help']:not([type])"));
  assert.equal($(".bui-alert-close").getAttribute("aria-label"), "Dismiss");
  await on.click($(".bui-alert-action"));
  await on.click($(".bui-alert-close"));
  assert.deepEqual(clicks, ["again", "close"]);
  await on.show(h(AlertClose, { "aria-label": "Kapat" }, "x"));
  assert.deepEqual([$("button").getAttribute("aria-label"), $("button").textContent], ["Kapat", "x"]);
  assert.deepEqual(on.errors, []);
});

test("empty: with an icon, with avatars, a heading of another level, announced", async () => {
  const on = page(), { h, $, $$ } = on, { Empty, EmptyActions, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } = on.components.empty, { Avatar, AvatarFallback } = on.components.avatar, { Button } = on.components.button;
  await on.show(h(Empty, { variant: "outline" }, h(EmptyMedia, { variant: "icon", "aria-hidden": true }, h("svg")), h(EmptyHeader, { role: "status" }, h(EmptyTitle, { render: h("h2") }, "No files"), h(EmptyDescription, null, "Add one.")), h(EmptyActions, null, h(Button, null, "Add"))));
  assert.deepEqual([$("[role=status]").textContent, $("h2.bui-empty-title").textContent, read($(".bui-empty")), $(".bui-empty-media").dataset.variant, stops(on).length], ["No filesAdd one.", "No files", "No filesAdd one.Add", "icon", 1]);
  await on.show(h(Empty, null, h(EmptyMedia, { "aria-hidden": true }, ["DA", "EK"].map(name => h(Avatar, { key: name }, h(AvatarFallback, null, name)))), h(EmptyHeader, null, h(EmptyTitle, null, "No members"))));
  assert.deepEqual([$$(".bui-empty-media:not([data-variant]) > .bui-avatar").length, $("h3").textContent, read($(".bui-empty"))], [2, "No members", "No members"]);
  assert.deepEqual(on.errors, []);
});

test("skeleton: nothing but the hidden text is read", async () => {
  const on = page(), { h, $, $$ } = on, { Skeleton, SkeletonHidden, SkeletonRow, SkeletonStack } = on.components.skeleton;
  await on.show(h("section", { "aria-busy": true }, h(SkeletonHidden, { role: "status" }, "Loading comments"), h(SkeletonStack, null, h(SkeletonRow, null, h(Skeleton, { shape: "circle", style: { width: 40, height: 40 } }), h(Skeleton, { shape: "text", animation: "none" }, "Deniz Acar")), h(Skeleton, { className: "wide", animation: "wave" }))));
  assert.deepEqual([read($("section")), $$(".bui-skeleton").length, $$(".bui-skeleton:not([aria-hidden=true])").length, $(".bui-skeleton").style.width, stops(on).length], ["Loading comments", 3, 0, "40px", 0]);
  assert.deepEqual(on.errors, []);
});

test("breadcrumb: the landmark, this page, separators, a router's link and a menu of hidden steps", async () => {
  const on = page(), { h, $, $$ } = on, m = on.components.breadcrumb, menu = on.components.menu, { Link } = framework(on), clicks = [], button = on.window.React.createRef();
  placed(on);
  const step = (key, child) => h(m.BreadcrumbItem, { key }, child);
  await on.show(h(m.Breadcrumb, null, h(m.BreadcrumbList, null,
    step(1, h(m.BreadcrumbLink, { render: h(Link, { to: "#home" }), onClick: event => clicks.push(event.currentTarget.getAttribute("href")) }, h(m.BreadcrumbText, null, "Home"))), h(m.BreadcrumbSeparator, { key: 2 }),
    step(3, h(menu.Menu, null, h(menu.MenuTrigger, { ref: button, render: h(m.BreadcrumbMenuButton, { "aria-label": "Hidden pages" }) }, "…"), h(menu.MenuPopup, null, h(menu.MenuLinkItem, { href: "#docs" }, "Docs")))), h(m.BreadcrumbSeparator, { key: 4 }, "/"),
    step(5, h(m.BreadcrumbPage, null, "Tokens")))));
  assert.deepEqual([...attributesOf($("nav"), "aria-label"), $("ol").children.length, $("[aria-current=page]").textContent, read($("nav"))], ["Breadcrumb", 5, "Tokens", "Home…Tokens"]);
  assert.deepEqual($$(".bui-breadcrumb-separator").map(line => [...attributesOf(line, "role", "aria-hidden"), line.firstChild.nodeName, line.textContent]), [["presentation", "true", "svg", ""], ["presentation", "true", "#text", "/"]]);
  const trigger = $("button.bui-breadcrumb-menu");
  assert.deepEqual([stops(on), button.current === trigger, ...attributesOf(trigger, "aria-haspopup", "aria-expanded", "aria-label")], [[$("a"), trigger], true, "menu", "false", "Hidden pages"]);
  await on.click($("a"));
  assert.deepEqual(clicks, ["#home"]);
  await on.focus(trigger);
  await on.click(trigger);
  assert.deepEqual([$("[role=menu] a").getAttribute("href"), trigger.getAttribute("aria-expanded"), trigger.hasAttribute("data-popup-open")], ["#docs", "true", true]);
  await on.key("Escape");
  assert.ok(!$("[role=menu]") && on.window.document.activeElement === trigger);
  await on.show(h("form", null, h(m.BreadcrumbMenuButton, null, "…")));
  assert.equal($("form button").type, "button", "by itself it does not submit");
  await on.show(h(m.Breadcrumb, { "aria-label": "Sayfa yolu" }));
  assert.equal($("nav").getAttribute("aria-label"), "Sayfa yolu");
  assert.deepEqual(on.errors, []);
});

test("pagination: the page that is open, a step that leads nowhere, a router's link, buttons and the rows per page", async () => {
  const on = page(), { h, $, $$ } = on, { NativeSelect } = on.components["native-select"], { Pagination, PaginationGap, PaginationLink, PaginationList, PaginationSize, PaginationStatus, PaginationText } = on.components.pagination, { Link } = framework(on), { useState } = on.window.React, clicks = [];
  const click = name => event => { event.preventDefault(); clicks.push(name); }, li = (key, child) => h("li", { key }, child);
  function Pages({ now, last = 9 }) {
    return h(Pagination, null, h(PaginationList, null,
      li("back", h(PaginationLink, { href: `#${now - 1}`, disabled: now === 1, onClick: click("back"), "aria-label": "Previous page" }, h(PaginationText, null, "Back"))),
      [1, 2].map(n => li(n, h(PaginationLink, { href: `#${n}`, current: n === now, "aria-label": `Page ${n}` }, n))), li("gap", h(PaginationGap)), li(last, h(PaginationLink, { href: `#${last}`, current: last === now, "aria-label": `Page ${last}` }, last)),
      li("next", h(PaginationLink, { href: `#${now + 1}`, disabled: now === last, iconOnly: true, onClick: click("next"), "aria-label": "Next page" }, "›"))));
  }
  const names = () => stops(on).map(link => link.getAttribute("aria-label"));
  for (const [now, off, reached] of [[1, "Previous page", ["Page 1", "Page 2", "Page 9", "Next page"]], [2, null, ["Previous page", "Page 1", "Page 2", "Page 9", "Next page"]], [9, "Next page", ["Previous page", "Page 1", "Page 2", "Page 9"]]]) {
    await on.clear();
    await on.show(h(Pages, { now }));
    assert.deepEqual([names(), $$("[aria-current=page]").map(link => link.textContent)], [reached, [String(now)]]);
    assert.deepEqual($$("[aria-disabled]").map(link => attributesOf(link, "aria-label", "role", "aria-disabled", "href")), off ? [[off, "link", "true", null]] : []);
    clicks.length = 0;
    for (const link of $$("li:first-child a, li:last-child a")) await on.click(link);
    assert.deepEqual(clicks, ["back", "next"].filter((_, i) => (i ? now !== 9 : now !== 1)), "a disabled step does nothing");
  }
  assert.deepEqual([...attributesOf($("nav"), "aria-label"), ...attributesOf($(".bui-pagination-gap"), "aria-hidden"), $(".bui-pagination-gap").textContent, $$("[data-icon='']").length], ["Pagination", "true", "…", 1]);
  await on.clear();
  await on.show(h(PaginationLink, { render: h(Link, { to: "#3" }), current: true, onClick: click("router") }, "3"));
  assert.deepEqual(attributesOf($("a.bui-pagination-link[data-router]"), "href", "aria-current", "role"), ["#3", "page", null]);
  await on.click($("a"));
  assert.equal(clicks.at(-1), "router");
  await on.clear();
  function Rows() {
    const [size, resize] = useState(20), [at, go] = useState(1), last = Math.ceil(50 / size), step = (name, to, disabled) => li(name, h(PaginationLink, { render: h("button", { type: "button" }), disabled, onClick: () => go(to), "aria-label": name }, name));
    return h(Pagination, { "aria-label": "Rows" }, h(PaginationSize, null, "Rows per page", h(NativeSelect, { value: size, onChange: event => { resize(Number(event.target.value)); go(1); } }, [10, 20].map(n => h("option", { key: n }, n)))), h(PaginationStatus, { role: "status" }, `Page ${at} of ${last}`), h(PaginationList, null, step("Back", at - 1, at === 1), step("On", at + 1, at === last)));
  }
  await on.show(h(Rows));
  const [back, next] = $$("button.bui-pagination-link"), status = () => $("[role=status]").textContent;
  await on.focus(next);
  for (const expected of ["Page 2 of 3", "Page 3 of 3", "Page 3 of 3"]) { await on.click(next); assert.equal(status(), expected); }
  assert.deepEqual([...attributesOf(next, "aria-disabled", "role"), next.disabled, on.window.document.activeElement === next, back.getAttribute("aria-disabled")], ["true", null, false, true, null], "the button keeps focus on the last page");
  assert.ok($("select").labels[0] === $("label.bui-pagination-size"));
  await on.choose($("select"), 0);
  assert.equal(status(), "Page 1 of 5");
  assert.deepEqual(on.errors, []);
});
