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
  // jsdom loads no pictures. Here each is there at once, except the empty one of a showcase.
  window.Image = class { complete = true; get naturalWidth() { return this.src.endsWith("base64,AA==") ? 0 : 1; } };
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
  // React does its work in tasks, which jsdom has only as timers of 0 ms, and a frame could come before the rest of that work. In a browser such a task is usually over well before the next frame.
  // With React 18 a Menubar then took the focus that a closed menu gives back while it still counted that menu as open, and opened it again: sometimes, the stored showcase as well.
  // So a frame waits for these timers: it goes to the next one while there are any. No step or picture is left out for it.
  // A real browser with React 18 can still open the menu again when the press comes within about 30 ms of Enter, in plain Base UI too. The tests here do not show it: see issue #144.
  const [setTimer, clearTimer, ask, cancelFrame] = ["setTimeout", "clearTimeout", "requestAnimationFrame", "cancelAnimationFrame"].map(name => window[name]), tasks = new Set(), frames = new Map();
  window.setTimeout = (run, delay = 0, ...args) => {
    const id = setTimer((...given) => { tasks.delete(id); run(...given); }, delay, ...args);
    if (!delay) tasks.add(id);
    return id;
  };
  window.clearTimeout = id => { tasks.delete(id); clearTimer(id); };
  window.requestAnimationFrame = run => {
    const next = () => ask(time => { if (tasks.size) frames.set(id, next()); else { frames.delete(id); run(time); } }), id = next();
    frames.set(id, id);
    return id;
  };
  window.cancelAnimationFrame = id => { cancelFrame(frames.get(id) ?? id); frames.delete(id); };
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

/**
 * What the source says about each exported component of a family, so that a row cannot leave it out: whether it `forwards` a ref, and what it `writes` itself on the element with that ref:
 * its data and ARIA attributes, `role`, `type` and "className", each with the part's own props that decide it.
 * `base` is the name in Base UI of what the file calls Base.
 * It fails for what it cannot follow there: a spread other than `props`, a value from a name that is not an own prop, and a ref that is on no element it finds.
 */
function sourceOf(id) {
  const file = ts.createSourceFile(`${id}.tsx`, sources[`${id}.tsx`], ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX), components = {};
  const within = (node, look) => { look(node); ts.forEachChild(node, child => within(child, look)); };
  const uses = (nodes, own) => { const found = new Set(); for (const node of nodes) within(node, one => { if (ts.isIdentifier(one) && own.includes(one.text) && !(ts.isPropertyAssignment(one.parent) && one.parent.name === one)) found.add(one.text); if (ts.isPropertyAccessExpression(one) && one.expression.getText() === "props") found.add(one.name.text); }); return [...found]; };
  for (const { declarationList, modifiers } of file.statements.filter(ts.isVariableStatement)) for (const { name, initializer } of declarationList.declarations) {
    let body, forwards = false;
    within(initializer, node => { if (ts.isCallExpression(node) && node.expression.getText() === "React.forwardRef") forwards = true; if (ts.isFunctionLike(node)) body ??= node; });
    if (!modifiers || !body) continue;
    const given = body.parameters[0]?.name, own = given && ts.isObjectBindingPattern(given) ? given.elements.filter(one => !one.dotDotDotToken).map(one => one.name.text).filter(one => !["className", "children", "render"].includes(one)) : [], writes = {};
    let found = false;
    const known = (right, node) => assert.ok(right, `${name.text}: \`${node.getText()}\` hides from this test what the part writes. Write it on the element, from the part's own props.`);
    const write = (attribute, ...nodes) => { if (!/^(data-|aria-|(role|type|className)$)/.test(attribute)) return; for (const node of nodes) within(node, one => { if (ts.isIdentifier(one) && !(ts.isPropertyAccessExpression(one.parent) && one.parent.name === one)) known([...own, "className", "children", "render", "props", "cx", "undefined"].includes(one.text), one); }); writes[attribute] = [...new Set([...writes[attribute] ?? [], ...uses(nodes, own)])]; };
    const isProps = node => { while (ts.isParenthesizedExpression(node) || ts.isAsExpression(node)) node = node.expression; return node.getText() === "props"; };
    const members = (object, ...when) => {
      known(ts.isObjectLiteralExpression(object), object);
      for (const one of object.properties) {
        if (ts.isPropertyAssignment(one)) { write(one.name.text, one.initializer, ...when); continue; }
        const given = ts.isSpreadAssignment(one) && ts.isParenthesizedExpression(one.expression) ? one.expression.expression : one; // `...(disabled && { role: "link" })`
        if (ts.isBinaryExpression(given) && given.operatorToken.kind === ts.SyntaxKind.AmpersandAmpersandToken) members(given.right, given.left, ...when);
        else known(ts.isSpreadAssignment(one) && isProps(one.expression), one);
      }
    };
    within(body, node => {
      // The ref can also be on what a part of Base UI renders: `render={<textarea ref={ref} />}`.
      if (ts.isJsxAttributes(node) && node.properties.some(one => ts.isJsxAttribute(one) && (one.name.getText() === "ref" || one.name.getText() === "render" && /\bref=/.test(one.getText())))) {
        found = true;
        for (const one of node.properties) if (ts.isJsxAttribute(one)) write(one.name.getText(), ...one.initializer ? [one.initializer] : []); else known(isProps(one.expression), one);
      }
      if (ts.isCallExpression(node) && node.expression.getText() === "useRender") { found = true; members(node.arguments[0].properties.find(one => one.name?.getText() === "props").initializer); }
    });
    if (forwards) known(found, name);
    components[name.text] = { forwards, writes };
  }
  return { components, base: /import \{ (\w+) as Base \}/.exec(sources[`${id}.tsx`])?.[1] };
}

/** The parts of a row as an app would write them: right with its values, wrong with another value, and with what native markup does not take. */
function asCode(id, parts) {
  const lines = Object.entries(parts).flatMap(([name, [, tag, { props = {}, looks = {}, native, render: takesRender = !native } = {}]]) => {
    const line = (more = "") => `() => <Parts.${name} {...${JSON.stringify(tag === "img" ? { alt: "", ...props } : props)}} ${more} />,`, wrong = (what, more) => `// @ts-expect-error ${name}: ${what}\n${line(more)}`;
    return [line(), ...Object.entries(looks).flatMap(([prop, look]) => [line(`${prop}={${JSON.stringify([look].flat()[0])}}`), wrong(`another ${prop}`, `${prop}="no such value"`)]), ...(native ? [wrong("a class function", 'className={() => "x"}')] : []), ...(takesRender ? [] : [wrong("render", "render={<i />}")])];
  });
  return `import * as Parts from "./components/bui/${id}";\nexport const uses = [\n${lines.join("\n")}\n];\n`;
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
    const { components } = sourceOf(id), has = forwards => Object.keys(components).filter(name => components[name].forwards === forwards).sort();
    assert.deepEqual([has(true), has(false)], [Object.keys(parts).sort(), [...bare].sort()], `${id}: a component with a ref is one of the parts, one without is bare`);
    assert.deepEqual([...stored[id].matchAll(/>\s*([A-Z][^<>{}]+?)\s*</g)].map(([, words]) => words).filter(words => new RegExp(`(?<!\\w)${words.replace(/[^\w\s]/g, "\\$&")}(?!\\w)`).test(text)), [], `${id}: text of a showcase`);
    for (const [, specifier] of text.matchAll(/\bfrom\s*"([^"]+)"/g)) assert.match(specifier, /^(react|@base-ui\/react\/[a-z-]+|\.\/[a-z-]+)$/, id);
    const own = included({ ...create(), include: [id] }).map(family => `${family.id}.tsx`);
    assert.deepEqual(closure(sources, [path]).filter(file => file !== "cx.ts" && !own.includes(file)), [], `${id}: imports a family whose CSS it does not bring along`);
  }
});

