/* Runs the real landing and studio in jsdom: behavior and output, not appearance. */
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { after, before, test } from "node:test";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { JSDOM, VirtualConsole } from "jsdom";
import { create, files, groups, list } from "./core.ts";
import { storageKey } from "./store.ts";

const here = fileURLToPath(new URL("./", import.meta.url)), folder = new URL("./examples/", import.meta.url);
const sources = Object.fromEntries(readdirSync(folder).sort().map(name => [name.replace(".tsx", ""), readFileSync(new URL(name, folder), "utf8")]));
const names = id => [...sources[id].matchAll(/^export (?:const|function) (\w+)/gm)].map(match => match[1]);
const errors = [];
let script, window, clipboard;
const $ = selector => window.document.querySelector(selector);
const $$ = selector => [...window.document.querySelectorAll(selector)];
const wait = ms => new Promise(done => setTimeout(done, ms));
const button = (text, root = "") => $$(`${root} button`).find(e => (e.getAttribute("aria-label") ?? e.textContent) === text);
const css = () => $("style").textContent;
const saved = () => JSON.parse(window.localStorage.getItem(storageKey));
async function click(element) {
  for (const type of ["pointerdown", "mousedown", "pointerup", "mouseup"]) element.dispatchEvent(new window.MouseEvent(type, { bubbles: true, cancelable: true, button: 0 }));
  element.click();
  await wait(30);
}
async function type(element, value, blur = false) {
  const proto = { SELECT: window.HTMLSelectElement, TEXTAREA: window.HTMLTextAreaElement }[element.tagName] ?? window.HTMLInputElement;
  if (blur) element.focus();
  Object.getOwnPropertyDescriptor(proto.prototype, "value").set.call(element, value);
  element.dispatchEvent(new window.Event(element.tagName === "SELECT" ? "change" : "input", { bubbles: true }));
  await wait(20);
  if (blur) { element.blur(); await wait(20); }
}
async function open(page, stored) {
  window?.close();
  const virtualConsole = new VirtualConsole();
  virtualConsole.on("jsdomError", error => { if (!/Could not parse CSS|Not implemented/.test(error.message)) errors.push(error.message); });
  for (const level of ["error", "warn"]) virtualConsole.on(level, (...args) => errors.push(args.join(" ").slice(0, 300)));
  ({ window } = new JSDOM('<!doctype html><body><div id="root"></div></body>', { url: "http://localhost/", runScripts: "outside-only", pretendToBeVisual: true, virtualConsole }));
  window.ResizeObserver = window.IntersectionObserver = class { observe() {} unobserve() {} disconnect() {} };
  window.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
  window.PointerEvent ??= window.MouseEvent;
  window.scrollTo = window.Element.prototype.scrollIntoView = window.Element.prototype.scrollTo = () => {};
  window.Element.prototype.getAnimations = () => [];
  window.structuredClone = value => window.JSON.parse(JSON.stringify(value));
  window.navigator.clipboard = { writeText: async text => { clipboard = text; } };
  if (stored) window.localStorage.setItem(storageKey, JSON.stringify(stored));
  window.eval(script);
  window.start(page, sources);
  await wait(300);
}

before(async () => {
  const link = { name: "next-link", setup(b) {
    b.onResolve({ filter: /^next\/link$/ }, () => ({ path: "link", namespace: "stub" }));
    b.onLoad({ filter: /.*/, namespace: "stub" }, () => ({ resolveDir: here, loader: "jsx", contents: 'import * as React from "react"; export default props => <a {...props} />;' }));
  } };
  const result = await build({
    stdin: { resolveDir: here, loader: "tsx", contents: `import { createRoot } from "react-dom/client"; import { Landing } from "./landing"; import { TokenStudio } from "./studio";
      window.start = (page, sources) => createRoot(document.getElementById("root")).render(page === "landing" ? <Landing fontClassName="" /> : <TokenStudio sources={sources} fontClassName="" />);` },
    bundle: true, write: false, outdir: here, format: "iife", jsx: "automatic", define: { "process.env.NODE_ENV": '"development"' }, plugins: [link], logLevel: "error",
  });
  script = result.outputFiles.find(({ path }) => path.endsWith(".js")).text;
});
after(() => window?.close());

test("landing: changes the brand color, saves it and links to the studio", async () => {
  await open("landing");
  assert.equal($("h1").textContent, "Design tokens for Base UI");
  assert.equal(window.localStorage.length, 0, "a visit alone writes nothing");
  await click($('[aria-label="Use #2563eb"]'));
  assert.equal($("#brand").value, "#2563eb");
  await type($('[aria-label="Brand color hex"]'), "0f8a6d", true);
  assert.equal(saved().design.foundation.color.source, "#0f8a6d");
  await type($('[aria-label="Brand color hex"]'), "nope", true);
  assert.equal($('[aria-label="Brand color hex"]').value, "#0f8a6d", "an invalid color is dropped");
  await click($('[aria-label="Table: open in the studio"]'));
  assert.equal(saved().sel, "table");
  assert.deepEqual(errors.splice(0), []);
});