test("files: the exports, imports and `use client` of each family are those of the approved matrix", () => {
  const text = readFileSync(join(root, "docs/mvp/component-api-matrix.md"), "utf8").replaceAll("\r\n", "\n"), names = cell => [...cell.matchAll(/`([\w-]+)`/g)].map(([, name]) => name).sort();
  const rows = [...text.matchAll(/^\| \[([a-z-]+)\]\(#\1\) \| \w+ \| (\d+) \| ([^|]+) \|.*\| (yes|no) \|$/gm)].map(([, id, count, imports, client]) => ({ id, count: Number(count), imports: names(imports), client: client === "yes" }));
  // After a name, ° is Base UI's own part and ² a sibling's. What stands in brackets are props.
  const marked = Object.fromEntries(rows.map(({ id }) => [id, [...text.split(`\n### ${id}\n`)[1].match(/^- \*\*Exports:\*\* (.+)$/m)[1].replace(/\([^()]*\)/g, "").matchAll(/`(\w+)`([°²]?)/g)]]));
  assert.deepEqual([rows.length, Object.values(marked).flat().length, Object.values(marked).flat().filter(([, , mark]) => mark === "°").length, rows.filter(({ client }) => !client).length], [52, 303, 50, 13]);
  for (const { id, count, imports, client } of rows) {
    const { parts, bare = [], same = {}, client: needs = true } = families[id];
    assert.deepEqual(marked[id].map(([, name]) => name).sort(), [...Object.keys(parts), ...bare, ...Object.keys(same)].sort(), id);
    assert.deepEqual(marked[id].filter(([, , mark]) => mark).map(([, name]) => name).sort(), Object.keys(same).sort(), `${id}: which are another module's, unchanged`);
    assert.deepEqual([marked[id].length, importsOf(sources, `${id}.tsx`).map(({ path }) => path.replace(/\.tsx?$/, "")).filter(name => name !== "cx").sort(), needs], [count, imports, client], id);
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
  assert.deepEqual(packages(sources, ["examples/table.tsx"]), ["@tanstack/react-table", "react"]);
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

/** What every compilation here needs, with the types of the React under test. */
function options() {
  const paths = Object.fromEntries([["react", "@types/react"], ["react-dom", "@types/react-dom"]].flatMap(([name, types]) => [[name, [folder(types)]], [`${name}/*`, [`${folder(types)}/*`]]]));
  paths["@base-ui/react/*"] = [`${realpathSync(join(root, "node_modules/@base-ui/react"))}/*`];
  return { noEmit: true, skipLibCheck: true, types: [], paths, jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.ESNext, moduleResolution: ts.ModuleResolutionKind.Bundler, target: ts.ScriptTarget.ES2022 };
}
const problems = program => ts.getPreEmitDiagnostics(program).map(d => `${d.file?.fileName.replace(/^.*\/(?=.*\/)/, "")}:${d.file?.getLineAndCharacterOfPosition(d.start).line + 1} ${ts.flattenDiagnosticMessageText(d.messageText, "\n")}`);

// Next.js writes `"strict": false` into a project that starts without a tsconfig.json. The third is a project that turned one check off.
for (const mode of [{ strict: true }, { strict: false }, { strict: true, strictNullChecks: false }]) test(`types: every file of the components folder compiles with ${JSON.stringify(mode)}`, () => {
  assert.deepEqual(problems(ts.createProgram(Object.keys(sources).map(path => join(here, "components", path)), { ...options(), ...mode })), []);
});

test("types: every use in component-types.tsx, and each family alone with only the files it brings along", () => {
  const dir = realpathSync(mkdtempSync(join(tmpdir(), "bambiui-components-")));
  try {
    const alone = Object.entries(families).flatMap(([id, { alone, parts }]) => {
      for (const path of closure(sources, [`${id}.tsx`])) { mkdirSync(dirname(join(dir, id, "components/bui", path)), { recursive: true }); writeFileSync(join(dir, id, "components/bui", path), sources[path]); }
      return Object.entries({ "use.tsx": alone, "row.tsx": asCode(id, parts) }).map(([name, text]) => { writeFileSync(join(dir, id, name), text); return join(dir, id, name); });
    });
    const program = ts.createProgram([join(here, "component-types.tsx"), ...converted.map(id => join(here, `components/examples/${id}.tsx`)), ...alone], {
      ...options(), strict: true, exactOptionalPropertyTypes: true, noUncheckedIndexedAccess: true,
    });
    assert.deepEqual(problems(program), []);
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
  // Package c2. The box that scrolls has the name of its caption and is a tab stop while the table loads too, as in every other one.
  table: [...["role", "aria-labelledby", "tabindex"].map(name => ['.bui-table-box[aria-busy="true"][role="region"][tabindex="0"][aria-labelledby]', name]), ['.bui-table-box[aria-busy="true"] > .bui-table > caption[id]', "id"],
    // `Checkbox` draws its mark without a size of its own. The CSS makes every svg in it as large as the box.
    ...["width", "height"].map(name => ['.bui-table .bui-checkbox-indicator > svg', name, "16"])],
  // The mark is that of `Checkbox`, which leaves its size to the CSS. The stored one had both.
  "checkbox-group": [[".bui-checkbox-indicator > svg", "width", "16"], [".bui-checkbox-indicator > svg", "height", "16"]],
  // As with "native-select": the plain `textarea` of the stored ones is Base UI's control now.
  textarea: [['textarea.bui-textarea[id^="base-ui-"]:not([aria-labelledby])', "id"], ['textarea.bui-textarea:disabled[data-disabled=""]', "data-disabled"]],
  // The app's own button that adds a toast is a `Button`, with the tab index of the triggers above.
  toast: [['section > button.bui-button[tabindex="0"]', "tabindex"]],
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

for (const [id, { parts, bare = [], same = {} }] of Object.entries(families)) test(`${id}: ref, className, style, attributes, handlers and render on every wrapped part`, async t => {
  const on = page(), { h, $ } = on, { components, base } = sourceOf(id), Own = on.Base[base];
  for (const [name, [own, tag, { inside, props, native, looks = {}, at = `.${own.replaceAll(" ", ".")}`, render: takesRender = !native } = {}]] of Object.entries(parts)) await t.test(name, async () => {
    const Part = on.components[id][name], around = (inside ?? []).map(step => [step].flat()), all = Object.assign({}, ...Object.values(on.components));
    const found = () => $(at), mine = `${own} mine`.trim(), show = more => on.show(around.reduceRight((child, [outer, given]) => h(all[outer] ?? outer, given, child), h(Part, { ...props, ...more })));
    const box = on.window.React.createRef(), seen = [], named = element => element.getAttribute("class") ?? ""; // an svg has another className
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
    for (const [attribute, by] of Object.entries(components[name].writes)) {
      assert.deepEqual(by.filter(prop => !(prop in looks)), [], `${attribute} depends on a prop that its row does not have in \`looks\``);
      if (by.length || attribute === "className") continue;
      await show({ [attribute]: "own" });
      assert.equal(found().getAttribute(attribute), "own", `${attribute}: one written by hand wins`);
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
      const states = {};
      await show({ className: state => { states.className = state; return "mine"; }, style: state => { states.style = state; return {}; } });
      assert.equal(found().className, mine);
      assert.equal(typeof states.style, "object");
      assert.deepEqual(states.className, states.style, "a function gets the state of the part, as Base UI gives it to `style`");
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
    // Beside the same popup made of Base UI's own parts, which knows whether there is a positioner, and what `keepMounted` does.
    if (name.endsWith("Popup")) for (const given of [null, around[0][1]]) for (const keepMounted of [false, true]) {
      const portal = { keepMounted, className: "portal" }, positioner = Own.Positioner && { id: "own" }, popup = h(Own.Popup, { className: "raw" }), what = `${given ? "open" : "closed"}, keepMounted ${keepMounted}`;
      await on.clear();
      await on.show(h(all[around[0][0]], given, h(Own.Portal, portal, positioner ? h(Own.Positioner, positioner, popup) : popup)));
      const raw = $(".raw"), placed = element => [!!element, !!element?.closest(".portal"), element?.closest("#own") === element?.parentElement], there = placed(raw);
      on.errors.length = 0; // what Base UI says of a prop that this portal does not take
      await on.clear();
      await on.show(h(all[around[0][0]], given, h(Part, { portal, ...(positioner && { positioner }) })));
      assert.deepEqual(placed(found()), there, `${what}: \`portal\` and \`positioner\` get all their props`);
      if (given) assert.deepEqual(there.slice(0, 2), [true, true], what);
    }
    await on.clear();
    assert.equal(box.current, null);
    assert.deepEqual(on.errors, []);
  });
  for (const name of bare) {
    await on.show(h(on.components[id][name], { className: "mine", title: "Mine", "data-own": "yes" }, h("i")));
    assert.deepEqual([!!$("i"), !!$(".mine, [title], [data-own]")], [true, false], `${name}: only a component without an element of its own is bare`);
    await on.clear();
  }
  for (const [name, original] of Object.entries(same)) assert.ok(on.components[id][name] === original(on), `${name} is unchanged`);
  assert.deepEqual(on.errors, []);
});
test("compound: each part works the same inside Base UI's own parts as inside ours", async t => {
  const on = page(), { h, $ } = on, all = Object.assign({}, ...Object.values(on.components)), tried = [];
  for (const [id, { parts }] of Object.entries(families)) {
    const prefix = Object.keys(on.components[id]).sort((a, b) => a.length - b.length)[0], Own = on.Base[prefix];
    /** Base UI's part in place of ours, with what is around a popup, or null where it has none by that name. */
    const raw = name => {
      const part = name === prefix ? Own?.Root ?? Own : Own?.[name.slice(prefix.length)];
      if (!parts[name] || parts[name][2]?.native || !name.startsWith(prefix) || !part) return null;
      return (props, child) => {
        const element = h(part, { className: parts[name][0], ...props }, child), box = id === "drawer" ? Own.Viewport : Own.Positioner;
        return name.endsWith("Popup") ? h(Own.Portal, null, box ? h(box, null, element) : element) : element;
      };
    };
    for (const [name, [own, , { inside = [], props, at = `.${own.replaceAll(" ", ".")}` } = {}]] of Object.entries(parts)) {
      const around = inside.map(step => [step].flat());
      if (!around.some(([outer]) => raw(outer))) continue;
      tried.push(id);
      await t.test(name, async () => {
        const drawn = [];
        for (const mine of [true, false]) {
          await on.clear();
          await on.show(around.reduceRight((child, [outer, given]) => (!mine && raw(outer) ? raw(outer)(given, child) : h(all[outer] ?? outer, given, child)), h(on.components[id][name], props)));
          assert.ok($(at), mine ? "inside ours" : "inside Base UI's");
          drawn.push([...$(at).attributes].map(({ name, value }) => `${name}="${value.replace(/_r_\w+_|:r\w+:/g, "#")}"`).sort());
        }
        assert.deepEqual(drawn[1], drawn[0]);
      });
    }
  }
  assert.deepEqual(on.errors, []);
  // Around the parts of these there is only native markup, Base UI's own root, which they export as it is, or a part of another family.
  assert.deepEqual(Object.entries(families).filter(([id, { parts }]) => !tried.includes(id) && Object.values(parts).some(([, , row]) => row?.inside)).map(([id]) => id).sort(), ["context-menu", "number-field", "table", "textarea", "tooltip"]);
});

/* ---------- Base UI's events, through our parts ---------- */

/** One change of each family that has them: its handler, the element with props for the root and for the part in use, the events that part gets, what a person does, what they see then, and what cancel() leaves where that is not what was there before. */
const changes = {
  toggle: ["onPressedChange", (h, m, root, part) => h(m.Toggle, { id: "act", ...root, ...part }, "Pin"), "onClick"],
  input: ["onValueChange", (h, m, root, part) => h(m.Input, { id: "act", defaultValue: "", ...root, ...part }), "onChange", on => on.type(on.$("#act"), "x"), null],
  textarea: ["onValueChange", (h, m, root, part) => h(m.Textarea, { id: "act", defaultValue: "", ...root, ...part }), "onChange", on => on.type(on.$("#act"), "x"), null],
  checkbox: ["onCheckedChange", (h, m, root, part) => h(m.Checkbox, { "aria-label": "All", className: "act", ...root, ...part }), "onClick"],
  switch: ["onCheckedChange", (h, m, root, part) => h(m.Switch, { "aria-label": "All", className: "act", ...root, ...part }), "onClick"],
  "toggle-group": ["onValueChange", (h, m, root, part) => h(m.ToggleGroup, root, h(m.ToggleGroupItem, { id: "act", value: "a", ...part }, "A")), "onClick"],
  toolbar: ["onPressedChange", (h, m, root, part) => h(m.Toolbar, null, h(m.ToolbarToggle, { id: "act", ...root, ...part }, "A")), "onClick"],
  "checkbox-group": ["onValueChange", (h, m, root, part, on) => h(m.CheckboxGroup, root, h(on.components.checkbox.Checkbox, { "aria-label": "A", className: "act", value: "a", ...part })), "onClick"],
  "radio-group": ["onValueChange", (h, m, root, part) => h(m.RadioGroup, root, h(m.Radio, { "aria-label": "A", className: "act", value: "a", ...part })), "onClick"],
  "number-field": ["onValueChange", (h, m, root, part) => h(m.NumberField, { defaultValue: 1, ...root }, h(m.NumberFieldInput, { id: "act", "aria-label": "Seats", ...part })), "onKeyDown", on => on.key("ArrowUp", on.$("#act"))],
  "otp-field": ["onValueChange", (h, m, root, part) => h(m.OTPField, { length: 1, defaultValue: "1", ...root }, h(m.OTPFieldInput, { id: "act", ...part })), "onKeyDown", on => on.key("Backspace", on.$("#act"))],
  slider: ["onValueChange", (h, m, root, part) => h(m.Slider, { defaultValue: 5, ...root }, h(m.SliderControl, null, h(m.SliderThumb, { "aria-label": "Volume", ...part }))), "onKeyDown", on => on.key("ArrowRight", on.$("input")), on => on.$("input").value],
  select: ["onValueChange", (h, m, root, part) => h(m.Select, { defaultOpen: true, items: { a: "A" }, ...root }, h(m.SelectTrigger, { "aria-label": "Plan" }, h(m.SelectValue)), h(m.SelectPopup, null, h(m.SelectItem, { className: "act", value: "a", ...part }, "A"))), "onClick", undefined, on => on.$(".bui-select-trigger").textContent],
  combobox: ["onValueChange", (h, m, root, part) => h(m.Combobox, { defaultOpen: true, items: ["a"], ...root }, h(m.ComboboxInput, { "aria-label": "Tag" }), h(m.ComboboxPopup, null, h(m.ComboboxList, null, h(m.ComboboxItem, { className: "act", value: "a", ...part }, "A")))), "onClick", undefined, on => on.$("[role=combobox]").value],
  // Base UI 1.8.0 takes the text before it asks, so cancel() does not hold it. An app that wants that holds the value.
  autocomplete: ["onValueChange", (h, m, root, part) => h(m.Autocomplete, { defaultOpen: true, items: ["a"], ...root }, h(m.AutocompleteInput, { "aria-label": "Tag" }), h(m.AutocompletePopup, null, h(m.AutocompleteList, null, h(m.AutocompleteItem, { className: "act", value: "a", ...part }, "A")))), "onClick", undefined, on => on.$("[role=combobox]").value, "a"],
  menu: ["onCheckedChange", (h, m, root, part) => h(m.Menu, { defaultOpen: true }, h(m.MenuPopup, { "aria-label": "View" }, h(m.MenuCheckboxItem, { className: "act", ...root, ...part }, "Grid"))), "onClick"],
  "context-menu": ["onOpenChange", (h, m, root, part) => h(m.ContextMenu, root, h(m.ContextMenuArea, { id: "act", ...part }, "Photo"), h(m.ContextMenuPopup, { "aria-label": "Photo" })), "onContextMenu", on => on.click(on.$("#act"), "contextmenu")],
  menubar: ["onOpenChange", (h, m, root, part) => h(m.Menubar, null, h(m.MenubarMenu, root, h(m.MenubarTrigger, { id: "act", ...part }, "File"), h(m.MenubarPopup))), "onMouseDown onClick"],
  dialog: ["onOpenChange", (h, m, root, part) => h(m.Dialog, root, h(m.DialogTrigger, { id: "act", ...part }, "Open"), h(m.DialogPopup, { "aria-label": "A" })), "onClick"],
  "alert-dialog": ["onOpenChange", (h, m, root, part) => h(m.AlertDialog, root, h(m.AlertDialogTrigger, { id: "act", ...part }, "Open"), h(m.AlertDialogPopup, { "aria-label": "A" })), "onClick"],
  drawer: ["onOpenChange", (h, m, root, part) => h(m.Drawer, root, h(m.DrawerTrigger, { id: "act", ...part }, "Open"), h(m.DrawerPopup, { "aria-label": "A" })), "onClick"],
  popover: ["onOpenChange", (h, m, root, part) => h(m.Popover, root, h(m.PopoverTrigger, { id: "act", ...part }, "Open"), h(m.PopoverPopup, { "aria-label": "A" })), "onClick"],
  tooltip: ["onOpenChange", (h, m, root, part) => h(m.Tooltip, root, h(m.TooltipTrigger, { id: "act", ...part }, "Save"), h(m.TooltipPopup, null, "Ctrl S")), "onFocus", on => on.focus(on.$("#act"))],
  "preview-card": ["onOpenChange", (h, m, root, part) => h(m.PreviewCard, root, h(m.PreviewCardTrigger, { id: "act", href: "#a", delay: 0, ...part }, "Docs"), h(m.PreviewCardPopup)), "onFocus", on => on.focus(on.$("#act"))],
  "navigation-menu": ["onValueChange", (h, m, root, part) => h(m.NavigationMenu, root, h(m.NavigationMenuList, null, h(m.NavigationMenuItem, { value: "a" }, h(m.NavigationMenuTrigger, { id: "act", ...part }, "Product"), h(m.NavigationMenuContent, null, "Tokens"))), h(m.NavigationMenuPopup)), "onClick"],
  tabs: ["onValueChange", (h, m, root, part) => h(m.Tabs, { defaultValue: "b", ...root }, h(m.TabsList, null, h(m.TabsTab, { id: "act", value: "a", ...part }, "A"), h(m.TabsTab, { value: "b" }, "B"))), "onClick"],
  accordion: ["onValueChange", (h, m, root, part) => h(m.Accordion, root, h(m.AccordionItem, { value: "a" }, h(m.AccordionTrigger, { id: "act", ...part }, "Billing"), h(m.AccordionPanel, null, "Monthly"))), "onClick"],
  collapsible: ["onOpenChange", (h, m, root, part) => h(m.Collapsible, root, h(m.CollapsibleTrigger, { id: "act", ...part }, "More"), h(m.CollapsiblePanel, null, "All")), "onClick"],
};
test("events: of each family with a change, the handler gets its details, and cancel() and preventBaseUIHandler() stop it", async t => {
  const said = [...readFileSync(join(root, "docs/mvp/component-api-matrix.md"), "utf8").matchAll(/^\| \[([a-z-]+)\]\(#\1\) .*(?:→ `on(?!Change`)|As Menu)/gm)].map(([, id]) => id);
  assert.deepEqual(Object.keys(changes).sort(), said.sort(), "those that the matrix gives a change of Base UI");
  const on = page(), { h, $, $$ } = on, use = "#act, .act";
  /** Of what is used, its state and whether it opened something, and the value of each control. */
  const look = () => [...["aria-checked", "aria-pressed", "aria-selected", "aria-expanded"].map(name => $(use).getAttribute(name)), $$("[class$=-popup]:not([hidden])").length, ...$$("input").map(({ value }) => value)];
  for (const [id, [change, element, events, act = () => on.click($(use)), shown = look, left]] of Object.entries(changes)) await t.test(id, async () => {
    const after = async (root, part) => {
      await on.clear();
      await on.show(element(h, on.components[id], root, part, on));
      const before = shown?.(on);
      await act(on);
      return [before, shown?.(on)];
    };
    const heard = [], during = [];
    const [before, changed] = await after({ [change]: (value, details) => heard.push([typeof details.reason, details.event instanceof on.window.Event, details.isCanceled]) });
    if (shown) assert.notDeepEqual(changed, before, "it changes");
    assert.deepEqual(heard, [["string", true, false]], "once, with its details");
    // What was typed stays in a control that the app does not hold. There cancel() is for the Field around it, as the test of Input shows.
    assert.deepEqual((await after({ [change]: (value, details) => { details.cancel(); during.push(details.isCanceled); } }))[1], left ?? before, "cancel() keeps it as it was");
    assert.deepEqual(during, [true]);
    heard.length = 0;
    assert.deepEqual((await after({ [change]: () => heard.push("changed") }, Object.fromEntries(events.split(" ").map(name => [name, event => event.preventBaseUIHandler()]))))[1], before, "preventBaseUIHandler() too");
    assert.deepEqual(heard, [], "and the change is not told");
  });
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

/* ---------- package c2: select, combobox, tabs, table ---------- */

/** What each of these forms shows and sends: at first, after a choice, and after a reset. */
async function resets(on, cases, shown, choose) {
  const results = [];
  for (const element of cases) {
    const steps = [];
    await on.clear();
    await on.show(on.h("form", null, element));
    for (const step of [null, choose, () => on.$("form").reset()]) { await step?.(); await on.settled(); steps.push([shown(), new on.window.FormData(on.$("form")).getAll("a")]); }
    results.push(steps);
  }
  return results;
}

test("select: keys, typing, marks, names, objects, several, a form, distance and container", async t => {
  const on = page(), { h, $, $$, Base } = on, m = on.components.select, document = on.window.document, at = () => document.activeElement.textContent;
  placed(on);
  // Once its trigger had focus, Base UI keeps a closed list in the page, hidden, so that typing on the trigger works.
  const items = { free: "Free", team: "Team", pro: "Pro" }, trigger = () => $("[role=combobox]"), list = () => $(".bui-positioner:not([hidden]) [role=listbox]"), options = () => $$("[role=option]");
  const marked = () => options().filter(option => option.querySelector(".bui-select-item-indicator")).map(option => option.textContent), open = async () => { await on.focus(trigger()); await on.click(trigger()); };
  const Items = Object.entries(items).map(([value, name]) => h(m.SelectItem, { key: value, value }, name));
  const Plans = ({ root, popup, trigger, children = Items }) => h(m.Select, { items, ...root }, h(m.SelectTrigger, { "aria-label": "Plan", ...trigger }, h(m.SelectValue, { placeholder: "Choose" })), h(m.SelectPopup, { "aria-label": "Plans", ...popup }, children));
  const start = async props => { await on.clear(); await on.show(h("form", null, h(Plans, props))); }, sent = () => [...new on.window.FormData($("form"))];
  await t.test("arrows, End, Home and typing move, Enter chooses, focus returns; Escape changes nothing", async () => {
    const changes = [], seen = [];
    await start({ root: { defaultValue: "free", onValueChange: (value, details) => changes.push([value, details.reason, typeof details.cancel]) } });
    await open();
    assert.deepEqual([at(), list().getAttribute("aria-label"), $(".bui-select-popup").hasAttribute("aria-label"), marked()], ["Free", "Plans", false, ["Free"]]);
    for (const key of ["ArrowDown", "End", "Home", "p"]) { await on.key(key); seen.push(at()); }
    assert.deepEqual([seen, document.activeElement.hasAttribute("data-highlighted")], [["Team", "Pro", "Free", "Pro"], true]);
    await on.key("Escape");
    assert.ok(!list() && document.activeElement === trigger() && at() === "Free" && !changes.length);
    await open();
    await on.key("ArrowDown");
    await on.key("Enter");
    assert.ok(!list() && document.activeElement === trigger() && at() === "Team");
    assert.deepEqual(changes, [["team", "item-press", "function"]]);
  });
  await t.test("arrow and mark are hidden decoration; `icon` and `indicator` replace them, or nothing does", async () => {
    await start({ root: { defaultValue: "free", defaultOpen: true } });
    assert.ok($(".bui-select-icon > svg") && $(".bui-select-item-indicator > svg") && $$("svg").every(svg => svg.getAttribute("aria-hidden") === "true"));
    for (const [node, html] of [[h("b", null, "x"), "<b>x</b>"], [null, ""]]) {
      await start({ root: { defaultValue: "free", defaultOpen: true }, trigger: { icon: node }, children: h(m.SelectItem, { value: "free", indicator: node }, "Free") });
      assert.deepEqual([$(".bui-select-icon").innerHTML, $(".bui-select-item-indicator").innerHTML], [html, html]);
    }
  });
  await t.test("several values: the list stays open, and each has a mark and its own entry in the form", async () => {
    const changes = [];
    await start({ root: { multiple: true, name: "plans", defaultValue: ["free"], defaultOpen: true, onValueChange: value => changes.push(value.join()) } });
    await on.click(options()[2]);
    assert.deepEqual([list().getAttribute("aria-multiselectable"), marked(), trigger().textContent, changes, sent()], ["true", ["Free", "Pro"], "Free, Pro", ["free,pro"], [["plans", "free"], ["plans", "pro"]]]);
  });
  await t.test("objects as values, found by `isItemEqualToValue`, with content of the app's own", async () => {
    const people = [{ id: 1, name: "Ada" }, { id: 2, name: "Lin" }], changes = [];
    await start({
      root: { items: undefined, name: "owner", defaultValue: { id: 2, name: "Lin" }, itemToStringLabel: one => one.name, itemToStringValue: one => String(one.id), isItemEqualToValue: (a, b) => a.id === b.id, onValueChange: value => changes.push(value) },
      children: people.map(one => h(m.SelectItem, { key: one.id, value: one }, h("i", null, one.name), " Smith")),
    });
    assert.deepEqual([trigger().textContent, sent()], ["Lin", [["owner", "2"]]]);
    await open();
    assert.deepEqual([marked(), $("[role=option] i").textContent], [["Lin Smith"], "Ada"]);
    await on.click(options()[0]);
    assert.ok(changes.length === 1 && changes[0] === people[0]);
    assert.deepEqual([trigger().textContent, sent()], ["Ada", [["owner", "1"]]]);
  });
  await t.test("controlled, refused by reason, read-only, cancelled, stopped and disabled", async () => {
    const reasons = [];
    function Controlled() {
      const [value, set] = on.window.React.useState("free"), [shown, setShown] = on.window.React.useState(false);
      return h(Plans, { root: { value, onValueChange: next => { if (next !== "pro") set(next); }, open: shown, onOpenChange: (next, details) => { if (!next) reasons.push(details.reason); if (details.reason === "escape-key") details.cancel(); else setShown(next); } } });
    }
    await on.clear();
    await on.show(h(Controlled));
    await open();
    await on.key("Escape");
    assert.ok(list(), "the app refused to close");
    await on.click(options()[2]);
    assert.equal(trigger().textContent, "Free", "and to change");
    await open();
    await on.click(options()[1]);
    assert.deepEqual([trigger().textContent, reasons], ["Team", ["escape-key", "item-press", "item-press"]]);
    for (const [root, props] of [[{ readOnly: true }], [{ onValueChange: (_, details) => details.cancel() }], [{}, { onClick: event => event.preventBaseUIHandler() }]]) {
      await start({ root: { defaultValue: "free", defaultOpen: true, ...root }, children: h(m.SelectItem, { value: "team", ...props }, "Team") });
      await on.click(options()[0]);
      assert.equal(trigger().textContent, "Free", JSON.stringify([root, props]));
    }
    await start({ root: { defaultValue: "free", disabled: true } });
    await on.click(trigger());
    assert.ok(!list() && trigger().disabled);
  });
  await t.test("a disabled item, a group with the name of its label, a separator", async () => {
    await start({ root: { defaultValue: "free", defaultOpen: true }, children: [h(m.SelectGroup, { key: 1 }, h(m.SelectGroupLabel, null, "Paid"), h(m.SelectItem, { value: "team", disabled: true }, "Team")), h(m.SelectSeparator, { key: 2 }), h(m.SelectItem, { key: 3, value: "free" }, "Free")] });
    assert.deepEqual([document.getElementById($("[role=group]").getAttribute("aria-labelledby"))?.textContent, $("[role=group] + .bui-select-separator + [role=option]").textContent, options()[0].getAttribute("aria-disabled")], ["Paid", "Free", "true"]);
    await on.click(options()[0]);
    assert.equal(trigger().textContent, "Free");
  });
  await t.test("in a Field: its label, description, error and state; Base UI's own Label works too", async () => {
    const { Field, FieldDescription, FieldError, FieldLabel } = on.components.field, texts = name => (trigger().getAttribute(name) ?? "").split(" ").map(id => document.getElementById(id)?.textContent).sort(), unnamed = { "aria-label": undefined };
    await on.clear();
    await on.show(h(Field, { invalid: true }, h(FieldLabel, null, "Plan"), h(Plans, { trigger: unnamed }), h(FieldDescription, null, "Billed monthly."), h(FieldError, { match: true }, "Choose one.")));
    assert.deepEqual([texts("aria-labelledby"), texts("aria-describedby"), trigger().getAttribute("aria-invalid"), trigger().hasAttribute("data-invalid"), trigger().textContent], [["Plan"], ["Billed monthly.", "Choose one."], "true", true, "Choose"]);
    await on.clear();
    await on.show(h(m.Select, { items }, h(Base.Select.Label, null, "Which plan"), h(m.SelectTrigger, null, h(m.SelectValue))));
    assert.deepEqual(texts("aria-labelledby"), ["Which plan"]);
  });
  await t.test("distance 6 below, or what the app says, or on top of the trigger; a container with its own mode", async () => {
    for (const [popup, expected] of [[null, [6, "bottom", "center"]], [{ sideOffset: 3, side: "top", align: "end" }, [3, "top", "end"]], [{ positioner: { sideOffset: 7, className: "mine" } }, [7, "bottom", "center"]]]) {
      await start({ root: { defaultOpen: true }, popup });
      const positioner = $(".bui-positioner");
      assert.deepEqual([distance(positioner), positioner.dataset.side, positioner.dataset.align, positioner.className], [...expected, popup?.positioner ? "bui-positioner mine" : "bui-positioner"], JSON.stringify(popup));
    }
    const places = [];
    for (const alignOffset of [undefined, 9]) { await start({ root: { defaultOpen: true }, popup: { align: "start", alignOffset } }); places.push(/translate\((\d+)px/.exec($(".bui-positioner").getAttribute("style"))[1]); }
    assert.deepEqual(places, ["500", "509"]);
    // jsdom has no layout, so Base UI gives it up after the first render. That one says what was asked for.
    for (const [popup, first] of [[{}, "bottom"], [{ alignItemWithTrigger: true }, "none"]]) {
      const sides = [];
      await start({ root: { defaultValue: "team", defaultOpen: true }, popup: { ...popup, positioner: { className: state => { sides.push(state.side); return undefined; } } } });
      assert.equal(sides[0], first);
    }
    await on.clear();
    const dark = document.body.appendChild(document.createElement("div"));
    dark.dataset.buiMode = "dark";
    await on.show(h(Plans, { root: { defaultOpen: true }, popup: { portal: { container: dark } } }));
    assert.ok(dark.contains(list()));
  });
  await t.test("a reset of the form does what it does with Base UI's own: nothing", async () => {
    const B = Base.Select, names = Object.entries(items), inside = Part => names.map(([value, name]) => h(Part, { key: value, value }, name));
    const cases = [{ defaultValue: "free" }, { multiple: true, defaultValue: ["free"] }].flatMap(root => [
      h(B.Root, { items, name: "a", ...root }, h(B.Trigger, null, h(B.Value)), h(B.Portal, null, h(B.Positioner, { className: "bui-positioner" }, h(B.Popup, null, h(B.List, null, inside(B.Item)))))),
      h(m.Select, { items, name: "a", ...root }, h(m.SelectTrigger, null, h(m.SelectValue)), h(m.SelectPopup, null, inside(m.SelectItem))),
    ]);
    const [one, ours, several, ourSeveral] = await resets(on, cases, () => trigger().textContent, async () => { await open(); await on.click(options()[1]); if (list()) await on.key("Escape"); });
    assert.deepEqual([ours, ourSeveral], [one, several]);
    assert.deepEqual([ours, ourSeveral], [[["Free", ["free"]], ["Team", ["team"]], ["Team", ["team"]]], [["Free", ["free"]], ["Free, Team", ["free", "team"]], ["Free, Team", ["free", "team"]]]]);
  });
  assert.deepEqual(on.errors, []);
});

test("combobox: filter, keys, clear, chips, objects, groups, a search in the popup, a form and distance", async t => {
  const on = page(), { h, $, $$, Base } = on, m = on.components.combobox, document = on.window.document;
  placed(on);
  const fruits = ["Apple", "Cherry", "Fig"], input = () => $("[role=combobox]"), list = () => $("[role=listbox]"), options = () => $$("[role=option]"), names = () => options().map(option => option.textContent), marked = () => options().filter(option => option.querySelector(".bui-combobox-item-indicator > svg[aria-hidden=true]")).map(option => option.textContent);
  const Item = fruit => h(m.ComboboxItem, { key: fruit, value: fruit }, fruit), Control = () => h(m.ComboboxInputGroup, null, h(m.ComboboxInput, { "aria-label": "Fruit" }), h(m.ComboboxClear), h(m.ComboboxTrigger));
  const Popup = ({ children = Item, before, ...props }) => h(m.ComboboxPopup, props, before, h(m.ComboboxEmpty, null, "No fruit."), h(m.ComboboxList, { "aria-label": "Fruits" }, children));
  const Chips = () => h(m.ComboboxInputGroup, null, h(m.ComboboxChips, { "aria-label": "Chosen" }, h(m.ComboboxValue, null, chosen => chosen.map(fruit => h(m.ComboboxChip, { key: fruit, "aria-label": fruit }, fruit, h(m.ComboboxChipRemove, { "aria-label": `Remove ${fruit}` })))), h(m.ComboboxInput, { "aria-label": "Fruit" })));
  const start = async (root, popup, control = h(Control)) => { await on.clear(); await on.show(h("form", null, h(m.Combobox, { items: fruits, name: "a", ...root }, control, h(Popup, popup)))); }, sent = () => new on.window.FormData($("form")).getAll("a");
  await t.test("typing filters, keys choose, and an empty list says so from a place that stays in the page", async () => {
    const changes = [], typed = [];
    await start({ onValueChange: (value, details) => changes.push([value, details.reason, typeof details.cancel]), onInputValueChange: value => typed.push(value) });
    await on.focus(input());
    await on.type(input(), "r");
    const status = $(".bui-combobox-popup [role=status]");
    assert.deepEqual([names(), list().getAttribute("aria-label"), !!$(".bui-combobox-empty")], [["Cherry"], "Fruits", false]);
    await on.type(input(), "rz");
    assert.deepEqual([names(), $("[role=status] > .bui-combobox-empty").textContent, $(".bui-combobox-popup [role=status]") === status], [[], "No fruit.", true]);
    await on.type(input(), "");
    await on.key("ArrowDown");
    await on.key("ArrowDown");
    assert.equal(document.getElementById(input().getAttribute("aria-activedescendant"))?.textContent, "Cherry");
    await on.key("Enter");
    assert.deepEqual([input().value, sent(), !!list(), document.activeElement === input(), changes], ["Cherry", ["Cherry"], false, true, [[null, "input-clear", "function"], ["Cherry", "item-press", "function"]]]);
    assert.deepEqual(typed.slice(0, 2), ["r", "rz"]);
  });
  await t.test("clear and open have names, which the app can replace; children replace × and the arrow", async () => {
    const buttons = () => $$(".bui-combobox-button").map(button => [button.getAttribute("aria-label"), button.textContent, button.querySelectorAll("svg[aria-hidden=true]").length]);
    await start({ defaultValue: "Fig" });
    assert.deepEqual([buttons(), sent()], [[["Clear", "×", 0], ["Show options", "", 1]], ["Fig"]]);
    await on.click($("[aria-label='Show options']"));
    assert.deepEqual([names(), marked()], [fruits, ["Fig"]]);
    await on.key("Escape", input());
    await on.click($("[aria-label=Clear]"));
    assert.deepEqual([input().value, sent(), !!$("[aria-label=Clear]")], ["", [""], false]);
    await start({ defaultValue: "Fig" }, null, h(m.ComboboxInputGroup, null, h(m.ComboboxInput), h(m.ComboboxClear, { "aria-label": "Forget it" }, "x"), h(m.ComboboxTrigger, { "aria-label": "All" }, "v")));
    assert.deepEqual(buttons(), [["Forget it", "x", 0], ["All", "v", 0]]);
  });
  await t.test("several values: chips with a name each, removed by their button and by Backspace, and an entry each in the form", async () => {
    const changes = [];
    await start({ multiple: true, defaultValue: ["Apple", "Fig"], onValueChange: value => changes.push(value.join()) }, null, h(Chips));
    const chips = () => $$(".bui-combobox-chip").map(chip => chip.getAttribute("aria-label"));
    assert.deepEqual([chips(), $(".bui-combobox-chips").getAttribute("aria-label"), $(".bui-combobox-chip-remove").textContent, sent()], [["Apple", "Fig"], "Chosen", "×", ["Apple", "Fig"]]);
    await on.click($("[aria-label='Remove Apple']"));
    assert.deepEqual([chips(), sent()], [["Fig"], ["Fig"]]);
    await on.focus(input());
    await on.type(input(), "ch");
    await on.click(options()[0]);
    assert.deepEqual([chips(), input().value], [["Fig", "Cherry"], ""]);
    await on.key("Backspace", input());
    assert.deepEqual([chips(), changes], [["Fig"], ["Fig", "Fig,Cherry", "Fig"]]);
  });
  await t.test("objects as values, controlled, with content of the app's own and another mark", async () => {
    const people = [{ id: 1, name: "Ada" }, { id: 2, name: "Lin" }], changes = [];
    function Controlled() {
      const [value, set] = on.window.React.useState({ id: 2, name: "Lin" });
      return h("form", null, h(m.Combobox, { items: people, name: "a", value, onValueChange: next => { changes.push(next); if (next) set(next); }, itemToStringLabel: one => one.name, itemToStringValue: one => String(one.id), isItemEqualToValue: (a, b) => a.id === b.id }, h(Control),
        h(Popup, null, one => h(m.ComboboxItem, { key: one.id, value: one, indicator: "on" }, h("i", null, one.name)))));
    }
    await on.clear();
    await on.show(h(Controlled));
    assert.deepEqual([input().value, sent()], ["Lin", ["2"]]);
    await on.click($("[aria-label='Show options']"));
    assert.deepEqual(options().map(option => option.innerHTML.replace(/<span[^>]*>/, "<span>")), ["<i>Ada</i>", "<i>Lin</i><span>on</span>"]);
    await on.click(options()[0]);
    assert.ok(changes.length === 1 && changes[0] === people[0]);
    await on.click($("[aria-label=Clear]"));
    assert.deepEqual([changes.length, changes[1], sent()], [2, null, ["1"]], "the app refused null");
  });
  await t.test("groups have the name of their label, each list its items; a filter of the app's, from useComboboxFilter", async () => {
    const groups = [{ label: "Stone", items: ["Cherry", "Çilek"] }, { label: "Other", items: ["Fig"] }];
    function Own() {
      const { startsWith } = m.useComboboxFilter({ sensitivity: "base" });
      return h(m.Combobox, { items: groups, filter: (fruit, query) => startsWith(fruit, query) }, h(Control), h(Popup, null, group => h(m.ComboboxGroup, { key: group.label, items: group.items }, h(m.ComboboxGroupLabel, null, group.label), h(m.ComboboxCollection, null, Item), h(m.ComboboxSeparator))));
    }
    await on.clear();
    await on.show(h(Own));
    await on.click($("[aria-label='Show options']"));
    const shown = () => $$("[role=listbox] [role=group]").map(group => [document.getElementById(group.getAttribute("aria-labelledby")).textContent, [...group.querySelectorAll("[role=option]")].map(option => option.textContent).join(), group.querySelectorAll(".bui-combobox-separator").length]);
    assert.deepEqual(shown(), [["Stone", "Cherry,Çilek", 1], ["Other", "Fig", 1]]);
    await on.type(input(), "ci");
    assert.deepEqual(shown(), [["Stone", "Çilek", 1]]);
  });
  await t.test("one button that shows the value, with the search in a popup that is a dialog", async () => {
    await start({ defaultValue: "Fig" }, { "aria-label": "Pick a fruit", before: h(m.ComboboxSearch, { "aria-label": "Search" }) }, h(m.ComboboxValueTrigger, { "aria-label": "Fruit" }));
    const button = () => $("button.bui-combobox-control");
    assert.deepEqual([button().textContent, button().querySelectorAll("svg").length], ["Fig", 1]);
    await on.focus(button());
    await on.click(button());
    assert.deepEqual([$("[role=dialog]").getAttribute("aria-label"), document.activeElement.className, names()], ["Pick a fruit", "bui-combobox-search", fruits]);
    await on.type($(".bui-combobox-search"), "app");
    await on.click(options()[0]);
    assert.ok(!$("[role=dialog]") && document.activeElement === button());
    assert.deepEqual([button().textContent, sent()], ["Apple", ["Apple"]]);
    await start({ defaultValue: "Fig" }, null, h(m.ComboboxValueTrigger, null, "Pick"));
    assert.equal(button().textContent, "Pick");
  });
  await t.test("refused by reason, cancelled, read-only, disabled, and in a Field", async () => {
    await start({ defaultOpen: true, onOpenChange: (_, details) => { if (details.reason === "escape-key") details.cancel(); } });
    await on.focus(input());
    await on.key("Escape");
    assert.ok(list(), "the app refused to close");
    for (const root of [{ readOnly: true }, { onValueChange: (_, details) => details.cancel() }]) {
      await start({ defaultValue: "Fig", defaultOpen: true, ...root });
      await on.click(options()[0]);
      assert.deepEqual([sent(), input().readOnly], [["Fig"], !!root.readOnly]);
    }
    await start({ defaultValue: "Fig", disabled: true });
    assert.ok(input().disabled && $("[aria-label=Clear]").disabled && $("[aria-label='Show options']").disabled && !sent().length);
    const { Field, FieldDescription, FieldError, FieldLabel } = on.components.field;
    await on.clear();
    await on.show(h(Field, { invalid: true }, h(FieldLabel, null, "Fruit"), h(m.Combobox, { items: fruits }, h(m.ComboboxInputGroup, null, h(m.ComboboxInput))), h(FieldDescription, null, "One."), h(FieldError, { match: true }, "Choose.")));
    assert.deepEqual([input().labels[0]?.textContent, input().getAttribute("aria-describedby").split(" ").map(id => document.getElementById(id)?.textContent).sort(), input().getAttribute("aria-invalid"), $(".bui-combobox-control").hasAttribute("data-invalid")], ["Fruit", ["Choose.", "One."], "true", true]);
  });
  await t.test("distance 6 below, or what the app says; a container with its own mode", async () => {
    for (const [popup, expected] of [[null, [6, "bottom", "center"]], [{ sideOffset: 3, side: "top", align: "end" }, [3, "top", "end"]], [{ positioner: { sideOffset: 7, className: "mine" } }, [7, "bottom", "center"]]]) {
      await start({ defaultOpen: true }, popup, h(m.ComboboxValueTrigger));
      const positioner = $(".bui-positioner");
      assert.deepEqual([distance(positioner), positioner.dataset.side, positioner.dataset.align, positioner.className], [...expected, popup?.positioner ? "bui-positioner mine" : "bui-positioner"], JSON.stringify(popup));
    }
    const places = [];
    for (const alignOffset of [undefined, 9]) { await start({ defaultOpen: true }, { align: "start", alignOffset }, h(m.ComboboxValueTrigger)); places.push(/translate\((\d+)px/.exec($(".bui-positioner").getAttribute("style"))[1]); }
    assert.deepEqual(places, ["500", "509"]);
    await on.clear();
    const dark = document.body.appendChild(document.createElement("div"));
    dark.dataset.buiMode = "dark";
    await on.show(h(m.Combobox, { items: fruits, defaultOpen: true }, h(Control), h(Popup, { portal: { container: dark } })));
    assert.ok(dark.contains(list()));
  });
  await t.test("a reset of the form does what it does with Base UI's own: nothing", async () => {
    const B = Base.Combobox, own = fruit => h(B.Item, { key: fruit, value: fruit }, fruit);
    const cases = [{ defaultValue: "Fig" }, { multiple: true, defaultValue: ["Fig"] }].flatMap(root => [
      h(B.Root, { items: fruits, name: "a", ...root }, h(B.InputGroup, null, h(B.Input), h("output", null, h(B.Value))), h(B.Portal, null, h(B.Positioner, null, h(B.Popup, null, h(B.List, null, own))))),
      h(m.Combobox, { items: fruits, name: "a", ...root }, h(m.ComboboxInputGroup, null, h(m.ComboboxInput), h("output", null, h(m.ComboboxValue))), h(m.ComboboxPopup, null, h(m.ComboboxList, null, Item))),
    ]);
    const [one, ours, several, ourSeveral] = await resets(on, cases, () => `${input().value}|${$("output").textContent}`, async () => { await on.focus(input()); await on.type(input(), "app"); await on.click(options()[0]); });
    assert.deepEqual([ours, ourSeveral], [one, several]);
    assert.deepEqual([ours, ourSeveral], [[["Fig|Fig", ["Fig"]], ["Apple|Apple", ["Apple"]], ["Apple|Apple", ["Apple"]]], [["|Fig", ["Fig"]], ["|Fig, Apple", ["Fig", "Apple"]], ["|Fig, Apple", ["Fig", "Apple"]]]]);
  });
  assert.deepEqual(on.errors, []);
});

test("tabs: keys, names, activation, vertical, controlled, and the line under the active one", async t => {
  const on = page(), { h, $, $$ } = on, m = on.components.tabs, document = on.window.document, at = () => document.activeElement.textContent;
  const active = () => $$("[role=tab][aria-selected=true]").map(tab => tab.textContent).join(), shown = () => $$("[role=tabpanel]:not([hidden])").map(panel => panel.textContent).join();
  const Account = ({ list, tab, ...root }) => h(m.Tabs, { defaultValue: "a", ...root }, h(m.TabsList, { "aria-label": "Account", ...list }, ["a", "b", "c"].map(value => h(m.TabsTab, { key: value, value, ...tab?.(value) }, value.toUpperCase()))), ["a", "b", "c"].map(value => h(m.TabsPanel, { key: value, value, keepMounted: value === "c" }, `Panel ${value}`)));
  const start = async props => { await on.clear(); await on.show(h(Account, props)); await on.focus($("[role=tab]")); };
  await t.test("arrows, End and Home move, Enter opens, and tab and panel name each other", async () => {
    const changes = [], seen = [];
    await start({ onValueChange: (value, details) => changes.push([value, details.reason, typeof details.cancel]) });
    assert.deepEqual([$("[role=tablist]").getAttribute("aria-label"), active(), shown(), $$("[role=tabpanel]").length], ["Account", "A", "Panel a", 2]);
    for (const key of ["ArrowRight", "End", "ArrowRight", "ArrowLeft", "Home", "ArrowRight"]) { await on.key(key); seen.push(at()); }
    assert.deepEqual([seen, active(), changes], [["B", "C", "A", "C", "A", "B"], "A", []]);
    await on.click(document.activeElement);
    const tab = $("[aria-selected=true]"), panel = $("[role=tabpanel]:not([hidden])");
    assert.deepEqual([active(), shown(), changes, tab.getAttribute("aria-controls") === panel.id, panel.getAttribute("aria-labelledby") === tab.id], ["B", "Panel b", [["b", "none", "function"]], true, true]);
  });
  await t.test("`activateOnFocus` opens at once; a vertical list takes the other arrows; `loopFocus`", async () => {
    await start({ list: { activateOnFocus: true } });
    await on.key("ArrowRight");
    assert.deepEqual([at(), active(), shown()], ["B", "B", "Panel b"]);
    await start({ orientation: "vertical", list: { loopFocus: false } });
    for (const name of ["bui-tabs", "bui-tabs-list", "bui-tabs-tab", "bui-tabs-panel"]) assert.equal($(`.${name}`).dataset.orientation, "vertical");
    const seen = [];
    for (const key of ["ArrowRight", "ArrowDown", "ArrowUp", "ArrowUp"]) { await on.key(key); seen.push(at()); }
    assert.deepEqual([seen, $("[role=tablist]").getAttribute("aria-orientation")], [["A", "B", "A", "A"], "vertical"]);
  });
  await t.test("controlled, refused, stopped and disabled", async () => {
    function Controlled() { const [value, set] = on.window.React.useState("a"); return h(Account, { value, onValueChange: next => { if (next !== "c") set(next); } }); }
    await on.clear();
    await on.show(h(Controlled));
    await on.click($$("[role=tab]")[1]);
    assert.equal(active(), "B");
    await on.click($$("[role=tab]")[2]);
    assert.equal(active(), "B", "the app refused it");
    for (const props of [{ onValueChange: (_, details) => details.cancel() }, { tab: () => ({ onClick: event => event.preventBaseUIHandler() }) }, { tab: value => ({ disabled: value === "b" }) }]) {
      await start(props);
      await on.click($$("[role=tab]")[1]);
      assert.equal(active(), "A", Object.keys(props)[0]);
    }
    assert.equal($$("[role=tab]")[1].getAttribute("aria-disabled"), "true");
  });
  await t.test("one line after the tabs, which follows the active one", async () => {
    // The sizes and places that jsdom does not have.
    const places = { A: [0, 50], B: [50, 80], C: [130, 40] }, size = (name, get) => Object.defineProperty(on.window.HTMLElement.prototype, name, { get });
    size("offsetLeft", function () { return places[this.textContent]?.[0] ?? 0; });
    size("offsetWidth", function () { return places[this.textContent]?.[1] ?? 170; });
    size("offsetHeight", () => 30);
    size("offsetParent", function () { return this.matches("[role=tab]") ? this.parentElement : null; });
    await start({});
    const line = () => { const last = $("[role=tablist]").lastElementChild; return [$$(".bui-tabs-indicator").length, last.className, last.style.getPropertyValue("--active-tab-left"), last.style.getPropertyValue("--active-tab-width")]; };
    assert.deepEqual(line(), [1, "bui-tabs-indicator", "0px", "50px"]);
    await on.click($$("[role=tab]")[1]);
    assert.deepEqual(line(), [1, "bui-tabs-indicator", "50px", "80px"]);
  });
  assert.deepEqual(on.errors, []);
});

test("table: the name of the box, looks, sorting, rows and what goes where", async t => {
  const on = page(), { h, $, $$ } = on, m = on.components.table, document = on.window.document, box = () => $(".bui-table-box"), table = () => $("table");
  const body = h("tbody", null, h("tr", null, h("th", { scope: "row" }, "INV-1"), h("td", { "data-align": "end" }, "12")));
  await t.test("the caption names the table and its box, which is a tab stop; two tables have two names", async () => {
    await on.show(h("div", null, h(m.Table, { caption: h("b", null, "Orders") }, body), h(m.Table, { caption: "Bills" }, body)));
    assert.deepEqual($$("[role=region][tabindex='0']").map(one => document.getElementById(one.getAttribute("aria-labelledby")).textContent), ["Orders", "Bills"]);
    assert.ok(table().caption.className === "bui-table-caption" && table().parentElement === box() && table().caption.id !== $$("table")[1].caption.id);
  });
  await t.test("props go to the table, `box` to what scrolls, and both keep our class", async () => {
    const ref = on.window.React.createRef();
    await on.clear();
    await on.show(h(m.Table, { ref, caption: "Orders", id: "orders", style: { minWidth: 760 }, box: { className: "mine", style: { maxHeight: 190 }, "aria-busy": true, id: "box" } }, body));
    assert.ok(ref.current === table());
    assert.deepEqual([table().id, table().style.minWidth, box().id, box().className, box().style.maxHeight, box().getAttribute("aria-busy"), box().tabIndex, box().getAttribute("role")], ["orders", "760px", "box", "bui-table-box mine", "190px", "true", 0, "region"]);
    await on.show(h(m.Table, { caption: "Orders", box: { role: "group", "aria-labelledby": "title", tabIndex: -1 } }, body));
    assert.deepEqual(["role", "aria-labelledby", "tabindex"].map(name => box().getAttribute(name)), ["group", "title", "-1"], "what the app says about the box wins");
  });
  await t.test("each look, and none", async () => {
    const looks = async props => { await on.clear(); await on.show(h(m.Table, { caption: "Orders", ...props }, body)); return { ...table().dataset }; };
    assert.deepEqual(await looks({}), {});
    assert.deepEqual(await looks({ striped: false }), {});
    assert.deepEqual(await looks({ striped: true, density: "compact", lines: "both", sticky: "column" }), { striped: "", density: "compact", lines: "both", sticky: "column" });
    assert.deepEqual(await looks({ sticky: "header" }), { sticky: "header" });
  });
  await t.test("the app sorts, and the head says how", async () => {
    function Orders() {
      const [order, set] = on.window.React.useState(false), rows = [2, 3, 1];
      if (order) rows.sort((a, b) => (order === "asc" ? a - b : b - a));
      return h(m.Table, { caption: "Orders" }, h("thead", null, h("tr", null, h("th", { scope: "col", "aria-sort": order ? `${order}ending` : undefined }, h(m.TableSort, { sorted: order, onClick: () => set(order === "asc" ? "desc" : "asc") }, "Total")))), h("tbody", null, rows.map(row => h("tr", { key: row }, h("td", null, row)))));
    }
    await on.clear();
    await on.show(h(Orders));
    const seen = [], now = () => seen.push([$("button").dataset.sorted, $$("td").map(cell => cell.textContent).join("")]);
    now();
    for (let i = 0; i < 2; i++) { await on.click($("button")); now(); }
    assert.deepEqual(seen, [[undefined, "231"], ["asc", "123"], ["desc", "321"]]);
    assert.deepEqual([$("button").type, $("button").textContent, $("button > svg.bui-table-sort-icon").getAttribute("aria-hidden"), $$("button [data-part]").map(part => part.dataset.part).join()], ["button", "Total", "true", "up,down"]);
  });
  await t.test("a row opens its detail; the button is the trigger of a menu too, and never sends a form", async () => {
    const { Menu, MenuItem, MenuPopup, MenuTrigger } = on.components.menu, sent = [];
    function Rows() {
      const [open, set] = on.window.React.useState(false);
      return h("form", { onSubmit: event => { event.preventDefault(); sent.push(1); } }, h(m.Table, { caption: "Orders" }, h("tbody", null,
        h("tr", null, h("td", { "data-fit": "" }, h(m.TableIconButton, { "aria-label": "Details of 1", "aria-expanded": open, onClick: () => set(!open) }, "›")), h("td", null, h(Menu, null, h(MenuTrigger, { render: h(m.TableIconButton, { "aria-label": "Actions for 1" }) }, "⋯"), h(MenuPopup, null, h(MenuItem, null, "Delete"))))),
        open && h("tr", null, h(m.TableDetail, { colSpan: 2 }, "Paid")))));
    }
    await on.clear();
    await on.show(h(Rows));
    const [details, actions] = $$("button");
    await on.click(details);
    assert.deepEqual([details.getAttribute("aria-expanded"), $("td.bui-table-detail").colSpan, $("td.bui-table-detail").textContent], ["true", 2, "Paid"]);
    await on.focus(actions);
    await on.click(actions);
    assert.ok($("[role=menuitem]") && actions.className === "bui-table-icon" && actions.getAttribute("aria-label") === "Actions for 1");
    await on.key("Escape");
    assert.ok(document.activeElement === actions && !sent.length);
  });
  await t.test("no rows, a bar with a count, a hidden head", async () => {
    await on.clear();
    await on.show(h(m.TableLayout, null, h(m.TableBar, null, h(m.TableStatus, { role: "status" }, "0 orders")), h(m.Table, { caption: "Orders" }, h("thead", null, h("tr", null, h("th", { scope: "col" }, h(m.TableHidden, null, "Actions")))), h("tbody", null, h("tr", null, h(m.TableEmpty, { colSpan: 3 }, "None yet."))))));
    assert.deepEqual([$(".bui-table-layout > .bui-table-bar > [role=status]").textContent, $("th > .bui-table-hidden").textContent, $("td.bui-table-empty").colSpan], ["0 orders", "Actions", 3]);
  });
  assert.deepEqual(on.errors, []);
});

/* ---------- package d: forms and actions ---------- */

test("button-group: a named group of buttons, inputs and menus, each directly in it", async () => {
  const on = page(), { h, $, $$ } = on, { ButtonGroup, ButtonGroupButton, ButtonGroupDivider, ButtonGroupText } = on.components["button-group"], { Button } = on.components.button, { Input } = on.components.input, { Menu, MenuItem, MenuPopup, MenuTrigger } = on.components.menu;
  const clicks = [];
  await on.show(h(ButtonGroup, { "aria-label": "Save", size: "large" },
    h(ButtonGroup, { "aria-label": "Copies" }, h(ButtonGroupButton, { iconOnly: true, "aria-label": "Fewer", onClick: () => clicks.push("fewer") }, "−"), h(ButtonGroupText, null, "2 copies")),
    h(Button, null, "Save"), h(ButtonGroupDivider), h(Input, { "aria-label": "Name" }),
    h(Menu, null, h(MenuTrigger, { "aria-label": "More", render: h(ButtonGroupButton, { iconOnly: true, variant: "soft" }) }, "v"), h(MenuPopup, null, h(MenuItem, { onClick: () => clicks.push("copy") }, "Save a copy")))));
  assert.deepEqual($$("[role=group]").map(group => [group.getAttribute("aria-label"), group.dataset.size]), [["Save", "large"], ["Copies", undefined]]);
  assert.deepEqual([...$("[role=group]").children].map(child => child.className), ["bui-button-group", "bui-button", "bui-button-group-divider", "bui-input", "bui-button"], "the CSS joins what is directly in it");
  assert.deepEqual([$(".bui-button-group-divider").getAttribute("aria-hidden"), $$("[data-icon]").map(button => button.getAttribute("aria-label"))], ["true", ["Fewer", "More"]]);
  await on.click($("[aria-label=Fewer]"));
  const trigger = $("[aria-label=More]");
  await on.focus(trigger);
  await on.click(trigger);
  assert.deepEqual([trigger.hasAttribute("data-popup-open"), trigger.dataset.variant], [true, "soft"]);
  await on.key("Enter");
  assert.ok(clicks.join() === "fewer,copy" && on.window.document.activeElement === trigger);
  await on.clear();
  await on.show(h(ButtonGroup, { role: "radiogroup" }, h(ButtonGroupButton, { iconOnly: false })));
  assert.ok($("[role=radiogroup]") && !$("[data-icon]"), "what is written by hand wins, and false is no icon");
  assert.deepEqual(on.errors, []);
});

test("toggle: pressed or not, controlled, cancelled, disabled, and by its value in a group", async () => {
  const on = page(), { h, $, $$, Base } = on, { Toggle } = on.components.toggle, pressed = () => $$("button").map(button => button.getAttribute("aria-pressed")), changes = [];
  await on.show(h(Toggle, { onPressedChange: (next, details) => changes.push([next, details.reason, typeof details.cancel]) }, "Pin"));
  await on.click($("button"));
  assert.ok($("button").hasAttribute("data-pressed"));
  await on.click($("button"));
  assert.deepEqual([changes, pressed()], [[[true, "none", "function"], [false, "none", "function"]], ["false"]]);
  await on.clear();
  function Controlled() { const [on_, set] = on.window.React.useState(false); return h(Toggle, { pressed: on_, onPressedChange: set }); }
  await on.show(h("div", null, h(Controlled), h(Toggle, { pressed: false }), h(Toggle, { onPressedChange: (_, details) => details.cancel() }), h(Toggle, { onClick: event => event.preventBaseUIHandler() }), h(Toggle, { disabled: true }), h(Toggle, { defaultPressed: true })));
  for (const button of $$("button")) await on.click(button);
  assert.deepEqual(pressed(), ["true", "false", "false", "false", "false", "false"]);
  await on.clear();
  await on.show(h(Base.ToggleGroup, { defaultValue: ["b"] }, h(Toggle, { value: "a" }), h(Toggle, { value: "b" })));
  await on.click($("button"));
  assert.deepEqual(pressed(), ["true", "false"]);
  assert.deepEqual(on.errors, []);
});

test("toggle-group: one value or several, arrow keys, vertical, refused and disabled", async t => {
  const on = page(), { h, $, $$ } = on, { ToggleGroup, ToggleGroupItem } = on.components["toggle-group"], document = on.window.document;
  const items = ["list", "grid", "map"].map(value => h(ToggleGroupItem, { key: value, value, disabled: value === "grid" }, value)), all = ["list", "grid", "map"].map(value => h(ToggleGroupItem, { key: value, value }, value));
  const on_ = () => $$("[aria-pressed=true]").map(button => button.textContent), at = () => document.activeElement.textContent;
  await t.test("one, several, and what the app refuses", async () => {
    for (const [props, expected] of [[{}, [["map"], []]], [{ multiple: true }, [["list", "map"], ["list"]]], [{ value: ["list"] }, [["list"], ["list"]]], [{ onValueChange: (_, details) => details.cancel() }, [["list"], ["list"]]]]) {
      await on.clear();
      const changes = [], group = h(ToggleGroup, { ...(!props.value && { defaultValue: ["list"] }), "aria-label": "View", onValueChange: value => changes.push(value), ...props }, all), seen = [];
      await on.show(group);
      for (let i = 0; i < 2; i++) { await on.click($$("button")[2]); seen.push(on_()); }
      assert.deepEqual(seen, expected, JSON.stringify(props));
      if (props.multiple) assert.deepEqual(changes, [["list", "map"], ["list"]]);
      assert.equal($("[role=group]").getAttribute("aria-label"), "View");
    }
  });
  await t.test("arrow keys go along it, over a disabled item, and round", async () => {
    for (const [orientation, next, other] of [["horizontal", "ArrowRight", "ArrowDown"], ["vertical", "ArrowDown", "ArrowRight"]]) {
      await on.clear();
      await on.show(h(ToggleGroup, { orientation }, items));
      assert.deepEqual([$("[role=group]").dataset.orientation, $$("button").filter(button => button.tabIndex === 0).length], [orientation, 1]);
      await on.focus($("button"));
      const seen = [];
      for (const key of [next, other, next, "End", "Home"]) { await on.key(key); seen.push(at()); }
      assert.deepEqual(seen, ["map", "map", "list", "map", "list"], orientation);
    }
  });
  await on.clear();
  await on.show(h(ToggleGroup, { disabled: true }, all));
  assert.ok($$("button").every(button => button.disabled && button.hasAttribute("data-disabled")));
  assert.deepEqual(on.errors, []);
});

test("toolbar: one Tab stop, arrow keys over every kind of item, toggles and a menu", async t => {
  const on = page(), { h, $, $$ } = on, m = on.components.toolbar, { Menu, MenuItem, MenuPopup, MenuTrigger } = on.components.menu, document = on.window.document, at = () => document.activeElement.id;
  await t.test("each kind of item, a toggle alone and a menu trigger included", async () => {
    await on.show(h(m.Toolbar, { "aria-label": "Text" },
      h(m.ToolbarGroup, { "aria-label": "Edit" }, h(m.ToolbarButton, { id: "undo" }, "Undo")), h(m.ToolbarSeparator),
      h(m.ToolbarToggleGroup, { "aria-label": "Align", defaultValue: ["left"] }, h(m.ToolbarToggle, { id: "left", value: "left" }, "L"), h(m.ToolbarToggle, { id: "right", value: "right" }, "R")),
      h(m.ToolbarToggle, { id: "bold" }, "B"), h(m.ToolbarInput, { id: "size", "aria-label": "Size", defaultValue: "" }), h(m.ToolbarLink, { id: "help", href: "#help" }, "Help"),
      h(Menu, null, h(MenuTrigger, { id: "more", render: h(m.ToolbarButton) }, "More"), h(MenuPopup, null, h(MenuItem, null, "Clear")))));
    assert.deepEqual([$("[role=toolbar]").getAttribute("aria-label"), $("[role=separator]").dataset.orientation], ["Text", "vertical"]);
    assert.equal($$("[role=toolbar] :is(button, a, input)").filter(item => item.tabIndex === 0).length, 1);
    await on.focus($("#undo"));
    const seen = [];
    for (let i = 0; i < 7; i++) { await on.key("ArrowRight"); seen.push(at()); }
    assert.deepEqual(seen, ["left", "right", "bold", "size", "help", "more", "undo"]);
    await on.focus($("#right"));
    await on.click($("#right"));
    await on.click($("#bold"));
    assert.deepEqual($$("[aria-pressed]").map(button => [button.id, button.className, button.hasAttribute("data-pressed")]), [["left", "bui-toolbar-button", false], ["right", "bui-toolbar-button", true], ["bold", "bui-toolbar-button", true]]);
    await on.focus($("#more"));
    await on.click($("#more"));
    assert.ok($("[role=menu]") && $("#more").matches(".bui-toolbar-button[data-popup-open]"));
    await on.key("Escape");
    assert.equal(at(), "more");
  });
  await t.test("a toggle by itself: controlled, cancelled, its class function gets `pressed`, and another element", async () => {
    await on.clear();
    const changes = [], state = ({ pressed }) => (pressed ? "on" : "off");
    function Controlled() { const [pressed, set] = on.window.React.useState(false); return h(m.ToolbarToggle, { pressed, onPressedChange: (next, details) => { changes.push([next, details.reason]); set(next); }, className: state }); }
    await on.show(h(m.Toolbar, null, h(Controlled), h(m.ToolbarToggle, { onPressedChange: (_, details) => details.cancel(), className: state }), h(m.ToolbarToggle, { nativeButton: false, render: h("div"), defaultPressed: true, className: state, style: ({ pressed }) => ({ order: pressed ? 1 : 2 }) }), h(m.ToolbarToggle, { pressed: false, className: state })));
    for (const toggle of $$("[aria-pressed]")) await on.click(toggle);
    assert.deepEqual([$$("[aria-pressed]").map(toggle => toggle.className), changes], [["bui-toolbar-button on", "bui-toolbar-button off", "bui-toolbar-button off", "bui-toolbar-button off"], [[true, "none"]]]);
    const div = $("div[aria-pressed]");
    assert.deepEqual([div.getAttribute("role"), div.style.order], ["button", "2"]);
    await on.focus(div);
    await on.key("Enter");
    assert.ok(div.hasAttribute("data-pressed"));
  });
  await t.test("disabled, one or all: each keeps its place for the keys, and none does anything", async () => {
    for (const [props, one] of [[{}, { disabled: true }], [{ disabled: true }, {}]]) {
      await on.clear();
      const clicks = [];
      await on.show(h(m.Toolbar, props, h(m.ToolbarButton, { id: "a", ...one, onClick: () => clicks.push("a") }), h(m.ToolbarToggle, { id: "b", ...one, onPressedChange: () => clicks.push("b") }), h(m.ToolbarInput, { id: "c", ...one, "aria-label": "C" })));
      for (const id of ["a", "b"]) await on.click($(`#${id}`));
      assert.deepEqual([clicks, ["a", "b", "c"].map(id => $(`#${id}`).hasAttribute("data-disabled"))], [[], [true, true, true]]);
      await on.focus($("#a"));
      const seen = [at()];
      for (let i = 0; i < 2; i++) { await on.key("ArrowRight"); seen.push(at()); }
      assert.deepEqual(seen, ["a", "b", "c"]);
    }
  });
  await t.test("vertical: the keys and the line turn", async () => {
    await on.clear();
    await on.show(h(m.Toolbar, { orientation: "vertical" }, h(m.ToolbarButton, { id: "a" }), h(m.ToolbarSeparator), h(m.ToolbarGroup, null, h(m.ToolbarButton, { id: "b" })), h(m.ToolbarToggleGroup, { orientation: "vertical" }, h(m.ToolbarToggle, { id: "c", value: "c" }))));
    assert.deepEqual($$("[data-orientation]").map(part => [part.className, part.dataset.orientation]).filter(([name]) => !name.endsWith("button")), [["bui-toolbar", "vertical"], ["bui-toolbar-separator", "horizontal"], ["bui-toolbar-group", "vertical"], ["bui-toolbar-group", "vertical"]]);
    await on.focus($("#a"));
    const seen = [];
    for (const key of ["ArrowRight", "ArrowDown", "ArrowDown"]) { await on.key(key); seen.push(at()); }
    assert.deepEqual(seen, ["a", "b", "c"]);
  });
  assert.deepEqual(on.errors, []);
});

test("fieldset: the legend names it, and `disabled` reaches what is in it", async () => {
  const on = page(), { h, $, $$ } = on, { Fieldset, FieldsetLegend } = on.components.fieldset, { Field, FieldControl, FieldLabel } = on.components.field, { Switch } = on.components.switch, { Textarea } = on.components.textarea;
  const inside = [h(FieldsetLegend, { key: 1 }, "Address"), h(Field, { key: 2 }, h(FieldLabel, null, "City"), h(FieldControl, { name: "city", defaultValue: "Oulu" })), h(Field, { key: 3 }, h(Switch, { name: "main", defaultChecked: true, "aria-label": "Main" })), h(Textarea, { key: 4, name: "note", defaultValue: "x", "aria-label": "Note" })];
  const sent = () => [...new on.window.FormData($("form"))].map(([name]) => name);
  await on.show(h("form", null, h(Fieldset, null, inside)));
  assert.equal(on.window.document.getElementById($("fieldset").getAttribute("aria-labelledby")), $(".bui-fieldset-legend"));
  assert.deepEqual(sent(), ["city", "main", "note"]);
  await on.clear();
  await on.show(h("form", null, h(Fieldset, { disabled: true }, inside)));
  assert.ok($("fieldset").disabled && $$("input:not([type=checkbox]), textarea").every(control => control.matches(":disabled")) && $("[role=switch]").getAttribute("aria-disabled") === "true");
  assert.deepEqual(sent(), []);
  assert.deepEqual(on.errors, []);
});

test("form: values of every kind by name, errors at their field, focus on the first wrong one", async t => {
  const on = page(), { h, $, $$, components: c } = on, { Form } = c.form, { Field, FieldControl, FieldError, FieldItem } = c.field, document = on.window.document;
  const field = (name, control, props) => h(Field, { key: name, name, ...props }, control, h(FieldError)), submit = () => on.click($("[type=submit]")), send = h(c.button.Button, { key: "send", type: "submit" }, "Send");
  await t.test("onFormSubmit gets the values, and FormData the same", async () => {
    const got = [];
    await on.show(h(Form, { onFormSubmit: (values, details) => got.push([values, details.event.type]) },
      field("city", h(FieldControl, { defaultValue: "Oulu" })), field("note", h(c.textarea.Textarea, { defaultValue: "By rail" })), field("seats", h(c["number-field"].NumberField, { defaultValue: 2 }, h(c["number-field"].NumberFieldInput))),
      field("code", h(c["otp-field"].OTPField, { length: 2, defaultValue: "12" }, h(c["otp-field"].OTPFieldInput), h(c["otp-field"].OTPFieldInput, { "aria-label": "Second" }))),
      field("rights", h(c["checkbox-group"].CheckboxGroup, { defaultValue: ["read"] }, ["read", "write"].map(value => h(FieldItem, { key: value }, h(c.checkbox.Checkbox, { value }))))),
      field("plan", h(c["radio-group"].RadioGroup, { defaultValue: "team" }, ["free", "team"].map(value => h(FieldItem, { key: value }, h(c["radio-group"].Radio, { value }))))),
      field("mail", h(c.switch.Switch, { defaultChecked: true })), field("price", h(c.slider.Slider, { defaultValue: [20, 80] }, h(c.slider.SliderControl, null, h(c.slider.SliderThumb, { index: 0 }), h(c.slider.SliderThumb, { index: 1 })))),
      field("kinds", h(c["native-select"].NativeSelect, { multiple: true, defaultValue: ["a", "b"] }, ["a", "b", "c"].map(value => h("option", { key: value }, value)))), send));
    await submit();
    const [[{ kinds, ...values }, type]] = got, data = new on.window.FormData($("form"));
    assert.deepEqual([type, values], ["submit", { city: "Oulu", note: "By rail", seats: 2, code: "12", rights: ["read"], plan: "team", mail: true, price: [20, 80] }]);
    assert.deepEqual([...data], [["city", "Oulu"], ["note", "By rail"], ["seats", "2"], ["code", "12"], ["rights", "read"], ["plan", "team"], ["mail", "on"], ["price", "20"], ["price", "80"], ["kinds", "a"], ["kinds", "b"]]);
    assert.ok(data.getAll("kinds").includes([kinds].flat()[0]), "Base UI 1.8.0 reads one value of a `multiple` select, so an app takes them from FormData");
  });
  await t.test("errors of a server stand at their field until it changes", async () => {
    await on.clear();
    await on.show(h(Form, { errors: { slug: "Taken.", other: "Nowhere." } }, field("city", h(FieldControl)), field("slug", h(FieldControl, { defaultValue: "forest" })), send));
    const [city, slug] = $$("input");
    assert.deepEqual([$$(".bui-field-error").map(error => error.textContent), city.getAttribute("aria-invalid"), slug.getAttribute("aria-invalid")], [["Taken."], null, "true"]);
    assert.ok(slug.getAttribute("aria-describedby").includes($(".bui-field-error").id));
    await on.type(slug, "forests");
    assert.equal($(".bui-field-error"), null);
  });
  await t.test("a wrong field stops it and gets focus; actionsRef checks without sending", async () => {
    await on.clear();
    let sent = 0;
    const actions = on.window.React.createRef();
    await on.show(h(Form, { actionsRef: actions, onFormSubmit: () => { sent++; } }, field("a", h(FieldControl, { defaultValue: "x", required: true })), field("b", h(FieldControl, { required: true })), field("c", h(c.textarea.Textarea, { required: true })), send));
    actions.current.validate("c");
    await on.settled();
    assert.deepEqual($$("[aria-invalid=true]").map(control => control.localName), ["textarea"]);
    await submit();
    assert.ok(sent === 0 && document.activeElement === $$("input")[1]);
    await on.type($$("input")[1], "y");
    await submit();
    assert.ok(document.activeElement === $("textarea"));
    await on.type($("textarea"), "z");
    await submit();
    assert.deepEqual([sent, $$("[aria-invalid=true]").length], [1, 0]);
  });
  assert.deepEqual(on.errors, []);
});

test("form: a reset leaves each value family as Base UI's own parts are, what is shown and what is sent", async () => {
  const on = page(), { h, $, $$, components: c, Base: b } = on, any = "[role=switch], [role=radio], [role=checkbox]";
  const kinds = {
    switch: [h(b.Switch.Root, { name: "x" }), h(c.switch.Switch, { name: "x" })],
    "radio-group": [[b.RadioGroup, b.Radio.Root], [c["radio-group"].RadioGroup, c["radio-group"].Radio]].map(([Group, Radio]) => h(Group, { name: "x", defaultValue: "a" }, h(Radio, { value: "a" }), h(Radio, { value: "b" }))),
    "checkbox-group": [[b.CheckboxGroup, b.Checkbox.Root], [c["checkbox-group"].CheckboxGroup, c.checkbox.Checkbox]].map(([Group, Checkbox]) => h(Group, { defaultValue: ["a"] }, h(Checkbox, { name: "x", value: "a" }), h(Checkbox, { name: "x", value: "b" }))),
    "number-field": [b.NumberField.Input, c["number-field"].NumberFieldInput].map(Input => h(b.NumberField.Root, { name: "x", defaultValue: 1 }, h(Input))),
    "otp-field": [[b.OTPField.Root, b.OTPField.Input], [c["otp-field"].OTPField, c["otp-field"].OTPFieldInput]].map(([Root, Input]) => h(Root, { name: "x", length: 2, defaultValue: "12" }, h(Input), h(Input, { "aria-label": "Second" }))),
    slider: [h(b.Slider.Root, { name: "x", defaultValue: 5 }, h(b.Slider.Control, null, h(b.Slider.Track, null, h(b.Slider.Indicator), h(b.Slider.Thumb)))), h(c.slider.Slider, { name: "x", defaultValue: 5 }, h(c.slider.SliderControl, null, h(c.slider.SliderThumb)))],
    textarea: [h(b.Field.Control, { name: "x", defaultValue: "1", render: h("textarea") }), h(c.textarea.Textarea, { name: "x", defaultValue: "1" })],
  };
  const now = () => [$$(`${any}, textarea, input:not([aria-hidden=true])`).map(one => one.getAttribute("aria-checked") ?? one.value).join(), new on.window.FormData($("form")).getAll("x").join()];
  for (const [kind, both] of Object.entries(kinds)) {
    const seen = [];
    for (const element of both) {
      await on.clear();
      await on.show(h("form", null, element));
      const steps = [now()], control = $$(any).at(-1) ?? $("textarea, input:not([aria-hidden=true])");
      await on.focus(control);
      if (control.matches(any)) await on.click(control); else if (control.matches("[type=range]")) await on.key("ArrowRight"); else await on.type(control, "7");
      steps.push(now());
      $("form").reset();
      await on.settled();
      steps.push(now());
      seen.push(steps);
    }
    assert.notDeepEqual(seen[1][1], seen[1][0], `${kind}: something was chosen`);
    assert.deepEqual(seen[1], seen[0], kind);
  }
  assert.deepEqual(on.errors, []);
});

test("number-field: keys, limits, buttons with names, formats, a value the app holds, and the scrub area", async t => {
  const on = page(), { h, $, $$ } = on, { NumberField, NumberFieldDecrement, NumberFieldGroup, NumberFieldIncrement, NumberFieldInput, NumberFieldScrubArea } = on.components["number-field"];
  const start = async props => { await on.clear(); await on.show(h("form", null, h(NumberField, { name: "n", ...props }, h(NumberFieldGroup, null, h(NumberFieldDecrement), h(NumberFieldInput, { "aria-label": "Seats" }), h(NumberFieldIncrement))))); await on.focus(input()); }, input = () => $(".bui-number-field-input"), press = async keys => { const seen = []; for (const key of keys) { await on.key(key, input()); seen.push(input().value); } return seen; };
  await t.test("arrow keys, Home, End and the limits", async () => {
    const changes = [];
    await start({ defaultValue: 4, min: 0, max: 5, onValueChange: (value, details) => changes.push([value, details.reason]) });
    assert.deepEqual(await press(["ArrowUp", "ArrowUp", "ArrowDown", "Home", "End"]), ["5", "5", "4", "0", "5"]);
    assert.deepEqual(changes[0], [5, "keyboard"]);
    assert.deepEqual([...new on.window.FormData($("form"))], [["n", "5"]]);
  });
  await t.test("text is a value at once and put in form on blur", async () => {
    const committed = [];
    await start({ defaultValue: 1, format: { style: "currency", currency: "EUR" }, locale: "en", onValueCommitted: value => committed.push(value) });
    assert.equal(input().value, "€1.00");
    await on.type(input(), "12.5");
    input().blur();
    await on.settled();
    assert.deepEqual([input().value, committed], ["€12.50", [12.5]]);
    await start({ defaultValue: 0.25, step: 0.05, format: { style: "percent" }, locale: "en" });
    assert.deepEqual([input().value, ...await press(["ArrowUp"])], ["25%", "30%"]);
  });
  await t.test("the buttons have a sign and a name, and children in place of the sign; both, disabled and read-only", async () => {
    await start({ defaultValue: 1 });
    assert.deepEqual($$("button").map(button => [button.textContent, button.getAttribute("aria-label"), button.tabIndex]), [["−", "Decrease", -1], ["+", "Increase", -1]]);
    for (const [i, value] of [[1, "2"], [0, "1"]]) { const button = $$("button")[i]; button.dispatchEvent(new on.window.MouseEvent("click", { bubbles: true, detail: 0 })); await on.settled(); assert.equal(input().value, value); }
    await on.clear();
    await on.show(h(NumberField, null, h(NumberFieldDecrement, null, h("b", null, "less")), h(NumberFieldIncrement, { "aria-label": "Mehr" }, "more")));
    assert.deepEqual($$("button").map(button => [button.innerHTML, button.getAttribute("aria-label")]), [["<b>less</b>", "Decrease"], ["more", "Mehr"]]);
    for (const props of [{ disabled: true }, { readOnly: true }]) { await start({ defaultValue: 1, ...props }); await press(["ArrowUp"]); assert.ok(input().value === "1" && $(`.bui-number-field-group[data-${Object.keys(props)[0].toLowerCase()}]`)); }
  });
  await t.test("controlled: the app says what holds", async () => {
    function Controlled() { const [value, set] = on.window.React.useState(1); return h(NumberField, { value, onValueChange: next => { if (next !== 3) set(next); } }, h(NumberFieldGroup, null, h(NumberFieldInput, { "aria-label": "Seats" }))); }
    await on.clear();
    await on.show(h(Controlled));
    assert.deepEqual(await press(["ArrowUp", "ArrowUp"]), ["2", "2"]);
    await on.clear();
    await on.show(h(NumberField, { defaultValue: 1, onValueChange: (_, details) => details.cancel() }, h(NumberFieldInput, { "aria-label": "Seats" })));
    assert.deepEqual(await press(["ArrowUp"]), ["1"]);
  });
  await t.test("dragging the scrub area changes it and shows its cursor, or another one", async () => {
    on.window.Element.prototype.requestPointerLock = async () => {};
    on.window.document.exitPointerLock = () => {};
    for (const [props, shown] of [[{}, "↔"], [{ cursor: h("i", null, "drag") }, "<i>drag</i>"]]) {
      await on.clear();
      await on.show(h(NumberField, { defaultValue: 10 }, h(NumberFieldScrubArea, props, "Width"), h(NumberFieldInput, { "aria-label": "Width" })));
      const area = $(".bui-number-field-scrub"), cursor = () => $$("[role=presentation]").find(part => part !== area);
      const send = async (type, target) => { target.dispatchEvent(Object.defineProperties(new on.window.PointerEvent(type, { bubbles: true, cancelable: true, button: 0, pointerType: "mouse" }), { movementX: { value: 4 }, movementY: { value: 0 } })); await on.settled(); };
      assert.deepEqual([area.innerHTML, cursor()], ["Width", undefined]);
      await send("pointerdown", area);
      await send("pointermove", on.window.document);
      assert.deepEqual([input().value, cursor()?.innerHTML], ["14", shown]);
      await send("pointerup", on.window.document);
      assert.equal(cursor(), undefined);
    }
  });
  assert.deepEqual(on.errors, []);
});

test("otp-field: typing, paste and Backspace, a name for each box, complete and not allowed", async t => {
  const on = page(), { h, $, $$ } = on, { OTPField, OTPFieldInput, OTPFieldSeparator } = on.components["otp-field"], { Field, FieldLabel } = on.components.field, document = on.window.document;
  const start = async props => { await on.clear(); await on.show(h("form", null, h(Field, null, h(FieldLabel, null, "Code"), h(OTPField, { length: 4, name: "code", ...props }, [1, 2, 3, 4].flatMap(n => [n === 3 && h(OTPFieldSeparator, { key: "s" }), h(OTPFieldInput, { key: n, "aria-label": n > 1 ? `Character ${n} of 4` : undefined })])))));  }, boxes = () => $$(".bui-otp-field-input"), text = () => boxes().map(box => box.value).join("|"), at = () => boxes().indexOf(document.activeElement);
  await t.test("each box has a name of its own, the first that of the label", async () => {
    await start({ defaultValue: "12" });
    assert.deepEqual([boxes()[0].labels[0]?.textContent, ...boxes().slice(1).map(box => box.getAttribute("aria-label"))], ["Code", "Character 2 of 4", "Character 3 of 4", "Character 4 of 4"]);
    assert.deepEqual([boxes().map(box => box.hasAttribute("data-filled")), $("[role=separator]").className], [[true, true, false, false], "bui-otp-field-separator"]);
  });
  await t.test("typing goes on, Backspace goes back, a paste fills all and completes", async () => {
    const events = [];
    await start({ onValueChange: (value, details) => events.push([value, details.reason]), onValueComplete: value => events.push(["complete", value]), onValueInvalid: (value, details) => events.push(["invalid", value, details.reason]) });
    await on.focus(boxes()[0]);
    await on.type(boxes()[0], "7");
    assert.deepEqual([text(), at()], ["7|||", 1]);
    await on.type(boxes()[1], "x");
    await on.type(boxes()[1], "8");
    await on.key("Backspace");
    await on.key("Backspace");
    assert.deepEqual([text(), at(), events.splice(0)], ["|||", 0, [["7", "input-change"], ["invalid", "x", "input-change"], ["78", "input-change"], ["7", "keyboard"], ["", "keyboard"]]]);
    const paste = new on.window.Event("paste", { bubbles: true, cancelable: true });
    paste.clipboardData = { getData: () => "12 34" };
    boxes()[0].dispatchEvent(paste);
    await on.settled();
    assert.deepEqual([text(), at(), events, [...new on.window.FormData($("form"))]], ["1|2|3|4", 3, [["1234", "input-paste"], ["complete", "1234"]], [["code", "1234"]]]);
  });
  await t.test("masked, letters, read-only, disabled, and held by the app", async () => {
    await start({ mask: true, defaultValue: "1" });
    assert.ok(boxes().every(box => box.type === "password"));
    await start({ validationType: "alphanumeric" });
    await on.type(boxes()[0], "A");
    assert.equal(text(), "A|||");
    for (const props of [{ readOnly: true }, { disabled: true }]) { await start({ defaultValue: "12", ...props }); assert.ok(boxes().every(box => box[Object.keys(props)[0]])); }
    await start({ value: "12" });
    await on.type(boxes()[2], "3");
    assert.equal(text(), "1|2||");
  });
  assert.deepEqual(on.errors, []);
});

test("checkbox-group: one value for all, a parent with three states, and a disabled one that keeps its value", async t => {
  const on = page(), { h, $, $$ } = on, { CheckboxGroup, CheckboxGroupItem } = on.components["checkbox-group"], { Checkbox, CheckboxLabel } = on.components.checkbox;
  const states = () => $$("[role=checkbox]").map(box => box.getAttribute("aria-checked")), scopes = ["read", "write", "delete"];
  const group = (props, off) => h(CheckboxGroup, { "aria-label": "Rights", allValues: scopes, ...props }, h(CheckboxLabel, null, h(Checkbox, { parent: true }), "All"), scopes.map(value => h(CheckboxGroupItem, { key: value }, h(Checkbox, { value, disabled: value === off }), value)));
  await t.test("the parent, and a click on the text of one", async () => {
    const changes = [];
    await on.show(group({ defaultValue: ["read"], onValueChange: (value, details) => changes.push([value, typeof details.cancel]) }));
    assert.deepEqual([states(), $("[role=group]").getAttribute("aria-label")], [["mixed", "true", "false", "false"], "Rights"]);
    assert.deepEqual($$(".bui-checkbox-group-item").map(item => item.textContent), scopes);
    const seen = [];
    for (let i = 0; i < 3; i++) { await on.click($("[role=checkbox]")); seen.push(states().join()); }
    assert.deepEqual(seen, ["true,true,true,true", "false,false,false,false", "mixed,true,false,false"], "all, none, and what there was");
    await on.click($$(".bui-checkbox-group-item")[2]);
    assert.deepEqual(changes.at(-1), [["read", "delete"], "function"]);
    assert.equal(changes.length, 4);
  });
  await t.test("a disabled one stays as it is", async () => {
    for (const [defaultValue, expected] of [[["write"], "true"], [["read"], "false"]]) {
      await on.clear();
      await on.show(group({ defaultValue }, "write"));
      for (let i = 0; i < 3; i++) { await on.click($("[role=checkbox]")); assert.equal(states()[2], expected); }
    }
  });
  await t.test("held by the app, and disabled as a whole", async () => {
    await on.clear();
    function Controlled() { const [value, set] = on.window.React.useState([]); return group({ value, onValueChange: next => set(next.filter(one => one !== "delete")) }); }
    await on.show(h(Controlled));
    await on.click($("[role=checkbox]"));
    assert.deepEqual(states(), ["mixed", "true", "true", "false"]);
    await on.clear();
    await on.show(group({ disabled: true }));
    await on.click($$("[role=checkbox]")[1]);
    assert.ok(states().every(state => state === "false") && $$("[role=checkbox]").every(box => box.getAttribute("aria-disabled") === "true"));
  });
  assert.deepEqual(on.errors, []);
});

test("radio-group: arrow keys, any value, a name for each option in a Field, the dot, a form", async t => {
  const on = page(), { h, $, $$ } = on, { Radio, RadioGroup, RadioLabel } = on.components["radio-group"], { Field, FieldError, FieldItem, FieldLabel } = on.components.field, document = on.window.document;
  const checked = () => $$("[role=radio]").map(radio => radio.getAttribute("aria-checked") === "true"), option = (value, props) => h(RadioLabel, { key: String(value) }, h(Radio, { value, ...props }), String(value));
  await t.test("arrow keys choose, over a disabled one, in every direction; the values are the app's", async () => {
    const team = { id: 1 }, changes = [];
    for (const orientation of [undefined, "horizontal"]) {
      await on.clear();
      await on.show(h(RadioGroup, { "aria-label": "Plan", orientation, defaultValue: 0, onValueChange: (value, details) => changes.push([value, details.reason]) }, option(0), option("no", { disabled: true }), option(team)));
      assert.deepEqual([$("[role=radiogroup]").dataset.orientation, $$("[role=radio]").filter(radio => radio.tabIndex === 0).length], [orientation, 1]);
      await on.focus($("[role=radio]"));
      for (const [key, expected] of [["ArrowDown", 2], ["ArrowRight", 0], ["ArrowUp", 2], ["ArrowLeft", 0]]) { await on.key(key); assert.deepEqual([checked().indexOf(true), $$("[role=radio]").indexOf(document.activeElement)], [expected, expected], key); }
    }
    assert.ok(changes.length === 8 && changes[0][0] === team && changes[1][0] === 0);
  });
  await t.test("its text chooses once and names it; in a Field each option keeps its own name", async () => {
    await on.clear();
    let changes = 0;
    await on.show(h(RadioGroup, { onValueChange: () => { changes++; } }, option("free"), option("team")));
    await on.click($$(".bui-radio-label")[1]);
    assert.deepEqual([checked(), changes], [[false, true], 1]);
    const named = () => $$("[role=radio]").map(radio => (radio.getAttribute("aria-labelledby") ?? "").split(" ").map(id => document.getElementById(id)?.textContent).join());
    assert.deepEqual(named(), ["free", "team"]);
    await on.clear();
    for (const [label, own] of [[value => h(RadioLabel, null, h(Radio, { value }), value), "bui-radio-label"], [value => [h(Radio, { key: 1, value }), h(FieldLabel, { key: 2 }, value)], "bui-field-label"]]) {
      await on.clear();
      await on.show(h(Field, { invalid: true }, h(RadioGroup, { "aria-label": "Plan" }, ["free", "team"].map(value => h(FieldItem, { key: value }, label(value)))), h(FieldError, { match: true }, "Choose one.")));
      assert.deepEqual([named(), $$("label").map(label => label.className)], [["free", "team"], [own, own]]);
      await on.click($$("label")[1]);
      assert.deepEqual(checked(), [false, true]);
    }
    assert.ok($$("[role=radio]").every(radio => radio.hasAttribute("data-invalid")));
  });
  await t.test("the dot, something else, or nothing", async () => {
    for (const [props, html] of [[{}, /^<span[^>]* class="bui-radio-indicator"[^>]*><\/span>$/], [{ indicator: h("b", null, "x") }, /^<span(?![^>]*class)[^>]*><b>x<\/b><\/span>$/], [{ indicator: null }, /^<span(?![^>]*class)[^>]*><\/span>$/]]) {
      await on.clear();
      await on.show(h(RadioGroup, { defaultValue: "a" }, h(Radio, { value: "a", "aria-label": "A", ...props })));
      assert.match($("[role=radio]").innerHTML, html);
    }
  });
  await t.test("in a form, required, held by the app, read-only and cancelled", async () => {
    await on.clear();
    await on.show(h("form", null, h(RadioGroup, { name: "plan", required: true }, option("free"), option("team"))));
    const sent = () => [...new on.window.FormData($("form"))];
    assert.deepEqual([sent(), $("form").checkValidity()], [[], false]);
    await on.click($("[role=radio]"));
    assert.deepEqual([sent(), $("form").checkValidity()], [[["plan", "free"]], true]);
    for (const props of [{ value: "free" }, { defaultValue: "free", readOnly: true }, { defaultValue: "free", onValueChange: (_, details) => details.cancel() }]) {
      await on.clear();
      await on.show(h(RadioGroup, props, option("free"), option("team")));
      await on.click($$("[role=radio]")[1]);
      assert.deepEqual(checked(), [true, false], Object.keys(props).at(-1));
    }
  });
  assert.deepEqual(on.errors, []);
});

test("switch: by a click, its label and the keys, controlled and not, its thumb, in a form", async t => {
  const on = page(), { h, $, $$ } = on, { Switch, SwitchLabel } = on.components.switch, one = () => $("[role=switch]"), is = () => one().getAttribute("aria-checked");
  await t.test("once each, with the details, and named by its label", async () => {
    const changes = [];
    await on.show(h(SwitchLabel, null, h(Switch, { onCheckedChange: (checked, details) => changes.push([checked, typeof details.cancel]) }), "Mail"));
    await on.click(one());
    await on.click($("label"));
    await on.focus(one());
    await on.key(" ");
    await on.key("Enter");
    assert.deepEqual(changes, [[true, "function"], [false, "function"], [true, "function"], [false, "function"]]);
    assert.equal(on.window.document.getElementById(one().getAttribute("aria-labelledby")), $("label"));
  });
  await t.test("the thumb follows the state, and children take its place", async () => {
    await on.clear();
    await on.show(h(Switch, { defaultChecked: true, readOnly: true }));
    assert.ok($(".bui-switch > .bui-switch-thumb[data-checked][data-readonly]"));
    await on.clear();
    await on.show(h(Switch, null, h("b", null, "o")));
    assert.equal(one().innerHTML, "<b>o</b>");
  });
  await t.test("controlled, cancelled, stopped, read-only and disabled", async () => {
    await on.clear();
    function Controlled() { const [checked, set] = on.window.React.useState(false); return h(Switch, { checked, onCheckedChange: set }); }
    await on.show(h(Controlled));
    await on.click(one());
    assert.equal(is(), "true");
    for (const props of [{ checked: false }, { onCheckedChange: (_, details) => details.cancel() }, { onClick: event => event.preventBaseUIHandler() }, { readOnly: true }, { disabled: true }]) {
      await on.clear();
      await on.show(h(Switch, props));
      await on.click(one());
      assert.equal(is(), "false", Object.keys(props)[0]);
    }
  });
  await t.test("in a form: value, uncheckedValue, required", async () => {
    await on.clear();
    await on.show(h("form", null, h(Switch, { name: "a", required: true }), h(Switch, { name: "b", value: "yes", uncheckedValue: "no" })));
    const sent = () => [...new on.window.FormData($("form"))];
    assert.deepEqual([sent(), $("form").checkValidity()], [[["b", "no"]], false]);
    for (const each of $$("[role=switch]")) await on.click(each);
    assert.deepEqual([sent(), $("form").checkValidity()], [[["a", "on"], ["b", "yes"]], true]);
  });
  assert.deepEqual(on.errors, []);
});

test("slider: keys on each thumb, names, label and value, limits, vertical, held by the app", async t => {
  const on = page(), { h, $, $$ } = on, { Slider, SliderControl, SliderHeader, SliderLabel, SliderThumb, SliderValue } = on.components.slider, inputs = () => $$("input[type=range]"), values = () => inputs().map(input => input.value);
  const start = async (props, thumbs = [{}], head) => { await on.clear(); await on.show(h("form", null, h(Slider, { name: "s", ...props }, head, h(SliderControl, null, thumbs.map((thumb, index) => h(SliderThumb, { key: index, index, ...thumb })))))); };
  await t.test("one value: keys, steps, commit, the filled part and the text", async () => {
    const changes = [];
    await start({ defaultValue: 40, step: 5, min: 10, max: 60, onValueChange: (value, details) => changes.push([value, details.reason, details.activeThumbIndex]), onValueCommitted: value => changes.push(["committed", value]) }, undefined, h(SliderHeader, { key: "h" }, h(SliderLabel, null, "Volume"), h(SliderValue)));
    await on.focus(inputs()[0]);
    const seen = [];
    for (const key of ["ArrowRight", "ArrowDown", "Home", "End"]) { await on.key(key); seen.push(values()[0]); }
    assert.deepEqual(seen, ["45", "40", "10", "60"]);
    assert.deepEqual(changes.slice(0, 2), [[45, "keyboard", 0], ["committed", 45]]);
    assert.deepEqual([$("output").textContent, on.window.document.getElementById(inputs()[0].getAttribute("aria-labelledby"))?.textContent, [...new on.window.FormData($("form"))]], ["60", "Volume", [["s", "60"]]]);
    assert.ok($(".bui-slider-control > .bui-slider-track > .bui-slider-indicator") && $(".bui-slider-track > .bui-slider-thumb"), "the control brings the track and its filled part");
  });
  await t.test("two values: a name and the keys for each thumb, and an array", async () => {
    const changes = [];
    await start({ defaultValue: [20, 80], onValueChange: value => changes.push(value) }, [{ "aria-label": "Lowest" }, { getAriaLabel: index => `Highest, ${index}` }]);
    assert.deepEqual(inputs().map(input => input.getAttribute("aria-label")), ["Lowest", "Highest, 1"]);
    for (const input of inputs()) { await on.focus(input); await on.key("ArrowRight"); }
    assert.deepEqual([values(), changes, new on.window.FormData($("form")).getAll("s")], [["21", "81"], [[21, 80], [21, 81]], ["21", "81"]]);
  });
  await t.test("vertical, cancelled, controlled and disabled", async () => {
    await start({ defaultValue: 5, orientation: "vertical" });
    assert.ok($$(".bui-slider, .bui-slider-control, .bui-slider-track, .bui-slider-thumb").every(part => part.dataset.orientation === "vertical") && inputs()[0].getAttribute("aria-orientation") === "vertical");
    await on.focus(inputs()[0]);
    await on.key("ArrowUp");
    assert.deepEqual(values(), ["6"]);
    for (const props of [{ value: 5 }, { defaultValue: 5, onValueChange: (_, details) => details.cancel() }]) {
      await start(props);
      await on.key("ArrowRight", inputs()[0]);
      assert.deepEqual(values(), ["5"], Object.keys(props).at(-1));
    }
    await start({ defaultValue: 5, disabled: true });
    assert.ok(inputs()[0].disabled && $(".bui-slider[data-disabled]"));
    function Controlled() { const [value, set] = on.window.React.useState(5); return h(Slider, { value, onValueChange: next => set(Math.min(next, 6)) }, h(SliderControl, null, h(SliderThumb))); }
    await on.clear();
    await on.show(h(Controlled));
    await on.focus(inputs()[0]);
    for (const expected of ["6", "6"]) { await on.key("ArrowRight"); assert.deepEqual(values(), [expected]); }
  });
  assert.deepEqual(on.errors, []);
});

test("textarea: native props, the looks, both ways to hear a change, and its Field with a count", async t => {
  const on = page(), { h, $ } = on, { Textarea, TextareaCount, TextareaFooter } = on.components.textarea, { Field, FieldError, FieldLabel } = on.components.field, area = () => $("textarea");
  await t.test("rows, maxLength and the ref reach the textarea; no look without a prop", async () => {
    const ref = on.window.React.createRef(), heard = [];
    await on.show(h(Textarea, { ref, rows: 5, maxLength: 9, name: "note", defaultValue: "a", autosize: false, onChange: event => heard.push(event.target.value), onValueChange: (value, details) => heard.push([value, typeof details.cancel]), className: ({ disabled }) => (disabled ? "off" : "") }));
    assert.ok(ref.current === area() && area().rows === 5 && area().maxLength === 9);
    assert.deepEqual([area().hasAttribute("data-autosize"), area().hasAttribute("data-resize")], [false, false]);
    await on.type(area(), "ab");
    assert.deepEqual([heard, area().value], [["ab", ["ab", "function"]], "ab"]);
    await on.clear();
    function Controlled() { const [value, set] = on.window.React.useState(""); return h(Textarea, { value, onValueChange: next => set(next.toUpperCase()) }); }
    await on.show(h(Controlled));
    await on.type(area(), "ab");
    assert.equal(area().value, "AB");
  });
  await t.test("label, error and count belong to it, and required is checked", async () => {
    await on.clear();
    await on.show(h(Field, { validationMode: "onBlur" }, h(FieldLabel, null, "Reason"), h(Textarea, { required: true, defaultValue: "x" }), h(TextareaFooter, null, h(FieldError, { match: "valueMissing" }, "Say why."), h(TextareaCount, null, "1 of 80"))));
    const described = () => area().getAttribute("aria-describedby").split(" ").map(id => on.window.document.getElementById(id)?.textContent).sort();
    assert.deepEqual([area().labels[0].textContent, described(), $(".bui-textarea-count").hasAttribute("data-over")], ["Reason", ["1 of 80"], false]);
    await on.focus(area());
    await on.type(area(), "");
    area().blur();
    await on.settled();
    assert.deepEqual([described(), area().getAttribute("aria-invalid"), area().hasAttribute("data-invalid")], [["1 of 80", "Say why."], "true", true]);
  });
  assert.deepEqual(on.errors, []);
});

test("input-group: the control in it keeps its own states, addons are a span or a row, and buttons fit in", async () => {
  const on = page(), { h, $, $$ } = on, { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } = on.components["input-group"], { Field, FieldLabel } = on.components.field, { Textarea } = on.components.textarea;
  function Search() {
    const [value, set] = on.window.React.useState("oak"), input = on.window.React.useRef(null);
    return h(InputGroup, null, h(InputGroupAddon, { "aria-hidden": "true" }, "?"), h(InputGroupInput, { ref: input, value, onValueChange: set, "aria-label": "Search" }), value && h(InputGroupButton, { iconOnly: true, variant: "ghost", "aria-label": "Clear", onClick: () => { set(""); input.current.focus(); } }, "x"));
  }
  await on.show(h(Search));
  assert.deepEqual([...$(".bui-input-group").children].map(child => [child.localName, child.className]), [["span", "bui-input-group-addon"], ["input", "bui-input"], ["button", "bui-button bui-input-group-button"]]);
  await on.click($("[aria-label=Clear]"));
  assert.ok(!$("button") && $("input").value === "" && on.window.document.activeElement === $("input"));
  await on.clear();
  const row = h(InputGroupAddon, { align: "block" }, h("span", null, "3 left"), h(InputGroupButton, { end: true, className: "mine" }, "Send"), h(InputGroupButton, { end: false, iconOnly: false }, "Copy"));
  await on.show(h(Field, { invalid: true }, h(FieldLabel, null, "Note"), h(InputGroup, null, h(Textarea, { readOnly: true }), row)));
  assert.equal($("textarea").labels[0].textContent, "Note");
  assert.ok($(".bui-input-group > textarea.bui-input[data-invalid][readonly]") && $(".bui-input-group > div.bui-input-group-addon[data-align=block]"));
  assert.deepEqual($$("button").map(button => [button.className, button.hasAttribute("data-icon")]), [["bui-button bui-input-group-button bui-input-group-end mine", false], ["bui-button bui-input-group-button", false]]);
  await on.clear();
  await on.show(h(InputGroup, null, h(InputGroupInput, { disabled: true })));
  assert.ok($(".bui-input-group > .bui-input[data-disabled]"));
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
    // Closed, a bar opens nothing on hover, whatever `openOnHover` says. An open menu moves, unless `openOnHover` is false, which jsdom does not show.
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
    await on.focus($("#app"));
    await add({ title: "Note" });
    await on.focus($(".bui-toast-close"));
    for (const type of ["focusout", "focusin"]) document.activeElement.dispatchEvent(new window.FocusEvent(type, { bubbles: true, relatedTarget: null }));
    await on.click($(".bui-toast-close"));
    assert.ok(document.activeElement === $("#app"), "back too when the window lost focus and got it again in between");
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