test("studio: every variant of every component renders in light and dark", async () => {
  await open("studio");
  assert.equal($$("header input").length, 1, "the top bar has only the color picker");
  await click(button("Both"));
  for (const { id, name } of list) {
    await click(button(name, "nav"));
    const expected = names(id);
    assert.deepEqual($$("[data-variant-name]").map(e => e.dataset.variantName), [...expected, ...expected], id);
    assert.ok(!window.document.body.textContent.includes("This example failed to render."), id);
  }
  assert.deepEqual(errors.splice(0), []);
});

test("studio: token edits reach the CSS, and undo, redo and reset work", async () => {
  await open("studio");
  assert.match(css(), /--bui-button-height: 40px/);
  for (const value of ["44", "45", "46"]) await type($("#t-height"), value);
  assert.match(css(), /--bui-button-height: 46px/);
  await click(button("Undo"));
  assert.match(css(), /--bui-button-height: 40px/, "a run of changes to one token is one undo step");
  await click(button("Redo"));
  assert.match(css(), /--bui-button-height: 46px/);
  await type($("#t-height"), "999");
  assert.match(css(), /--bui-button-height: 46px/, "out-of-range values wait");
  await type($("#t-shadow"), "custom");
  await type($("#t-shadow-blur"), "33");
  assert.match(css(), /--bui-button-shadow: 0px 1px 33px 0px/);
  await type($("#t-fontFamily"), "custom");
  await type($('[aria-label="fontFamily names"]'), "Inter, sans-serif", true);
  assert.match(css(), /--bui-button-font-family: "Inter", sans-serif/);
  await click($('[aria-label="height: Back to default"]'));
  assert.match(css(), /--bui-button-height: 40px/);
  await click(button("Reset Button"));
  assert.deepEqual(saved().design.components, {});
  await click(button("Dark"));
  await click(button("Color", "nav"));
  await type($("#c-primary"), "#abc", true);
  assert.deepEqual(saved().design.foundation.color.overrides, { light: {}, dark: { primary: "#aabbcc" } });
  assert.deepEqual(errors.splice(0), []);
});

test("studio: popups open with the mode of the preview they belong to", async () => {
  await open("studio", { design: { foundation: undefined }, sel: "menu" });
  await click(button("Both"));
  await click(button("Menu", "nav"));
  for (const mode of ["dark", "light"]) {
    const trigger = $(`[data-bui-mode="${mode}"] [data-variant-name="Default"] button`);
    trigger.focus();
    await click(trigger);
    await wait(100);
    assert.ok($("body > [data-base-ui-portal] .bui-menu-popup"), "the popup is portaled to body");
    assert.equal(window.document.body.dataset.buiMode, mode);
    await click(trigger);
    await wait(100);
  }
  errors.length = 0;
});

test("studio: a design saved with the smaller catalog loads, and only a full one gains the new components", async () => {
  const added = groups.at(-1)[1].filter(id => id !== "table"), old = list.map(({ id }) => id).filter(id => !added.includes(id)), design = include => ({ foundation: create().foundation, components: { button: { height: 44 } }, include });
  for (const [include, expected] of [[old, list.length], [["button", "table"], 2]]) {
    await open("studio", { design: design(include), sel: "table", catalog: old.length });
    assert.match(css(), /--bui-button-height: 44px/);
    await click(button("Card", "nav"));
    assert.equal(saved().design.include.length, expected);
  }
  assert.deepEqual(errors.splice(0), []);
});

test("export: files, design code and component ticks", async () => {
  await open("studio");
  await click($$("header button").find(e => e.textContent === "Export"));
  assert.equal($("pre").textContent, files(saved()?.design ?? (await import("./core.ts")).create()).css);
  await click(button("TSX"));
  assert.equal($("pre").textContent, sources.button);
  await click(button("Copy design code"));
  const code = clipboard;
  assert.match(code, /^bui1_/);
  await click(button("Clear all"));
  assert.deepEqual(saved().design.include, []);
  await type($("textarea"), code);
  await click(button("Load"));
  assert.equal(saved().design.include.length, list.length);
  await type($("textarea"), "broken");
  await click(button("Load"));
  assert.match($('[role="status"]').textContent, /Could not load this/);
  assert.deepEqual(errors.splice(0), []);
});
