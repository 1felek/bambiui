/* Runs the real landing and studio in jsdom: behavior and output, not appearance. */
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { after, before, test } from "node:test";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { JSDOM, VirtualConsole } from "jsdom";
import { lowContrast } from "../../cli/mcp.ts";
import { create, decode, encode, files, groups, list } from "./core.ts";
import { closure } from "./sources.ts";
import { largest, spacious } from "./fixtures/largest.mjs";
import { starters } from "./starters.ts";
import { recoveryKey, startersKey, storageKey, systemKey, viewKey } from "./store.ts";

const here = fileURLToPath(new URL("./", import.meta.url));
const folder = new URL("./components/", import.meta.url);
/** The texts that the studio page hands to the TSX output, by their path below components/. The browser smoke compares the built page with the folder. */
const sources = Object.fromEntries(readdirSync(folder, { recursive: true }).map(path => path.replaceAll("\\", "/")).filter(path => /\.tsx?$/.test(path)).map(path => [path, readFileSync(new URL(path, folder), "utf8")]));
const names = id => [...sources[`examples/${id}.tsx`].matchAll(/^export (?:const|function) (\w+)/gm)].map(match => match[1]);
const errors = [];
const starterNames = starters.map(({ name }) => name);
let script, window, clipboard;
const $ = selector => window.document.querySelector(selector);
const $$ = selector => [...window.document.querySelectorAll(selector)];
const wait = ms => new Promise(done => setTimeout(done, ms));
/** Timers and frames the page has planned for the next 100 ms. React and Base UI work in these; notes and toasts that go away by themselves come later. */
const planned = new Map();
function watch(window) {
  planned.clear();
  for (const [plan, cancel] of [["setTimeout", "clearTimeout"], ["requestAnimationFrame", "cancelAnimationFrame"]]) {
    const start = window[plan].bind(window), stop = window[cancel].bind(window);
    window[plan] = (run, delay = 0, ...args) => {
      const id = start((...given) => { planned.delete(plan + id); run(...given); }, delay, ...args);
      if (delay <= 100) planned.set(plan + id, run);
      return id;
    };
    window[cancel] = id => { planned.delete(plan + id); stop(id); };
  }
}
/** Waits for a condition, however slow the machine is. The bound only ends a run that would never end. */
async function until(met, what) {
  for (const end = Date.now() + 20_000; !met(); await wait(1)) assert.ok(Date.now() < end, `waited 20 s for ${what}`);
}
/** Nothing is planned any more, so what the page shows is final, and what did not happen will not. */
async function settled() {
  await new Promise(setImmediate); // promises first: they can plan more
  await until(() => !planned.size, "the page to finish its work");
}
const button = (text, root = "") => $$(`${root} button`).find(e => (e.getAttribute("aria-label") ?? e.textContent) === text);
/** The studio's own style element: Base UI adds some of its own to the head. */
const css = () => $$("style").find(e => e.textContent.includes("--bui-color-background:")).textContent;
const read = key => JSON.parse(window.localStorage.getItem(key));
const stored = () => Object.fromEntries(Object.entries({ ...window.localStorage }).filter(([key]) => key.startsWith(systemKey)).map(([key, text]) => [JSON.parse(text).name, { ...JSON.parse(text), key }]));
/** The view and the open system, as saved. */
const saved = () => { const view = read(viewKey); return { ...view, design: read(systemKey + (view?.active ?? "first"))?.design }; };
async function click(element) {
  for (const type of ["pointerdown", "mousedown", "pointerup", "mouseup"]) element.dispatchEvent(new window.MouseEvent(type, { bubbles: true, cancelable: true, button: 0 }));
  element.click();
  await settled();
}
async function type(element, value, blur = false) {
  const proto = { SELECT: window.HTMLSelectElement, TEXTAREA: window.HTMLTextAreaElement }[element.tagName] ?? window.HTMLInputElement;
  if (blur) element.focus();
  Object.getOwnPropertyDescriptor(proto.prototype, "value").set.call(element, value);
  element.dispatchEvent(new window.Event(element.tagName === "SELECT" ? "change" : "input", { bubbles: true }));
  await settled();
  if (blur) { element.blur(); await settled(); }
}
/** `prepare` runs before the page does. */
async function open(page, storage = {}, userAgent, prepare) {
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
  window.HTMLElement.prototype.hidePopover ??= () => {};
  window.structuredClone = value => window.JSON.parse(JSON.stringify(value));
  window.navigator.clipboard = { writeText: async text => { clipboard = text; } };
  for (const [key, value] of Object.entries(storage)) window.localStorage.setItem(key, typeof value === "string" ? value : JSON.stringify(value));
  if (userAgent) Object.defineProperty(window.navigator, "userAgent", { value: userAgent });
  watch(window);
  prepare?.();
  window.eval(script);
  window.start(page, sources);
  await until(() => $("#root").hasChildNodes(), "the page to appear");
  await settled();
}

before(async () => {
  const link = { name: "next", setup(b) {
    b.onResolve({ filter: /^next\/link$/ }, () => ({ path: "link", namespace: "stub" }));
    b.onResolve({ filter: /^next\/font\/local$/ }, () => ({ path: "font", namespace: "stub" }));
    b.onLoad({ filter: /^font$/, namespace: "stub" }, () => ({ contents: 'export default () => ({ variable: "" });' }));
    b.onLoad({ filter: /^link$/, namespace: "stub" }, () => ({ resolveDir: here, loader: "jsx", contents: 'import * as React from "react"; export default props => <a {...props} />;' }));
  } };
  const result = await build({
    stdin: { resolveDir: here, loader: "tsx", contents: `import { createRoot } from "react-dom/client"; import { Landing } from "./landing"; import { TokenStudio } from "./studio"; import { Docs } from "./docs";
      window.start = (page, sources, root = "root") => createRoot(document.getElementById(root)).render(page === "landing" ? <Landing fontClassName="" /> : page === "docs" ? <Docs fontClassName="" /> : <TokenStudio sources={sources} fontClassName="" />);` },
    bundle: true, write: false, outdir: here, format: "iife", jsx: "automatic", define: { "process.env.NODE_ENV": '"development"' }, plugins: [link], logLevel: "error",
  });
  script = result.outputFiles.find(({ path }) => path.endsWith(".js")).text;
});
after(() => window?.close());

test("landing: a brand color is only tried out until the studio opens", async () => {
  await open("landing");
  assert.equal($("h1").textContent, "Design systems for Base UI");
  await click($('[aria-label="Use #2563eb"]'));
  assert.equal(await source(), "#2563eb");
  await type($('[aria-label="Brand color hex"]'), "0f8a6d", true);
  assert.equal(await source(), "#0f8a6d");
  await type($('[aria-label="Brand color hex"]'), "nope", true);
  assert.equal($('[aria-label="Brand color hex"]').value, "#0f8a6d", "an invalid color is dropped");
  await click(button("Copy Claude Code command"));
  assert.equal(clipboard, "claude mcp add bambiui -- npx -y bambiui@latest mcp");
  assert.deepEqual(Object.keys({ ...window.localStorage }), [], "trying writes nothing");
  await click($('[aria-label="Table: open in the studio"]'));
  assert.equal(saved().sel, "table");
  assert.deepEqual(Object.keys(stored()), ["Fawn copy"]);
  await reload("studio");
  assert.equal(trigger().textContent, "Fawn copy");
  assert.equal(await source(), "#0f8a6d");
  assert.deepEqual(errors.splice(0), []);
});

test("landing: offers only the starters and leaves the reader's own systems alone", async () => {
  const design = create(), key = `${systemKey}mine`, buttons = () => $$("[aria-labelledby=systems] button"), pressed = () => buttons().filter(e => e.getAttribute("aria-pressed") === "true").map(e => e.textContent);
  design.foundation.color.source = "#111111";
  const mine = { [key]: JSON.stringify({ name: "Mine", created: 1, design, catalog: list.length }), [viewKey]: { active: "mine", sel: "table" } };
  await open("landing", mine);
  assert.deepEqual(buttons().map(e => e.textContent), starterNames);
  assert.deepEqual(pressed(), ["Fawn"]);
  assert.equal(await source(), create().foundation.color.source);
  await click($$("a").find(e => e.textContent === "Open the studio"));
  await reload("studio");
  assert.equal(trigger().textContent, "Mine", "without a pick the studio opens where it was");
  assert.equal($("nav [aria-current]").textContent, "Table");
  await reload("landing");
  await click($('[aria-label="Use #2563eb"]'));
  await click(button("Flint", "[aria-labelledby=systems]"));
  assert.deepEqual(pressed(), ["Flint"]);
  assert.match(css(), /--bui-button-height: 32px/);
  assert.equal(await source(), starters[2].design().foundation.color.source, "another starter comes with its own color");
  await click($$("a").find(e => e.textContent === "Open the studio"));
  await reload("studio");
  assert.equal(trigger().textContent, "Flint", "a pick alone makes no copy");
  assert.deepEqual(Object.keys(stored()), ["Mine"]);
  assert.equal(window.localStorage.getItem(key), mine[key]);
  assert.deepEqual(errors.splice(0), []);
});

test("landing: one pick makes at most one system, however many links take it to the studio", async () => {
  await open("landing");
  const go = () => $$("a").find(e => e.textContent === "Open the studio"), sample = name => $(`[aria-label="${name}: open in the studio"]`);
  const press = async (link, init) => { link.dispatchEvent(new window.MouseEvent(init.button ? "auxclick" : "click", { bubbles: true, cancelable: true, ...init })); await settled(); };
  const copies = () => Object.entries(stored()).map(([name, { design }]) => [name, design.foundation.color.source]);
  await click($('[aria-label="Use #2563eb"]'));
  for (const link of [go(), go(), sample("Table"), sample("Tabs")]) await press(link, { metaKey: true });
  await press(go(), { ctrlKey: true });
  await press(go(), { button: 1 });
  assert.deepEqual(copies(), [["Fawn copy", "#2563eb"]]);
  assert.equal(saved().sel, "tabs", "each link still opens its component");
  await click($('[aria-label="Use #2563eb"]'));
  await press(go(), { metaKey: true });
  assert.equal(copies().length, 1, "the same choice again is no new pick");

  // Edited in the tab that opened: it opens as it is there.
  const { key, ...record } = stored()["Fawn copy"];
  record.design.foundation.color.source = "#123456";
  await otherTab(key, JSON.stringify(record));
  await press(go(), { metaKey: true });
  assert.deepEqual(copies(), [["Fawn copy", "#123456"]]);

  await click($('[aria-label="Use #7a3cc8"]'));
  for (const link of [go(), sample("Table")]) await press(link, { metaKey: true });
  assert.deepEqual(copies(), [["Fawn copy", "#123456"], ["Fawn copy 2", "#7a3cc8"]], "a new pick is a new system");
  await otherTab(stored()["Fawn copy 2"].key, null);
  await press(go(), { metaKey: true });
  assert.equal(copies().length, 1, "one that was deleted does not come back");
  assert.deepEqual(errors.splice(0), []);
});

test("studio: every variant of every component renders in light and dark", async () => {
  await open("studio");
  assert.equal($$("header input").length, 0, "the brand color is under Foundations, Color");
  await click(button("Both"));
  for (const { id, name } of list) {
    await click(button(name, "nav"));
    const expected = names(id);
    assert.deepEqual($$("[data-variant-name]").map(e => e.dataset.variantName), [...expected, ...expected], id);
    assert.ok(!window.document.body.textContent.includes("This example failed to render."), id);
  }
  assert.deepEqual(errors.splice(0), []);
});

/** An accessible name, as far as the examples give one: other elements, a label of its own, or a caption. */
const labelOf = e => e?.getAttribute("aria-label") ?? e?.textContent ?? "";
const nameOf = e => (e.getAttribute("aria-labelledby")?.split(" ").map(id => labelOf(window.document.getElementById(id))).join(" ") ?? e.getAttribute("aria-label") ?? e.caption?.textContent ?? "").trim();
const repeated = values => values.filter((value, i) => values.indexOf(value) !== i);

test("examples: every dialog, list, tab list, menu and table has a name, open or not, and no id is used twice", async t => {
  await open("studio");
  for (const { id, name } of list) await t.test(id, async () => {
    await click(button(name, "nav"));
    const found = new Set(), check = where => {
      assert.deepEqual(repeated($$("[id]").map(e => e.id)), [], `${where}: repeated ids`);
      for (const e of $$("[role=dialog], [role=alertdialog], [role=tablist], [role=listbox], [role=menu], [role=radiogroup], table")) {
        found.add(e.getAttribute("role") ?? "table");
        assert.ok(nameOf(e), `${where}: ${e.getAttribute("role") ?? "table"} without a name`);
      }
      for (const group of $$("[role=radiogroup]")) assert.deepEqual(repeated([...group.querySelectorAll("[role=radio]")].map(nameOf)), [], `${where}: repeated radio names`);
    };
    check("closed");
    for (const variant of $$("[data-variant-name]")) for (const opener of variant.querySelectorAll(id === "toast" ? "button" : "[aria-haspopup], [role=combobox]")) {
      if (opener.disabled || opener.getAttribute("aria-disabled") === "true") continue;
      opener.focus();
      await click(opener);
      if (opener.tagName === "INPUT") opener.dispatchEvent(new window.KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true, cancelable: true }));
      await settled();
      check(variant.dataset.variantName);
      window.document.activeElement.dispatchEvent(new window.KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
      await settled();
    }
    for (const area of $$(".bui-context-menu-area")) {
      const where = `${area.closest("[data-variant-name]").dataset.variantName}, right click`;
      area.dispatchEvent(new window.MouseEvent("contextmenu", { bubbles: true, cancelable: true, button: 2 }));
      await settled();
      assert.equal($$("[role=menu]").length, where.startsWith("Disabled") ? 0 : 1, where);
      check(where);
      window.document.activeElement.dispatchEvent(new window.KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
      await settled();
    }
    // Without these the loop could pass by opening nothing.
    const expected = { select: "listbox", combobox: "listbox", autocomplete: "listbox", dialog: "dialog", drawer: "dialog", popover: "dialog", "alert-dialog": "alertdialog", toast: "dialog", menu: "menu", "context-menu": "menu", table: "table", tabs: "tablist" }[id];
    if (expected) assert.ok(found.has(expected), `no ${expected} was seen`);
  });
  errors.length = 0;
});

test("examples: focus stays near when the control in use goes away or is disabled", async t => {
  const show = async (component, variant) => { await open("studio"); await click(button(component, "nav")); return text => button(text, `[data-variant-name="${variant}"]`); };
  const use = async element => { element.focus(); await click(element); };
  /** A disabled button keeps focus in jsdom but not in browsers. */
  const focused = () => { const e = window.document.activeElement; return e === window.document.body || e.disabled ? "nothing" : e.getAttribute("aria-label") ?? e.textContent; };
  await t.test("badge: the next one, the one before the last, and what replaces them", async () => {
    const find = await show("Badge", "Removable"), seen = [];
    for (const name of ["Remove Research", "Remove Hiring", "Remove Design", "Bring back tags"]) { await use(find(name)); seen.push(focused()); }
    assert.deepEqual(seen, ["Remove Hiring", "Remove Design", "Bring back tags", "Remove Design"]);
  });
  await t.test("alert: the content after it", async () => {
    const find = await show("Alert", "Dismissible"), alert = find("Dismiss").closest(".bui-alert");
    await use(find("Dismiss"));
    assert.ok(!alert.isConnected);
    assert.equal(focused(), "Three people have not answered yet.");
    await use(find("Show again"));
    assert.equal(focused(), "Three people have not answered yet.");
  });
  await t.test("input group: the send button, which does nothing while it is disabled", async () => {
    const find = await show("Input group", "WithTextarea"), text = $('[data-variant-name="WithTextarea"] textarea');
    await type(text, "Hello");
    await use(find("Send"));
    assert.equal(text.value, "");
    assert.equal(focused(), "Send");
    assert.equal(find("Send").getAttribute("aria-disabled"), "true");
  });
  for (const [component, variant, next] of [["Pagination", "RowsPerPage", "Next page"], ["Table", "Pagination", "Next"]]) await t.test(`${component}: the step on the last page`, async () => {
    const find = await show(component, variant), status = () => $(`[data-variant-name="${variant}"]`).textContent;
    for (let i = 0; i < 9; i++) await use(find(next));
    assert.equal(focused(), next);
    const last = status();
    await use(find(next));
    assert.equal(status(), last, "it stays on the last page");
  });
  for (const [variant, opener, name] of [["StaysUntilClosed", "Stays open", "Dismiss"], ["WithAction", "With action", "Undo"]]) await t.test(`toast: where it came from, after ${name}`, async () => {
    await use((await show("Toast", variant))(opener));
    await use(button(name, ".bui-toast-viewport"));
    assert.equal($$(".bui-toast-viewport .bui-toast").length, 0);
    assert.equal(focused(), opener);
  });
  // `click()` on a button without focus stands in for a toast that times out.
  const dismiss = () => button("Dismiss", ".bui-toast-viewport"), left = () => $$(".bui-toast-viewport .bui-toast").length;
  await t.test("toast: one that closes later takes no focus from a field", async () => {
    // A mouse: no visible focus, so Base UI does not move it to the next toast. It assumes a keyboard when it knows it is in jsdom.
    await open("studio", {}, "Chrome");
    const { matches } = window.Element.prototype;
    window.Element.prototype.matches = function (selector) { return selector !== ":focus-visible" && matches.call(this, selector); };
    await click(button("Toast", "nav"));
    const opener = button("Stays open"), field = $("input");
    await use(opener);
    await use(opener);
    await use(dismiss());
    assert.equal(left(), 1);
    field.focus();
    dismiss().click();
    await settled();
    assert.equal(left(), 0);
    assert.ok(window.document.activeElement === field, `focus went to ${focused()}`);
  });
  await t.test("toast: a new one takes no focus from the one in use", async () => {
    const find = await show("Toast", "StaysUntilClosed");
    await use(find("Stays open"));
    const used = dismiss();
    used.focus();
    find("Stays open").click();
    await settled();
    assert.equal(left(), 2);
    assert.ok(window.document.activeElement === used, `focus went to ${focused()}`);
  });
  for (const [title, leave, expected] of [
    ["stays away after it went elsewhere", () => { $("input").focus(); $("input").blur(); }, "nothing"],
    ["returns after a switch to another window and back", () => window.document.activeElement.dispatchEvent(new window.FocusEvent("focusout", { bubbles: true })), "Stays open"],
  ]) await t.test(`toast: focus ${title}`, async () => {
    await use((await show("Toast", "StaysUntilClosed"))("Stays open"));
    dismiss().focus();
    leave();
    dismiss().click();
    await settled();
    assert.equal(left(), 0);
    assert.equal(focused(), expected);
  });
  errors.length = 0;
});

test("studio: token edits reach the CSS, and undo, redo and reset work", async () => {
  await open("studio");
  assert.match(css(), /--bui-button-height: 40px/);
  const heights = (...values) => values.map(value => () => type($("#t-height"), value));
  await edits(799, ...heights("44", "45", "46"));
  assert.match(css(), /--bui-button-height: 46px/);
  await click(button("Undo"));
  assert.match(css(), /--bui-button-height: 40px/, "a run of changes to one token is one undo step");
  await click(button("Redo"));
  assert.match(css(), /--bui-button-height: 46px/);
  await edits(800, ...heights("47", "48"));
  for (const height of [47, 46]) { await click(button("Undo")); assert.match(css(), new RegExp(`--bui-button-height: ${height}px`), "after a pause, a change is an undo step of its own"); }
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

test("studio: search narrows the list by name or group, Enter opens the first and Escape clears", async () => {
  await open("studio");
  const nav = 'nav[aria-label="Foundations and components"]', input = $(`${nav} input`), names = () => $$(`${nav} button`).map(e => e.textContent);
  const press = async (key, more) => { input.dispatchEvent(new window.KeyboardEvent("keydown", { key, bubbles: true, ...more })); await settled(); };
  const all = names();
  assert.equal(all.length, list.length + 4);
  for (const text of [" CHECK", "checkbox-group"]) {
    await type(input, text);
    assert.ok(names().includes("Checkbox group") && names().every(name => /check/i.test(name)), text);
  }
  await type(input, "overlays");
  assert.equal(names().length, groups.find(([name]) => name === "Overlays")[1].length, "a group's name lists the group");
  await type(input, "bad");
  assert.equal($("main h2:not(nav h2)").textContent, "Button", "typing opens nothing");
  await press("Enter");
  assert.equal(saved().sel, "badge");
  await type(input, "zzz");
  assert.deepEqual([names(), $(`${nav} [role=status]`).textContent], [[], "Nothing found"]);
  await press("Enter");
  assert.equal(saved().sel, "badge");
  await press("Escape");
  assert.deepEqual([names(), input.value], [all, ""]);

  await type($("#t-height"), "30");
  await press("z", { metaKey: true });
  assert.match(css(), /--bui-badge-height: 30px/, "undo while typing is for the text, not the design");
  assert.deepEqual(errors.splice(0), []);
});

test("studio: popups open with the mode of the preview they belong to", async () => {
  await open("studio", { [storageKey]: { design: { foundation: undefined }, sel: "menu" } });
  await click(button("Both"));
  await click(button("Menu", "nav"));
  for (const mode of ["dark", "light"]) {
    const trigger = $(`[data-bui-mode="${mode}"] [data-variant-name="Default"] button`);
    trigger.focus();
    await click(trigger);
    assert.ok($("body > [data-base-ui-portal] .bui-menu-popup"), "the popup is portaled to body");
    assert.equal(window.document.body.dataset.buiMode, mode);
    await click(trigger);
  }
  errors.length = 0;
});

test("studio: a design saved with the smaller catalog loads, and only a full one gains the new components", async () => {
  const added = groups.at(-1)[1].filter(id => id !== "table"), old = list.map(({ id }) => id).filter(id => !added.includes(id)), design = include => ({ foundation: create().foundation, components: { button: { height: 44 } }, include });
  for (const [include, expected] of [[old, list.length], [["button", "table"], 2]]) {
    await open("studio", { [storageKey]: { design: design(include), sel: "table", catalog: old.length } });
    assert.match(css(), /--bui-button-height: 44px/);
    await brand("#2563eb");
    assert.equal(saved().design.include.length, expected);
  }
  assert.deepEqual(errors.splice(0), []);
});

test("docs: the init command carries the saved design", async () => {
  const design = create();
  design.foundation.color.source = "#2563eb";
  await open("docs", { [storageKey]: { design } });
  await click(button("Copy init command"));
  assert.equal(clipboard, `npx bambiui init ${encode(design)}`);
  const config = JSON.parse($('[aria-label="MCP configuration"]').textContent).mcpServers.bambiui, command = [config.command, ...config.args].join(" ");
  assert.equal(command, "npx -y bambiui@latest mcp");
  for (const label of ["Claude Code command", "Codex command"]) assert.ok($(`[aria-label="${label}"]`).textContent.endsWith(`mcp add bambiui -- ${command}`), label);
  assert.ok($("#agent"), "the landing page and the export link here");
  assert.deepEqual(errors.splice(0), []);
});

test("docs: coverage, limits, storage, license and where to report problems", async () => {
  const count = groups.slice(0, -1).flatMap(([, ids]) => ids).length, beyond = groups.at(-1)[1].length, covered = `all ${count} families of Base UI 1.8`;
  await open("docs");
  const section = id => { let text = ""; for (let e = $(id).nextElementSibling; e && e.tagName !== "H2"; e = e.nextElementSibling) text += e.outerHTML; return text; };
  for (const part of [covered, `${beyond} basics`, "saved in this browser only"]) assert.ok(section("#limits").includes(part), part);
  assert.match(section("#license"), /cli\/LICENSE">MIT license/);
  assert.match(section("#help"), /href="https:\/\/github\.com\/1felek\/bambiui\/issues"[^]*security/);
  assert.match(section("#dark"), /turns dark with the system/);
  assert.match(section("#css"), /href="#tailwind"/);
  assert.match(section("#tailwind"), /outside a layer[^]*@layer base/);
  assert.match(section("#tailwind"), /@import "\.\/bambiui\.css" layer\(components\);/);
  await open("landing");
  assert.equal($("main").textContent.split(covered).length, 3, "in the introduction and in the list");
  assert.deepEqual(errors.splice(0), []);
});

test("docs: a component is added and imported, and an example comes on request", async () => {
  await open("docs");
  const section = id => { let text = ""; for (let e = $(id).nextElementSibling; e && e.tagName !== "H2"; e = e.nextElementSibling) text += `${e.textContent}\n`; return text; };
  for (const part of ["npx bambiui add button", 'import { Button } from "@/components/bui/button";', "--examples", "--overwrite"]) assert.ok(section("#component").includes(part), part);
  for (const part of ["npx bambiui@latest", "--overwrite", "--components", "has no layer"]) assert.ok(section("#upgrade").includes(part), part);
  assert.match(section("#manual"), /TSX tab[^]*every file listed under it[^]*beside the components/);
  assert.deepEqual(errors.splice(0), []);
});

test("docs: a long design code does not hold the page up", async () => {
  const long = decode(readFileSync(new URL("fixtures/0.5.0.code.txt", import.meta.url), "utf8").trim()), code = encode(long);
  assert.ok(code.length > 30_000 && !code.includes("-"), "one long word without a hyphen");
  // Every copy renders both commands again. A search that starts over at each letter takes half a second for them, a single pass nothing to speak of.
  const copy = async design => {
    await open("docs", { [storageKey]: { design } });
    const start = performance.now();
    await click(button("Copy init command"));
    return performance.now() - start;
  };
  const short = await copy(create()), more = await copy(long) - short;
  assert.equal($('[aria-label="init command"]').textContent, `npx bambiui init ${code}`);
  assert.ok(more < 200, `${Math.round(more)} ms more than for a short code`);
  assert.deepEqual(errors.splice(0), []);
});

test("export: the TSX output gives each component and its example as add writes them, with the files they need", async () => {
  const downloads = [];
  let blob;
  // A view saved before there were components: its TSX output is the component.
  await open("studio", { [viewKey]: { sel: "button", file: "tsx" } }, undefined, () => {
    window.URL.createObjectURL = given => { blob = given; return "blob:file"; };
    window.URL.revokeObjectURL = () => {};
    window.HTMLAnchorElement.prototype.click = function () { downloads.push([this.download, blob]); };
  });
  const downloaded = async () => {
    const [name, file] = downloads.pop();
    return [name, await new Promise(done => { const reader = new window.FileReader(); reader.onload = () => done(reader.result); reader.readAsText(file); })];
  };
  await click($$("header button").find(e => e.textContent === "Export"));
  assert.deepEqual([button("Component", "main").getAttribute("aria-pressed"), $("main pre").textContent], ["true", sources["button.tsx"]]);
  for (const { id, name } of list) {
    await type($('main select[aria-label="Component family"]'), id);
    for (const [part, path] of [["Component", `${id}.tsx`], ["Usage", `examples/${id}.tsx`]]) {
      await click(button(part, "main"));
      assert.equal($("main pre").textContent, sources[path], `${name}, ${part}`);
      await click(button("Copy", "main"));
      assert.equal(clipboard, sources[path], `${name}, ${part}: copies it`);
      await click(button("Download", "main"));
      assert.deepEqual(await downloaded(), [part === "Usage" ? `${id}.example.tsx` : `${id}.tsx`, sources[path]], `${name}, ${part}: downloads it`);
      const needed = $$('main ul[aria-labelledby="needed"] code').map(e => e.textContent);
      // With the file itself this is its closure, which is what `add` writes: cli.test.mjs holds it to that.
      assert.deepEqual(needed, closure(sources, [path]).filter(other => other !== path), `${name}, ${part}: the files it needs`);
      for (const other of needed) {
        await click(button(`Copy ${other}`, "main"));
        assert.equal(clipboard, sources[other], `${name}, ${part}: copies ${other}`);
        await click(button(`Download ${other}`, "main"));
        assert.deepEqual(await downloaded(), [other.split("/").pop(), sources[other]], `${name}, ${part}: downloads ${other}`);
      }
    }
  }
  assert.deepEqual([saved().file, saved().code, saved().tsx], ["tsx", "usage", list.at(-1).id]);
  await reload("studio");
  await click($$("header button").find(e => e.textContent === "Export"));
  assert.equal($("main pre").textContent, sources[`examples/${list.at(-1).id}.tsx`], "the choice is kept");
  assert.deepEqual(errors.splice(0), []);
});

test("export: files, design code and component ticks", async () => {
  await open("studio");
  await click($$("header button").find(e => e.textContent === "Export"));
  assert.equal($("main pre").textContent, files(create()).css);
  await click(button("TSX"));
  assert.equal($("main pre").textContent, sources["button.tsx"]);
  await click(button("Copy init command"));
  assert.match(clipboard, /^npx bambiui@latest init bui1_[\w-]+$/);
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
  assert.match($('main [role="status"]').textContent, /Could not load this/);
  assert.deepEqual(errors.splice(0), []);
});

test("copying: when the clipboard refuses or is missing, the text is there, selected and named", async () => {
  const uncaught = [], byHand = () => $$("textarea[readonly]"), active = () => window.document.activeElement;
  const refuse = { rejected: () => { window.navigator.clipboard = { writeText: async () => { throw new Error("denied"); } }; }, missing: () => { window.navigator.clipboard = undefined; } };
  const onRejection = reason => uncaught.push(String(reason));
  process.on("unhandledRejection", onRejection);
  try {
    for (const [how, fail] of Object.entries(refuse)) {
      const press = async element => { element.focus(); await click(element); }; // as a browser does
      /** Presses a copy button and gives the field with the text, once with a working clipboard to know what the text is. */
      const check = async (opener, what) => {
        const allow = { writeText: async text => { clipboard = text; } };
        window.navigator.clipboard = allow;
        await press(opener());
        const text = clipboard;
        assert.equal(byHand().length, 0, `${what}: no field when copying works`);
        fail();
        for (const time of ["first", "second"]) {
          await press(opener());
          const [field, ...more] = byHand(), at = `${what}, ${how} clipboard, ${time} time`;
          assert.ok(field && !more.length, `${at}: one field`);
          assert.equal(field.value, text, at);
          assert.deepEqual([active() === field, field.selectionStart, field.selectionEnd], [true, 0, text.length], `${at}: focused and selected`);
          assert.match(field.labels[0].textContent, /Copy failed.*Ctrl\+C/, at);
          field.setSelectionRange(0, 0);
        }
      };
      await open("studio");
      const close = async opener => { await click(button("Close", '[aria-label="Text to copy"]')); assert.deepEqual([byHand().length, active() === opener()], [0, true], "Close goes back to the button"); };
      await click(button("Color", "nav"));
      const steps = $$("main [title*=': #']").map(e => e.getAttribute("aria-label"));
      assert.equal(steps.length, 84);
      for (const step of [steps[0], steps.at(-1)]) { await check(() => button(step), step); await close(() => button(step)); }
      $("#agent-help").removeAttribute("popover"); // jsdom can't open one, and nothing in a closed one takes the focus
      const guide = [["Claude Code", "Claude Code command"], ["Cursor", "MCP configuration"], ["Codex", "Codex command"], ["VS Code", "MCP configuration"]];
      for (const [agent, label] of guide) { await click(button(agent, "#agent-help")); await check(() => button(`Copy ${label}`), `${agent} guide`); }
      assert.equal(byHand().length, 1);
      await click(button("Claude Code", "#agent-help"));
      assert.equal(byHand().length, 0, "another command has not failed");
      await click(button("Export", "header"));
      for (const name of ["Copy init command", "Copy design code"]) { await check(() => button(name, "main"), name); await close(() => button(name, "main")); }
      for (const output of $$('[aria-label="Output files"] button').map(e => e.textContent)) {
        await click(button(output, "main"));
        await check(() => button("Copy", "main"), output);
        byHand()[0].dispatchEvent(new window.KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
        await settled();
        assert.deepEqual([byHand().length, active() === button("Copy", "main")], [0, true], "Escape closes it and goes back");
      }
      for (const page of ["landing", "docs"]) {
        await open(page);
        const names = $$("button").map(e => e.getAttribute("aria-label") ?? "").filter(name => name.startsWith("Copy "));
        assert.equal(names.length, page === "docs" ? 17 : 1);
        for (const name of names) { await check(() => button(name), `${page}: ${name}`); window.navigator.clipboard = { writeText: async () => {} }; await click(button(name)); assert.equal(byHand().length, 0, "it goes when copying works again"); }
      }
    }
    await new Promise(setImmediate);
    assert.deepEqual(uncaught, []);
    assert.deepEqual(errors.splice(0), []);
  } finally { process.off("unhandledRejection", onRejection); }
});

const reload = page => open(page, { ...window.localStorage });
const trigger = () => $("header button[aria-expanded]");
const openPanel = async () => { if (trigger().getAttribute("aria-expanded") !== "true") await click(trigger()); };
const systemNames = () => $$("header ul button").map(e => e.textContent);
/** Runs with the brand color's input, which is under Foundations, Color, then goes back to where the test was. */
async function atBrand(run) {
  if ($("#brand")) return run($("#brand")); // already open, or the landing page
  const exporting = !$("nav button");
  if (exporting) await click(button("Design", "header"));
  const before = $("nav [aria-current]").textContent;
  if (before !== "Color") await click(button("Color", "nav"));
  const result = await run($("#brand"));
  if (before !== "Color") await click(button(before, "nav"));
  if (exporting) await click(button("Export", "header"));
  return result;
}
const source = () => atBrand(input => input.value);
/** Edits one after the other, `gap` ms apart by the page's own clock: how fast the machine is must not decide what is one undo step. */
const edits = async (gap, ...steps) => {
  const { now } = window.Date, start = now();
  try { for (const [i, step] of steps.entries()) { window.Date.now = () => start + i * gap; await step(); } } finally { window.Date.now = now; }
};
const brand = color => atBrand(input => type(input, color));
async function choose(name) { await openPanel(); await click(button(name, "header ul")); }
async function make(name, from = "New") { await openPanel(); await click(button(from, "header")); await type($("#system-name"), name, true); }
/** What another tab does: change storage, then this tab hears about it unless `silent`. */
function otherTab(key, value, silent = false) {
  if (value === null) window.localStorage.removeItem(key); else window.localStorage.setItem(key, value);
  if (!silent) window.dispatchEvent(new window.StorageEvent("storage", { key, newValue: value }));
  return settled();
}

test("systems: the design saved before there were several becomes the reader's own", async () => {
  const design = create();
  design.foundation.color.source = "#2563eb";
  design.include = ["button"];
  const old = JSON.stringify({ design, sel: "table", mode: "dark", catalog: list.length });
  await open("studio", { [storageKey]: old });
  assert.equal(await source(), "#2563eb");
  assert.equal($("nav [aria-current]").textContent, "Table");
  await make("Second");
  assert.equal(await source(), create().foundation.color.source, "a new system starts from the defaults");
  await reload("studio");
  await choose("My design");
  assert.equal(await source(), "#2563eb");
  assert.deepEqual(saved().design.include, ["button"]);
  await brand("#111111");
  assert.equal(window.localStorage.getItem(storageKey), old, "the old record is never written");
  await openPanel();
  window.confirm = () => true;
  await click(button("Delete", "header"));
  await reload("studio");
  await openPanel();
  assert.deepEqual(systemNames(), [...starterNames, "Second"], "a deleted first system does not come back from the old record");
  assert.deepEqual(errors.splice(0), []);
});

test("systems: a full include list grows with the catalog, a chosen one does not", async () => {
  const include = list.slice(1).map(({ id }) => id), record = (name, catalog) => ({ name, created: 1, design: { ...create(), include }, catalog });
  await open("studio", { [`${systemKey}all`]: record("All", include.length), [`${systemKey}some`]: record("Some", list.length) });
  await choose("All");
  await brand("#111111");
  await choose("Some");
  await brand("#111111");
  assert.equal(stored().All.design.include.length, list.length);
  assert.deepEqual(stored().Some.design.include, include);
});

test("systems: create, rename, duplicate, switch, delete, and all of it after a reload", async () => {
  await open("studio");
  assert.equal(trigger().getAttribute("aria-label"), "Design system: Fawn");
  await brand("#111111");
  await openPanel();
  await click(button("New", "header"));
  assert.equal(window.document.activeElement.id, "system-name", "a new system can be named right away");
  assert.deepEqual(systemNames(), [...starterNames, "Fawn copy", "Birch"]);
  await type($("#system-name"), "Acme", true);
  await type($("#system-name"), "  ", true);
  assert.equal($("#system-name").value, "Acme", "an empty name is dropped");
  await brand("#222222");
  await make("Acme dark", "Duplicate");
  assert.equal(await source(), "#222222");
  await brand("#333333");
  await choose("Acme");
  assert.equal($("#system-name"), null, "switching closes the panel");
  assert.equal(window.document.activeElement, trigger());
  assert.equal(await source(), "#222222");
  await click(button("Reset all"));
  await reload("studio");
  assert.equal(trigger().textContent, "Acme", "a reload stays on the open system");
  assert.equal(await source(), create().foundation.color.source);
  await choose("Acme dark");
  assert.equal(await source(), "#333333", "reset leaves other systems alone");
  await openPanel();
  window.confirm = () => false;
  await click(button("Delete", "header"));
  assert.equal(Object.keys(stored()).length, 3, "nothing goes without a confirmation");
  window.confirm = () => true;
  await click(button("Delete", "header"));
  assert.equal(trigger().textContent, "Acme");
  assert.equal(stored()["Fawn copy"].design.foundation.color.source, "#111111");
  assert.deepEqual(errors.splice(0), []);
});

test("systems: renaming to a taken name adds a number, and to its own name changes nothing", async () => {
  await open("studio");
  const rename = async name => { await openPanel(); await type($("#system-name"), name, true); return trigger().textContent; };
  await make("Acme");
  await make("Other");
  assert.equal(await rename("Acme"), "Acme 2");
  assert.equal($("#system-name").value, "Acme 2", "the field shows the name it got");
  assert.equal(await rename("Fawn"), "Fawn 2", "the names of the starters are taken too");
  assert.equal(await rename("Acme"), "Acme 2");
  const before = { ...window.localStorage }, writes = [], { setItem } = window.Storage.prototype;
  window.Storage.prototype.setItem = function (...args) { writes.push(args[0]); setItem.apply(this, args); };
  for (const name of ["Acme 2", " Acme 2 ", "Acme"]) assert.equal(await rename(name), "Acme 2", name);
  assert.deepEqual([{ ...window.localStorage }, writes], [before, []], "nothing is written");
  assert.deepEqual(Object.keys(stored()).sort(), ["Acme", "Acme 2"]);
  assert.deepEqual(errors.splice(0), []);
});

test("systems: Escape drops an unfinished name, Enter keeps it", async () => {
  await open("studio");
  const key = name => { $("#system-name").dispatchEvent(new window.KeyboardEvent("keydown", { key: name, bubbles: true })); return settled(); };
  await make("Draft");
  $("#system-name").focus();
  await type($("#system-name"), "Nope");
  await key("Escape");
  assert.equal($("#system-name"), null);
  assert.equal(trigger().textContent, "Draft");
  await openPanel();
  $("#system-name").focus();
  await type($("#system-name"), "Yes");
  await key("Enter");
  assert.equal(trigger().textContent, "Yes");
  assert.equal(window.document.activeElement, trigger());
  await openPanel();
  $("#system-name").focus();
  await type($("#system-name"), " ");
  await key("Enter");
  assert.match($("header [role=alert]")?.textContent ?? "", /can't be empty/, "an empty name keeps the menu open and says why");
  assert.deepEqual(errors.splice(0), []);
});

test("systems: undo and redo stay inside one system", async () => {
  await open("studio");
  await brand("#111111");
  await make("Second");
  assert.ok(button("Undo").disabled && button("Redo").disabled);
  await brand("#222222");
  await click(button("Undo"));
  assert.equal(await source(), create().foundation.color.source, "a quick change to the same token in the next system is its own step");
  await choose("Fawn copy");
  assert.ok(button("Redo").disabled);
  await click(button("Undo"));
  assert.equal(stored()["Fawn copy"].design.foundation.color.source, create().foundation.color.source);
  await click(button("Redo"));
  assert.equal(await source(), "#111111");
  await choose("Second");
  await click(button("Redo"));
  assert.equal(await source(), "#222222", "each system keeps its own history");
});

test("systems: every switch drops an unfinished color, and the copy a first change makes keeps it", async () => {
  await open("studio");
  window.confirm = () => true;
  await click(button("Color", "nav"));
  // Clicks from a script leave the focus alone, so nothing here is dropped by leaving the field.
  const hex = () => $("#brand-hex").value, draft = () => type($("#brand-hex"), "#12");
  await draft();
  await type($("#c-primary"), "#123456", true);
  assert.deepEqual([trigger().textContent, hex()], ["Fawn copy", "#12"]);
  const switches = {
    "back to its starter": () => choose("Fawn"),
    "from a starter to a system": () => choose("Fawn copy"),
    New: async () => { await openPanel(); await click(button("New", "header")); },
    Duplicate: async () => { await openPanel(); await click(button("Duplicate", "header")); },
    Delete: async () => { await openPanel(); await click(button("Delete", "header")); },
    "deleted in another tab": () => otherTab(systemKey + read(viewKey).active, null),
  };
  for (const [name, run] of Object.entries(switches)) {
    const before = trigger().textContent;
    await draft();
    assert.equal(hex(), "#12");
    await run();
    assert.notEqual(trigger().textContent, before, name);
    assert.match(hex(), /^#[0-9a-f]{6}$/, name);
  }
  assert.deepEqual(errors.splice(0), []);
});

test("systems: damaged and unknown records are kept, not listed and not overwritten", async () => {
  const broken = { [storageKey]: "{oops", [viewKey]: "[1", [`${systemKey}first`]: "{\"name\":", [`${systemKey}later`]: JSON.stringify({ name: "Later", design: { ...create(), version: 99 } }) };
  await open("studio", broken);
  await brand("#111111");
  await make("Second");
  assert.match($("header").textContent, /3 saved systems can't be read\. Nothing was deleted\./);
  assert.deepEqual(systemNames(), [...starterNames, "Fawn copy", "Second"]);
  for (const [key, text] of Object.entries(broken)) if (key !== viewKey) assert.equal(window.localStorage.getItem(key), text);
  assert.deepEqual(errors.splice(0), []);
});

/** Storage without room for the records that `full` picks. Returns how to end it. */
function failing(full = () => true) {
  const store = window.Storage.prototype.setItem;
  window.Storage.prototype.setItem = function (key, value) { if (full(key)) throw new Error("full"); store.call(this, key, value); };
  return () => { window.Storage.prototype.setItem = store; };
}
/** Holds back what the page plans for just that time from now, such as the end of a note after ten seconds. Returns how to let it pass. */
function holding(time = 10_000) {
  const due = new Map(), start = window.setTimeout, stop = window.clearTimeout;
  window.setTimeout = (run, delay, ...args) => { if (delay !== time) return start(run, delay, ...args); const id = {}; due.set(id, run); return id; };
  window.clearTimeout = id => { if (!due.delete(id)) stop(id); };
  return () => { const runs = [...due.values()]; due.clear(); runs.forEach(run => run()); return settled(); };
}
function inBackground(hidden) {
  Object.defineProperty(window.document, "hidden", { configurable: true, value: hidden });
  window.document.dispatchEvent(new window.Event("visibilitychange"));
  return settled();
}
/** What the studio says with the menu closed: the texts of its own live regions. */
const said = () => $$('[role="status"], [role="alert"]').filter(e => !e.closest("main, header")).map(e => e.textContent).join(" ").trim();
/** What was not saved is tried again half a second after a write that worked. */
const allSaved = () => until(() => !/not saved:/.test(said()), "the systems that were not saved");
const buttonHeight = name => stored()[name].design.components.button?.height;
const recordOf = (name, created, height) => JSON.stringify({ name, created, design: { ...create(), components: { button: { height } } }, catalog: list.length });

test("systems: a full disk keeps the work in this tab and says so", async () => {
  await open("studio");
  failing();
  await make("Second");
  await brand("#222222");
  await choose("Fawn");
  await choose("Second");
  assert.equal(await source(), "#222222");
  assert.equal(trigger().getAttribute("aria-expanded"), "false");
  assert.match(said(), /“Second” is not saved/);
  await openPanel();
  assert.match($('header [aria-label="Design systems"]').textContent, /Not saved: Second\./);
});

test("systems: what is not saved is said once, with the menu closed, until that system is saved", async () => {
  await open("studio", { [`${systemKey}a`]: recordOf("A", 1, 40), [`${systemKey}b`]: recordOf("B", 2, 40), [viewKey]: { active: "a", sel: "button" } });
  let full = ["a"];
  failing(key => full.some(id => key === systemKey + id));
  let changes = 0;
  const observer = new window.MutationObserver(records => { changes += records.filter(({ target }) => /not saved/.test(target.textContent)).length; });
  for (const region of $$('[role="status"]')) observer.observe(region, { childList: true, characterData: true, subtree: true });
  await type($("#t-height"), "41");
  assert.equal(trigger().getAttribute("aria-expanded"), "false");
  assert.match(said(), /“A” is not saved/);
  await type($("#t-height"), "42");
  assert.equal(changes, 1, "in a live region that was there before, and once for two edits");
  observer.disconnect();

  await choose("B");
  await type($("#t-height"), "43");
  assert.equal(buttonHeight("B"), 43);
  assert.match(said(), /“A” is not saved/, "saving B leaves the warning about A");
  full = ["a", "b"];
  await type($("#t-height"), "44");
  assert.match(said(), /“A” and “B” are not saved/);
  full = [];
  await type($("#t-height"), "45");
  await allSaved();
  assert.deepEqual([buttonHeight("A"), buttonHeight("B")], [42, 45], "the next write that works saves both");

  // Deleting makes room too.
  full = ["a"];
  await choose("A");
  await type($("#t-height"), "46");
  await choose("B");
  await openPanel();
  window.confirm = () => { full = []; return true; };
  await click(button("Delete", "header"));
  await allSaved();
  assert.equal(buttonHeight("A"), 46);
  assert.deepEqual(errors.splice(0), []);
});

test("systems: a change and a deletion in another tab are told in this one", async () => {
  const a = `${systemKey}a`, b = `${systemKey}b`;
  await open("studio", { [a]: recordOf("A", 1, 40), [b]: recordOf("B", 2, 40), [viewKey]: { active: "a", sel: "button" } });
  await otherTab(`${systemKey}c`, recordOf("C", 3, 40));
  await otherTab(b, recordOf("B", 2, 41));
  assert.equal(said(), "", "nothing about systems this tab did not work on");
  await type($("#t-height"), "42");
  await otherTab(a, recordOf("A", 1, 43));
  assert.match(said(), /“A” was changed in another tab.*undo history starts over/);

  // A tab in the background keeps the news until someone looks.
  await inBackground(true);
  await otherTab(a, null);
  assert.equal(trigger().textContent, "B");
  assert.doesNotMatch(said(), /deleted/);
  await inBackground(false);
  assert.match(said(), /“A” was deleted in another tab\. Another system is open here now\./);
  assert.deepEqual(errors.splice(0), []);
});

test("systems: a note about another tab goes after ten seconds in view, not before it was seen", async () => {
  const a = `${systemKey}a`;
  await open("studio", { [a]: recordOf("A", 1, 40), [viewKey]: { active: "a", sel: "button" } });
  const pass = holding();
  await otherTab(a, recordOf("A", 1, 41));
  assert.match(said(), /“A” was changed/);
  await inBackground(true);
  await otherTab(a, null);
  await pass();
  await inBackground(false);
  assert.match(said(), /“A” was deleted/, "the time of the note before does not count");
  await pass();
  assert.equal(said(), "");
  assert.deepEqual(errors.splice(0), []);
});

test("systems: a retry sees what another tab saved at the same moment", async () => {
  const a = `${systemKey}a`, b = `${systemKey}b`;
  await open("studio", { [a]: recordOf("A", 1, 40), [b]: recordOf("B", 2, 40), [viewKey]: { active: "a", sel: "button" } });
  const store = window.Storage.prototype.setItem, room = failing(key => key === a);
  await type($("#t-height"), "50");
  room();
  await choose("B");
  // The other tab's record shows up only after this tab looked and wrote its own.
  window.Storage.prototype.setItem = function (key, value) { store.call(this, key, value); if (key !== b) return; window.Storage.prototype.setItem = store; store.call(this, a, recordOf("A", 1, 60)); };
  await type($("#t-height"), "45");
  await allSaved();
  assert.deepEqual([buttonHeight("A"), buttonHeight("A copy"), buttonHeight("B")], [60, 50, 45]);
  assert.deepEqual(errors.splice(0), []);
});

test("systems: the first version's design gets no copy when another tab saves it", async () => {
  const old = JSON.stringify({ design: create(), sel: "button", catalog: list.length }), first = `${systemKey}first`;
  const record = design => JSON.stringify({ name: "My design", created: 0, design, catalog: list.length });
  for (const [design, news] of [[create(), /^$/], [{ ...create(), components: { button: { height: 50 } } }, /^“My design” was changed in another tab/]]) {
    let room;
    await open("studio", { [storageKey]: old }, undefined, () => { room = failing(); });
    assert.match(said(), /“My design” is not saved/);
    room();
    await otherTab(first, record(design));
    await openPanel();
    assert.deepEqual(systemNames(), [...starterNames, "My design"]);
    assert.match(said(), news);
  }
  assert.deepEqual(errors.splice(0), []);
});

test("systems: work that is not saved outlives a change and a deletion in another tab", async () => {
  const b = `${systemKey}b`;
  await open("studio", { [b]: recordOf("B", 2, 40), [viewKey]: { active: "b", sel: "button" } });
  const pass = holding();
  let room = failing(key => key.startsWith(systemKey));
  await type($("#t-height"), "50");
  room();
  await otherTab(b, recordOf("B", 2, 44));
  assert.equal(trigger().textContent, "B");
  assert.match(css(), /--bui-button-height: 44px/);
  assert.match(said(), /“B copy” is not saved.*“B” was changed in another tab.*What was not saved here is in “B copy”/);
  await type($("#t-height"), "45");
  await allSaved();
  assert.deepEqual([buttonHeight("B"), buttonHeight("B copy")], [45, 50], "the change went to the system it was meant for, and the copy was saved with it");
  await otherTab(b, recordOf("B", 2, 43));
  assert.match(said(), /What was not saved here is in “B copy”/, "the next change from there does not take this away");
  await pass();
  assert.equal(said(), "");

  room = failing(key => key.startsWith(systemKey));
  await type($("#t-height"), "46");
  await otherTab(b, null);
  assert.equal(trigger().textContent, "B");
  assert.match(said(), /“B” was deleted in another tab\. It stays in this one/);
  await pass();
  await type($("#t-height"), "48");
  assert.doesNotMatch(said(), /deleted/, "told once");
  room();
  await type($("#t-height"), "47");
  assert.equal(buttonHeight("B"), 47);

  // From a later version, which this one can't read.
  const later = JSON.stringify({ name: "B", design: { ...create(), version: 99 } });
  await otherTab(b, later);
  assert.match(said(), /“B” was changed in another tab, and this one can't read it\. Another system is open/);
  await type($("#t-height"), "48");
  assert.equal(window.localStorage.getItem(b), later);
  assert.deepEqual(errors.splice(0), []);
});

test("systems: changes made in another tab are taken in, never overwritten", async () => {
  const record = (name, color, created) => { const design = create(); design.foundation.color.source = color; return JSON.stringify({ name, created, design, catalog: list.length }); };
  const a = `${systemKey}a`, b = `${systemKey}b`, c = `${systemKey}c`, savedColor = name => stored()[name].design.foundation.color.source;
  await open("studio", { [a]: record("A", "#111111", 1), [b]: record("B", "#222222", 2) });
  await brand("#121212");
  await otherTab(c, record("C", "#333333", 3));
  await openPanel();
  assert.deepEqual(systemNames(), [...starterNames, "A", "B", "C"]);
  assert.ok(!button("Undo").disabled, "news about other systems leaves this one's history alone");
  await otherTab(a, record("A", "#444444", 1));
  assert.equal(await source(), "#444444");
  assert.ok(button("Undo").disabled, "undo can't take back the other tab's work");
  // A frozen tab hears nothing, so the change itself has to look first.
  await otherTab(a, record("A renamed", "#555555", 1), true);
  await type($("#t-height"), "44");
  assert.equal(savedColor("A renamed"), "#555555");
  assert.equal(stored()["A renamed"].design.components.button.height, 44);
  await otherTab(a, null, true);
  await type($("#t-height"), "45");
  assert.equal(trigger().textContent, "B");
  assert.deepEqual(stored().B.design.components, {}, "a change to a deleted system does not land on the next one");
  await otherTab(b, null);
  await otherTab(c, null);
  assert.equal(trigger().textContent, "Fawn", "the starters always stay");
  await brand("#666666");
  assert.equal(savedColor("Fawn copy"), "#666666");
  assert.deepEqual(errors.splice(0), []);
});

test("systems: work on the first version's design that is not saved outlives another tab's save of it", async () => {
  const old = JSON.stringify({ design: create(), sel: "button", catalog: list.length });
  let room;
  await open("studio", { [storageKey]: old }, undefined, () => { room = failing(); });
  await type($("#t-height"), "50");
  room();
  await otherTab(`${systemKey}first`, recordOf("My design", 0, 44));
  assert.match(said(), /What was not saved here is in “My design copy”/);
  await type($("#t-height"), "45");
  await allSaved();
  assert.deepEqual([buttonHeight("My design"), buttonHeight("My design copy")], [45, 50]);
  assert.deepEqual(errors.splice(0), []);
});

test("systems: a new name from another tab is taken in when the design is the same", async () => {
  const b = `${systemKey}b`;
  await open("studio", { [b]: recordOf("B", 2, 40), [viewKey]: { active: "b", sel: "button" } });
  const room = failing(key => key === b);
  await type($("#t-height"), "50");
  room();
  await otherTab(b, recordOf("Renamed", 2, 50));
  await openPanel();
  assert.deepEqual(systemNames(), [...starterNames, "Renamed", "B copy"], "the other tab's name, and the work here with its own");
  assert.deepEqual(errors.splice(0), []);
});

test("systems: where work went is told with the change it belongs to, not with later ones", async () => {
  const b = `${systemKey}b`;
  await open("studio", { [b]: recordOf("B", 2, 40), [viewKey]: { active: "b", sel: "button" } });
  const pass = holding(), room = failing(key => key === b);
  await type($("#t-height"), "50");
  room();
  await otherTab(b, recordOf("B", 2, 44));
  assert.match(said(), /What was not saved here is in “B copy”/);
  await pass();
  await otherTab(b, recordOf("B", 2, 45));
  assert.match(said(), /“B” was changed in another tab/);
  assert.doesNotMatch(said(), /What was not saved/);
  assert.deepEqual(errors.splice(0), []);
});

/** The page goes away: it hears `pagehide`, and its timers stop. What storage has then is what the next page finds. */
const go = type => { window.dispatchEvent(new window.PageTransitionEvent(type, { persisted: true })); return settled(); };
const leave = async () => { await go("pagehide"); return { ...window.localStorage }; };
const records = (from = { ...window.localStorage }) => Object.entries(from).filter(([key]) => key.startsWith(recoveryKey));
const own = () => Object.fromEntries(Object.entries(stored()).map(([name, { design }]) => [name, design.components.button?.height]));
const recovered = () => /recovered work that is not saved yet/.test(said());
/** Opens the studio. `later` lets the half second pass after which records are looked at again, and what was not saved is tried again: how fast the machine is must not decide what comes first. */
let later;
const start = (storage, prepare) => open("studio", storage, undefined, () => { later = holding(500); prepare?.(); });
const again = () => start({ ...window.localStorage });
/** Two looks that find the work stored, and the records are gone. */
const done = async () => { await later(); assert.ok(records().length, "one look is not enough"); await later(); assert.deepEqual(records(), []); };
/** The same for a page that found the work stored when it loaded: that was the first look. */
const doneSinceLoad = async () => { await later(); assert.deepEqual(records(), []); };
const b = `${systemKey}b`, atB = { [viewKey]: { active: "b", sel: "button" } };
/** B is 40 in storage. This tab made it 50, which was not saved, and there is room again. */
async function unsavedWork(storage = { [b]: recordOf("B", 2, 40), ...atB }) {
  await start(storage);
  const room = failing(key => key.startsWith(systemKey));
  await type($("#t-height"), "50");
  room();
}

test("recovery: work that was not saved comes back on top of its system, and is saved when the reader says so", async () => {
  await unsavedWork();
  const before = window.localStorage.getItem(b), left = await leave();
  assert.equal(left[b], before, "leaving writes to no system");
  assert.equal(records(left).length, 1);
  assert.deepEqual(records(await leave()), records(left), "leaving again with the same work makes no other record");

  // Any number of reloads later it is still there, still said, and still not in the system.
  for (let reloads = 0; reloads < 3; reloads++) {
    await again();
    assert.equal(trigger().textContent, "B");
    assert.equal($("#t-height").value, "50");
    assert.match(said(), /^“B” has recovered work that is not saved yet\./);
    assert.doesNotMatch(said(), /full or blocked/, "storage is not to blame any more");
    await later();
    assert.deepEqual({ ...window.localStorage }, { ...left, [viewKey]: window.localStorage.getItem(viewKey) }, "recovering writes nothing");
    assert.deepEqual(records(await leave()), records(left));
  }
  await openPanel();
  assert.deepEqual(systemNames(), [...starterNames, "B"]);
  assert.match($("header").textContent, /Recovered, but not saved yet: B\./);
  button("Save recovered work").focus();
  await click(button("Save recovered work"));
  assert.ok(window.document.activeElement === trigger(), "focus goes on");
  assert.match(said(), /^Saved$/);
  assert.deepEqual(own(), { B: 50 });
  assert.equal(records().length, 1, "it stays until it is clear that the other record does");
  await done();
  await again();
  assert.deepEqual([own(), recovered()], [{ B: 50 }, false]);
  assert.deepEqual(errors.splice(0), []);
});

test("recovery: the next change saves recovered work too, and undo takes it back to what was saved", async () => {
  await unsavedWork();
  await start(await leave());
  await type($("#t-height"), "51");
  assert.deepEqual([own(), recovered()], [{ B: 51 }, false]);
  await click(button("Undo"));
  await click(button("Undo"));
  assert.deepEqual(own(), { B: 40 });
  await done();
  await again();
  assert.deepEqual([own(), recovered()], [{ B: 40 }, false], "what was taken back stays away");
  assert.deepEqual(errors.splice(0), []);
});

test("recovery: a version another tab saved meanwhile stays, and the work is a separate copy", async () => {
  for (const when of ["before leaving", "after leaving"]) {
    await unsavedWork();
    if (when === "before leaving") await otherTab(b, recordOf("B", 2, 44), true); // not heard of here yet
    const left = await leave();
    left[b] = recordOf("B", 2, 44);
    await start(left);
    assert.match(said(), /“B copy” has recovered work that is not saved yet/);
    assert.equal($("#t-height").value, "44", "what was open stays open");
    await openPanel();
    assert.deepEqual(systemNames(), [...starterNames, "B", "B copy"]);
    await later();
    assert.deepEqual(own(), { B: 44 });
    await click(button("Save recovered work"));
    assert.deepEqual(own(), { B: 44, "B copy": 50 });
    await done();
    await again();
    assert.deepEqual([own(), recovered()], [{ B: 44, "B copy": 50 }, false]);
  }
  assert.deepEqual(errors.splice(0), []);
});

test("recovery: work on a system that was never stored, or is deleted by now, comes back", async () => {
  await start({});
  const room = failing();
  await make("Second");
  await type($("#t-height"), "50");
  room();
  await start(await leave());
  await openPanel();
  assert.deepEqual(systemNames(), [...starterNames, "Second"]);
  await click(button("Save recovered work"));
  assert.deepEqual(own(), { Second: 50 });

  await unsavedWork();
  const left = await leave();
  delete left[b];
  await start(left);
  await openPanel();
  assert.deepEqual(systemNames(), [...starterNames, "B"]);
  assert.equal($("#t-height").value, "50");
  assert.deepEqual(errors.splice(0), []);
});

test("recovery: it can stop after every single write and start over, with nothing lost, doubled or set back", async () => {
  for (const conflict of [false, true]) {
    await unsavedWork();
    const left = await leave(), name = conflict ? "B copy" : "B", expected = conflict ? { B: 44, "B copy": 50 } : { B: 50 };
    if (conflict) left[b] = recordOf("B", 2, 44);
    // What storage had after each write, from leaving to the last clean-up.
    const steps = [left], watchStorage = () => {
      const { setItem, removeItem } = window.Storage.prototype, step = run => function (key, ...rest) { run.call(this, key, ...rest); if (this === window.localStorage) steps.push({ ...this }); };
      window.Storage.prototype.setItem = step(setItem);
      window.Storage.prototype.removeItem = step(removeItem);
    };
    await start(left, watchStorage);
    await click(button("Save recovered work"));
    await done();
    assert.ok(steps.some(step => step[b] && records(step).length && Object.keys(step).filter(key => key.startsWith(systemKey)).some(key => JSON.parse(step[key]).recovered)), "one of them is saved, but not cleaned up");
    for (const [i, step] of steps.entries()) {
      await start(step);
      await openPanel();
      assert.deepEqual(systemNames(), [...starterNames, ...Object.keys(expected)], `step ${i}: listed once`);
      if (recovered()) await click(button("Save recovered work"));
      assert.deepEqual(own(), expected, `step ${i}`);

      // The same, but the system was edited before anything starts over: that is newer and stays.
      const key = Object.keys(step).find(key => key.startsWith(systemKey) && JSON.parse(step[key]).name === name && JSON.parse(step[key]).recovered);
      if (!key) continue;
      const record = JSON.parse(step[key]);
      record.design.components.button.height = 55;
      await start({ ...step, [key]: JSON.stringify(record) });
      assert.ok(!recovered(), `step ${i}: nothing to recover`);
      await doneSinceLoad();
      assert.deepEqual(own(), { ...expected, [name]: 55 }, `step ${i}: newer work is not set back`);
    }
  }
  assert.deepEqual(errors.splice(0), []);
});

test("recovery: a copy edited by an older version of the studio, which drops what it does not know, is not recovered again", async () => {
  await unsavedWork();
  await start({ ...await leave(), [b]: recordOf("B", 2, 44) });
  await click(button("Save recovered work"));
  assert.equal(records().length, 1, "not cleaned up yet");
  await start({ ...window.localStorage, [stored()["B copy"].key]: recordOf("B copy", 2, 55) });
  assert.ok(!recovered());
  await doneSinceLoad();
  assert.deepEqual(own(), { B: 44, "B copy": 55 });
  assert.deepEqual(errors.splice(0), []);
});

test("recovery: work that another tab writes over in the moment it is saved comes back as a copy", async () => {
  await unsavedWork();
  await start(await leave());
  await click(button("Save recovered work"));
  // Written before the other tab could see this one's, and not heard of here until the look.
  await otherTab(b, recordOf("B", 2, 60), true);
  await later();
  assert.equal($("#t-height").value, "60");
  assert.match(said(), /“B copy” has recovered work/);
  await click(button("Save recovered work"));
  assert.deepEqual(own(), { B: 60, "B copy": 50 });
  await done();
  assert.deepEqual(errors.splice(0), []);
});

test("recovery: only the reader saves recovered work, and records of other tabs wait for the next page", async () => {
  const a = `${systemKey}a`;
  await unsavedWork({ [a]: recordOf("A", 1, 40), [b]: recordOf("B", 2, 40), ...atB });
  await start(await leave());
  await choose("A");
  await type($("#t-height"), "41");
  await later();
  assert.deepEqual([own(), recovered()], [{ A: 41, B: 40 }, true], "a write that works for another system does not write this one");
  // Another tab goes away while this one still cleans up after its own.
  await click(button("Save recovered work"));
  const other = `${recoveryKey}other`, text = JSON.stringify({ ...JSON.parse(records()[0][1]), system: "a", base: window.localStorage.getItem(a), name: "A" });
  await otherTab(other, text);
  await later();
  await later();
  assert.deepEqual([records(), recovered()], [[[other, text]], false]);
  assert.deepEqual(errors.splice(0), []);
});

test("recovery: no tab removes the record of work that another one saved only just now", async () => {
  const a = `${systemKey}a`, other = `${recoveryKey}other`, rid = "other";
  await unsavedWork({ [a]: recordOf("A", 1, 40), [b]: recordOf("B", 2, 40), ...atB });
  const left = await leave(), theirs = JSON.stringify({ ...JSON.parse(records(left)[0][1]), system: "a", base: left[a], name: "A" });
  const savedThere = JSON.stringify({ ...JSON.parse(recordOf("A", 1, 50)), recovered: [rid] });
  // This tab shows both, and is about to look after its own save of B when another one saves A.
  await start({ ...left, [other]: theirs });
  await click(button("Undo"));
  await otherTab(a, savedThere);
  await later();
  assert.ok(window.localStorage.getItem(other), "found stored, but maybe only for a moment");
  // A third tab did not see that yet.
  await otherTab(a, recordOf("A", 1, 60));
  await later();
  assert.equal(window.localStorage.getItem(other), theirs);
  assert.match(said(), /“A copy” has recovered work/);
  // Saved there again: what an earlier look found does not count any more.
  await otherTab(a, savedThere);
  await type($("#t-height"), "41");
  await later();
  assert.ok(window.localStorage.getItem(other));
  await later();
  assert.equal(window.localStorage.getItem(other), null);

  // The same for a page that has just loaded.
  await start({ [a]: savedThere, [other]: theirs });
  assert.ok(window.localStorage.getItem(other));
  await doneSinceLoad();
  assert.deepEqual(errors.splice(0), []);
});

test("recovery: work that was undone in another tab does not come back after this one saves", async () => {
  const b40 = recordOf("B", 2, 40);
  await unsavedWork();
  const left = await leave(), [[key]] = records(left);
  await start({ [b]: b40, ...atB });
  await otherTab(key, left[key]);
  await otherTab(b, JSON.stringify({ ...JSON.parse(b40), recovered: [key.slice(recoveryKey.length)] }));
  assert.equal(said(), "", "nothing changed that shows");
  await type($("#t-height"), "41");
  await again();
  assert.ok(!recovered());
  await doneSinceLoad();
  assert.deepEqual(own(), { B: 41 });
  assert.deepEqual(errors.splice(0), []);
});

test("recovery: a tab stops showing work whose record another tab replaced or deleted", async () => {
  await unsavedWork();
  const left = await leave(), [[key]] = records(left);
  await start(left);
  await otherTab(key, null);
  assert.ok(!recovered());
  assert.match(css(), /--bui-button-height: 40px/);
  assert.match(said(), /The recovered work on “B” was replaced or deleted in another tab\. It is here as it was last saved\./);
  await start({ ...left, [b]: recordOf("B", 2, 44) });
  await choose("B copy");
  await otherTab(key, null);
  assert.match(said(), /The recovered work on “B copy” was replaced or deleted in another tab\. Another system is open here now\./);
  await openPanel();
  assert.deepEqual(systemNames(), [...starterNames, "B"]);

  // This tab cleans up the record itself, which brings no event. There is nothing left to save then.
  await start(left);
  const newer = JSON.stringify({ ...JSON.parse(left[key]), at: Date.now() + 1, recovered: [key.slice(recoveryKey.length)], design: { ...create(), components: { button: { height: 52 } } } });
  await otherTab(`${recoveryKey}newer`, newer);
  await otherTab(`${systemKey}c`, recordOf("C", 3, 40));
  // Something else to clean up, so that it looks.
  await choose("C");
  await otherTab(`${systemKey}c`, JSON.stringify({ ...JSON.parse(recordOf("C", 3, 41)), recovered: ["old"] }));
  await type($("#t-height"), "42");
  await later();
  assert.ok(recovered());
  const save = button("Save recovered work");
  await later();
  assert.deepEqual([recovered(), Boolean(button("Save recovered work"))], [false, false]);
  await click(save);
  assert.doesNotMatch(said(), /Saved/);
  assert.deepEqual([own(), records()], [{ B: 40, C: 42 }, [[`${recoveryKey}newer`, newer]]]);

  // Gone just before the reader saves, and not heard of yet.
  await start(left);
  await otherTab(key, null, true);
  await click(button("Save recovered work"));
  assert.doesNotMatch(said(), /Saved/);
  assert.deepEqual(own(), { B: 40 });

  // Deleting takes the system first, so that stopping in between brings work back instead of losing it.
  await start(left);
  await openPanel();
  const removed = [], { removeItem } = window.Storage.prototype;
  window.Storage.prototype.removeItem = function (key) { removed.push(key); removeItem.call(this, key); };
  window.confirm = () => true;
  await click(button("Delete", "header"));
  assert.deepEqual(removed, [b, key]);
  assert.deepEqual(errors.splice(0), []);
});

test("recovery: the same work left by two pages is shown once", async () => {
  await unsavedWork();
  const left = await leave(), [[, text]] = records(left);
  await start({ ...left, [`${recoveryKey}second`]: JSON.stringify({ ...JSON.parse(text), at: 1 }) });
  await openPanel();
  assert.deepEqual(systemNames(), [...starterNames, "B"]);
  await click(button("Save recovered work"));
  await done();
  assert.deepEqual(own(), { B: 50 });
  // One of the pages comes back and goes on from its own: what the other one left stays, also when it was looked at in between.
  const at = (id, height, at, recovered = []) => [recoveryKey + id, JSON.stringify({ ...JSON.parse(text), at, recovered, design: { ...create(), components: { button: { height } } } })];
  const two = { [b]: left[b], ...atB, ...Object.fromEntries([at("p1", 50, 1), at("p2", 50, 2)]) }, later3 = Object.fromEntries([at("p3", 52, 3, ["p2"])]);
  for (const between of [false, true]) {
    await start(between ? two : { ...two, ...later3 });
    if (between) {
      await later();
      await later();
      assert.equal(records().length, 2, "the same work does not replace it");
      await start({ ...window.localStorage, ...later3 });
    }
    await later();
    await later();
    assert.deepEqual(records().map(([key]) => key.slice(recoveryKey.length)).sort(), ["p1", "p3"]);
    await openPanel();
    assert.deepEqual(systemNames(), [...starterNames, "B", "B copy"]);
    await click(button("Save recovered work"));
    assert.deepEqual(own(), { B: 50, "B copy": 52 });
    await later();
    await later();
    assert.deepEqual(records(), []);
  }
  // Of two systems it is not the same work.
  const alike = ["x", "y"].map((system, at) => [recoveryKey + system + 1, JSON.stringify({ ...JSON.parse(text), at, system, base: null })]);
  await start(Object.fromEntries(alike));
  await openPanel();
  assert.deepEqual(systemNames(), [...starterNames, "B", "B 2"]);
  assert.deepEqual(errors.splice(0), []);
});

test("recovery: one record always stays, also when the clock went back or records name each other", async () => {
  await unsavedWork();
  const [[first]] = records(await leave());
  await go("pageshow");
  const room = failing(key => key.startsWith(systemKey));
  await type($("#t-height"), "51");
  await type($("#t-height"), "50");
  room();
  const { now } = window.Date, before = now() - 60_000;
  window.Date.now = () => before;
  const left = await leave();
  window.Date.now = now;
  assert.equal(records(left).length, 2);
  assert.ok(records(left).some(([key, text]) => key !== first && JSON.parse(text).at === before));
  await start(left);
  assert.equal($("#t-height").value, "50");
  await later();
  await later();
  assert.deepEqual([recovered(), records().length], [true, 1]);
  await click(button("Save recovered work"));
  assert.deepEqual(own(), { B: 50 });

  // 50, 51 and 50 again, the last with the clock set back: the newest stays.
  const [[, one]] = records(left), chain = [["r1", 50, 2, []], ["r2", 51, 3, ["r1"]], ["r3", 50, 1, ["r1", "r2"]]];
  await start({ [b]: left[b], ...atB, ...Object.fromEntries(chain.map(([id, height, at, recovered]) => [recoveryKey + id, JSON.stringify({ ...JSON.parse(one), at, recovered, design: { ...create(), components: { button: { height } } } })])) });
  assert.equal($("#t-height").value, "50");
  await later();
  await later();
  assert.deepEqual(records().map(([key]) => key), [`${recoveryKey}r3`]);

  // Nothing here writes this.
  const [[, text]] = records(left), ring = ["r1", "r2", "r3"];
  await start({ [b]: left[b], ...atB, ...Object.fromEntries(ring.map((id, i) => [recoveryKey + id, JSON.stringify({ ...JSON.parse(text), at: i, recovered: [ring[(i + 1) % 3]], design: { ...create(), components: { button: { height: 51 + i } } } })])) });
  await later();
  await later();
  assert.deepEqual([recovered(), records().length], [true, 1]);
  assert.deepEqual(errors.splice(0), []);
});

test("recovery: a new name that was not saved comes back, with nothing to undo", async () => {
  await start({ [b]: recordOf("B", 2, 40), ...atB });
  const room = failing(key => key === b);
  await openPanel();
  await type($("#system-name"), "Renamed", true);
  room();
  await start(await leave());
  assert.equal(trigger().textContent, "Renamed");
  assert.ok(button("Undo").disabled);
  await click(button("Save recovered work"));
  assert.deepEqual(own(), { Renamed: 40 });
  assert.deepEqual(errors.splice(0), []);
});

test("recovery: a record goes too when another tab happens to store the same work", async () => {
  await unsavedWork();
  await start(await leave());
  await otherTab(b, recordOf("B", 2, 50));
  assert.ok(!recovered());
  await done();
  assert.deepEqual(own(), { B: 50 });
  assert.deepEqual(errors.splice(0), []);
});

test("recovery: of two tabs that show the same work, one saves it and the other takes that over", async () => {
  for (const conflict of [false, true]) {
    await unsavedWork();
    const left = await leave(), [[key]] = records(left), name = conflict ? "B copy" : "B", expected = conflict ? { B: 44, "B copy": 55 } : { B: 55 };
    if (conflict) left[b] = recordOf("B", 2, 44);
    await start(left);
    await click(button("Save recovered work"));
    const there = stored()[name], text = JSON.stringify({ ...there, key: undefined, design: { ...there.design, components: { button: { height: 55 } } } });
    // This tab showed it as well. The other one saved it, edited it, and cleaned up.
    for (const cleaned of [false, true]) {
      await start(left);
      assert.ok(recovered());
      await otherTab(there.key, text);
      if (cleaned) await otherTab(key, null);
      assert.ok(!recovered());
      await openPanel();
      assert.deepEqual(systemNames(), [...starterNames, ...Object.keys(expected)]);
      assert.ok(!button("Save recovered work"));
      assert.deepEqual(records(await leave()).length, cleaned ? 0 : 1, "it leaves nothing behind to recover");
      assert.deepEqual(own(), expected);
    }
  }
  assert.deepEqual(errors.splice(0), []);
});

test("recovery: a page that comes back from the browser's cache does not double what another tab recovered", async () => {
  await unsavedWork();
  const [[key]] = records(await leave()), rid = key.slice(recoveryKey.length);
  // Another tab put it in B and went on.
  await otherTab(b, JSON.stringify({ ...JSON.parse(recordOf("B", 2, 55)), recovered: [rid] }), true);
  await go("pageshow");
  await openPanel();
  assert.deepEqual(systemNames(), [...starterNames, "B"]);
  assert.match(css(), /--bui-button-height: 55px/);
  assert.doesNotMatch(said(), /not saved/);

  // Changed after it came back, the work is newer than its record, and is kept.
  await unsavedWork();
  const [[second]] = records(await leave());
  await go("pageshow");
  assert.match(said(), /“B” is not saved/);
  const room = failing(key => key.startsWith(systemKey));
  await type($("#t-height"), "52");
  room();
  const left = await leave();
  assert.deepEqual(records(left).map(([key, text]) => [key === second, JSON.parse(text).design.components.button.height]).sort(), [[false, 52], [true, 50]], "a record is never changed");
  await start(left);
  await openPanel();
  assert.deepEqual(systemNames(), [...starterNames, "B"], "only the later one");
  assert.equal($("#t-height").value, "52");
  await click(button("Save recovered work"));
  await done();
  assert.deepEqual(own(), { B: 52 });
  assert.deepEqual(errors.splice(0), []);
});

test("recovery: work of two tabs on one system is kept twice, and deleting one keeps the other", async () => {
  await unsavedWork();
  const first = await leave();
  await unsavedWork();
  const both = { ...first, ...await leave() };
  for (const [i, [key, text]] of records(both).entries()) both[key] = JSON.stringify({ ...JSON.parse(text), at: i, design: { ...create(), components: { button: { height: 51 + i } } } });
  await start(both);
  await openPanel();
  assert.deepEqual(systemNames(), [...starterNames, "B", "B copy"]);
  assert.match(said(), /“B” and “B copy” have recovered work/);
  await choose("B copy");
  assert.equal($("#t-height").value, "52");
  await openPanel();
  window.confirm = () => true;
  await click(button("Delete", "header"));
  await again();
  await openPanel();
  assert.deepEqual(systemNames(), [...starterNames, "B"], "deleted by the reader, so its record is gone");
  assert.match(said(), /“B” has recovered work/);
  await click(button("Save recovered work"));
  assert.deepEqual(own(), { B: 51 });
  assert.deepEqual(errors.splice(0), []);
});

test("recovery: no room for the record, or for saving from it, loses nothing that is stored, and the warning stays", async () => {
  await unsavedWork();
  let room = failing(key => key.startsWith(recoveryKey));
  assert.deepEqual(records(await leave()), []);
  await go("pageshow");
  assert.match(said(), /“B” is not saved: this browser's storage is full/);
  room();
  const left = await leave();
  await start(left);
  room = failing();
  await click(button("Save recovered work"));
  assert.match(said(), /^“B” is not saved: this browser's storage is full/);
  assert.doesNotMatch(said(), /Saved/);
  await later();
  assert.deepEqual(records(), records(left), "its record stays");
  await type($("#t-height"), "53");
  await leave();
  assert.deepEqual(records(), records(left), "the older work is kept when the newer finds no room");
  room();
  await type($("#t-height"), "54");
  assert.deepEqual([own(), said()], [{ B: 54 }, ""]);
  await done();
  assert.deepEqual(errors.splice(0), []);
});

test("recovery: damaged records are said and kept, and none can reach a starter or an unreadable system", async () => {
  await unsavedWork();
  const left = await leave(), [[key, text]] = records(left), good = JSON.parse(text);
  const broken = { [`${recoveryKey}cut`]: text.slice(0, -9), [`${recoveryKey}later`]: JSON.stringify({ ...good, design: { ...good.design, version: 99 } }), [`${recoveryKey}no-system`]: JSON.stringify({ ...good, system: 1 }), [`${recoveryKey}${starters[0].id}`]: text };
  await start({ [b]: left[b], ...atB, ...broken });
  assert.match(said(), /4 records of work that was not saved can't be read\. Nothing was deleted\./);
  await openPanel();
  assert.match($("header").textContent, /4 records of work that was not saved can't be read\. Nothing was deleted\./);
  assert.deepEqual(systemNames(), [...starterNames, "B"]);
  await type($("#t-height"), "41");
  await later();
  assert.deepEqual(Object.fromEntries(records()), broken);

  // A system that can't be read does not count as having the work, whatever it lists.
  const unread = JSON.stringify({ name: "B", design: { ...create(), version: 99 }, recovered: [key.slice(recoveryKey.length)] });
  await start({ [b]: unread, [key]: text });
  assert.match(said(), /“B copy” has recovered work/);
  await later();
  await later();
  assert.deepEqual([window.localStorage.getItem(b), window.localStorage.getItem(key)], [unread, text]);

  // A record that names a starter, and one whose system can't be read: copies, and what is there stays.
  const rid = key.slice(recoveryKey.length);
  for (const [system, there] of [[starters[0].id, {}], ["b", { [b]: "{oops" }], ["b", { [b]: "{oops", [systemKey + rid]: "{oops" }]]) {
    await start({ ...there, [key]: JSON.stringify({ ...good, system, base: undefined, recovered: "x" }) });
    await openPanel();
    assert.deepEqual(systemNames(), [...starterNames, "B copy"]);
    await click(button("Save recovered work"));
    for (const [other, was] of Object.entries(there)) assert.equal(window.localStorage.getItem(other), was);
    await done();
  }
  assert.deepEqual(errors.splice(0), []);
});

test("recovery: the first version's design is still taken in once, with and without work that was not saved", async () => {
  const old = { [storageKey]: JSON.stringify({ design: create(), sel: "button", catalog: list.length }) };
  // Not changed: it is safe where it is, and comes from there again.
  let room;
  await start(old, () => { room = failing(); });
  assert.match(said(), /“My design” is not saved/);
  room();
  assert.deepEqual(records(await leave()), []);
  // Another system was made, neither could be saved: both come back.
  await start(old, () => { room = failing(); });
  await make("Second");
  room();
  await start(await leave());
  await openPanel();
  assert.deepEqual(systemNames(), [...starterNames, "My design", "Second"]);
  // Deleting the other one does not mark it as taken in, which is not saved yet.
  await start(old, () => { room = failing(key => key.startsWith(systemKey)); });
  await make("Second");
  window.confirm = () => true;
  await click(button("Delete", "header"));
  assert.equal(window.localStorage.getItem(startersKey), null);
  // Changed: the work stands for it, and there is no second one.
  await start(old, () => { room = failing(); });
  await type($("#t-height"), "50");
  room();
  await start(await leave());
  await openPanel();
  assert.deepEqual(systemNames(), [...starterNames, "My design"]);
  assert.equal(window.localStorage.getItem(startersKey), null, "not done before the work is saved");
  await click(button("Save recovered work"));
  await again();
  await openPanel();
  assert.deepEqual([own(), systemNames()], [{ "My design": 50 }, [...starterNames, "My design"]]);
  // Deleted, saved or not, it stays away.
  for (const save of [false, true]) {
    await start(old, () => { room = failing(); });
    await type($("#t-height"), "50");
    room();
    await start(await leave());
    if (save) await click(button("Save recovered work"));
    await openPanel();
    window.confirm = () => true;
    await click(button("Delete", "header"));
    await again();
    await openPanel();
    assert.deepEqual([own(), systemNames()], [{}, starterNames]);
  }
  assert.deepEqual(errors.splice(0), []);
});

test("systems: a warning that comes with the page is put into a live region that was there before", async () => {
  await open("landing");
  failing();
  await click($('[aria-label="Table: open in the studio"]'));
  await click($('[aria-label="Use #2563eb"]'));
  await click($$("a").find(e => e.textContent === "Open the studio"));
  let region, first;
  new window.MutationObserver(() => {
    const now = $("header + [role=status]");
    if (now && now !== region) { region = now; first = now.textContent; }
  }).observe(window.document.body, { childList: true, subtree: true });
  window.document.body.append(Object.assign(window.document.createElement("div"), { id: "next" }));
  window.start("studio", sources, "next");
  await until(() => /not saved/.test(region?.textContent), "the warning");
  assert.equal(first, "", "the region comes first and its text later, which is a change that screen readers hear of");
  assert.deepEqual(errors.splice(0), []);
});

/** The agent's server: each request of the open page waits here until the test sends a command. */
function agentServer() {
  const requests = [];
  let answer;
  window.fetch = (url, { headers, body, signal }) => new Promise((done, fail) => {
    const respond = (status, value) => done({ status, ok: status < 300, json: async () => window.JSON.parse(JSON.stringify(value)) });
    signal.addEventListener("abort", () => fail(new Error("aborted")));
    const request = { url, key: headers.Authorization, ...JSON.parse(body) };
    requests.push(request);
    if (request.hello) respond(204); else answer = respond;
  });
  const send = async (command, more) => { answer(200, { id: requests.length, command, ...more }); await settled(); return requests.at(-1).done; };
  return { requests, send };
}

test("agent: asks first, then carries out commands as undoable edits, and disconnects", async () => {
  await open("studio");
  assert.equal($('[aria-label="AI agent"]'), null);
  const help = $("#agent-help");
  assert.equal(button("Connect agent", "header").getAttribute("popovertarget"), help.id);
  await click(button("Copy Claude Code command", "#agent-help"));
  assert.equal(clipboard, "claude mcp add bambiui -- npx -y bambiui@latest mcp");
  for (const [name, text] of [["Codex", "codex mcp add"], ["Cursor", ".cursor/mcp.json"], ["VS Code", "as .mcp.json"]]) {
    await click(button(name, "#agent-help"));
    assert.ok(help.textContent.includes(text), name);
  }
  const { requests, send } = agentServer();
  const bar = () => $('[aria-label="AI agent"]')?.textContent;
  const note = () => $$('[role="status"]').at(-1).textContent;

  window.location.hash = "#agent=5123.0123456789abcdefKEY";
  await until(() => $('[aria-label="AI agent"]'), "the question before connecting");
  await settled(); // nothing may follow the question
  assert.match(bar(), /Connect only if you asked it to/);
  assert.deepEqual([requests.length, window.location.hash], [0, ""], "nothing is contacted, and the key left the address");
  await click(button("Connect", '[aria-label="AI agent"]'));
  assert.equal(bar(), undefined, "the question is answered");
  assert.ok(button("Agent connected", "header"));
  assert.equal(note(), "Agent connected.");
  assert.deepEqual([requests[0].url, requests[0].key], ["http://127.0.0.1:5123/", "Bearer 0123456789abcdefKEY"]);

  const { reply } = await send({ type: "patch", changes: { components: { badge: { height: 30 } } } });
  assert.deepEqual([reply.name, reply.changed.length], ["Fawn copy", 1], "a starter stays as it is");
  assert.match(css(), /--bui-badge-height: 30px/);
  assert.equal(saved().sel, "badge", "shows what changed");
  assert.equal(note(), "Agent changed badge.height.");
  assert.match(help.textContent, /Last: changed badge\.height\./);
  await click(button("Undo"));
  assert.doesNotMatch(css(), /--bui-badge-height: 30px/);

  const before = css();
  assert.match((await send({ type: "patch", changes: { components: { badge: { height: 9999 } } } })).error, /badge\.height/);
  assert.match((await send({ type: "create", code: "bui1_zz" })).error, /damaged/);
  assert.match((await send({ type: "nope" })).error, /does not know/);
  assert.equal(css(), before);
  const design = create();
  design.components.button = { height: 50 };
  await click(button("Color", "nav"));
  await type($("#brand-hex"), "#12");
  assert.equal((await send({ type: "create", name: "Calm", code: encode(design) })).reply.name, "Calm");
  assert.ok(stored().Calm && css().includes("--bui-button-height: 50px"));
  assert.equal($("#brand-hex").value, create().foundation.color.source, "an unfinished color stays out of the new system");

  // The tab slept, and the agent was told that its command failed.
  const known = Object.keys(stored());
  await wait(20); // real time has to pass: more than the 5 ms below
  const late = await send({ type: "create", name: "Late", code: encode(design) }, { within: 5 });
  assert.deepEqual(Object.keys(stored()), known, "an expired command changes nothing");
  assert.match(late.error, /too late, so it did nothing/);
  assert.equal((await send({ type: "create", name: "In time", code: encode(design) }, { within: 15_000 })).reply.name, "In time");

  const kept = window.sessionStorage.length;
  await click(button("Disconnect", "#agent-help"));
  assert.ok(button("Connect agent", "header"));
  assert.deepEqual([bar(), window.sessionStorage.length], [undefined, kept - 1]);
});

test("agent: focus goes on when its control leaves, and a field in use keeps it", async () => {
  await open("studio");
  const bar = '[aria-label="AI agent"]', now = () => { const e = window.document.activeElement; return e.id || e.getAttribute("aria-label"); };
  const ask = async () => { window.location.hash = "#agent=5123.0123456789abcdefKEY"; await until(() => /Connect only/.test($(bar)?.textContent), "the question"); await settled(); };
  const use = async text => { const control = button(text, bar); control.focus(); await click(control); };
  let answer;
  window.fetch = () => new Promise((done, fail) => { answer = status => status ? done({ status, ok: status < 300 }) : fail(new Error("gone")); });
  // Another bar of the same look, before this one.
  const other = window.document.createElement("div");
  await ask();
  other.className = $(bar).className;
  $("main").after(other);
  await use("Connect");
  assert.equal(now(), "AI agent", "Connect leaves the bar");
  await use("Cancel");
  assert.equal(now(), "Connect agent");
  await ask();
  await use("Connect");
  answer(500);
  await until(() => button("Try again", bar), "the failed connection");
  await use("Try again");
  assert.equal(now(), "AI agent", "Try again leaves the bar too");
  answer(500);
  await until(() => button("Close", bar), "the failed connection");
  await use("Close");
  assert.equal(now(), "Connect agent");

  await click(button("Color", "nav"));
  await ask();
  await use("Connect");
  const connected = answer, field = $("#brand-hex");
  field.focus();
  await type(field, "#12");
  connected(204);
  await until(() => button("Agent connected", "header"), "the connection");
  await settled();
  assert.deepEqual([now(), field.value], ["brand-hex", "#12"], "a connection takes no focus from a field");
});

test("agent: its bar comes into view, but not while a field or a popup is in use", async () => {
  await open("studio");
  const bar = '[aria-label="AI agent"]', scrolls = [], scroll = window.Element.prototype.scrollIntoView;
  window.Element.prototype.scrollIntoView = function () { if (this.matches(bar)) scrolls.push(this.querySelector("p").textContent.split(/[ .]/)[0]); };
  let answer;
  window.fetch = () => new Promise(done => { answer = status => done({ status, ok: status < 300 }); });
  try {
    for (const [status, text] of [[500, "No"], [409, "The"]]) for (const place of ["", "#t-height", "[data-variant-name] input", "[data-base-ui-portal] button", '[aria-label="Design systems"] button']) {
      window.location.hash = "#agent=5123.0123456789abcdefKEY";
      await until(() => /Connect only/.test($(bar)?.textContent), "the question");
      await click(button("Connect", bar));
      await click(button(place.startsWith("[data-variant") ? "Input" : "Button", "nav"));
      if (place.startsWith('[aria')) await openPanel();
      const popup = window.document.createElement("div");
      popup.setAttribute("data-base-ui-portal", "");
      popup.append(window.document.createElement("button"));
      window.document.body.append(popup);
      window.document.activeElement.blur();
      if (place) $(place).focus();
      scrolls.length = 0;
      answer(status);
      await until(() => $(bar)?.textContent.startsWith(text), "the end of the connection");
      await settled();
      assert.deepEqual(scrolls, place ? [] : [text], `${status}, in use: ${place || "nothing"}`);
      popup.remove();
      await click(button("Close", bar));
    }
  } finally { window.Element.prototype.scrollIntoView = scroll; }
});

test("agent: a change to the token in use, or a new system, moves focus instead of losing it", async () => {
  await open("studio");
  const { send } = agentServer(), now = () => window.document.activeElement;
  window.location.hash = "#agent=5123.0123456789abcdefKEY";
  await until(() => $('[aria-label="AI agent"]'), "the question");
  await click(button("Connect", '[aria-label="AI agent"]'));
  await type($("#t-radius"), "custom");
  $('[aria-label="radius value"]').focus();
  await send({ type: "patch", changes: { components: { button: { radius: "full" }, badge: { height: 30 } } } });
  assert.deepEqual([now().id, saved().sel], ["t-radius", "button"]);
  await send({ type: "create", name: "Calm", code: encode(create()) });
  assert.equal(now().textContent, "Button properties");
  await click(button("Input", "nav"));
  const example = $("[data-variant-name] input");
  example.focus();
  await send({ type: "patch", changes: { components: { badge: { height: 30 } } } });
  assert.ok(now() === example && saved().sel === "input", "a field of an example is in use too");
  example.blur();
  await send({ type: "patch", changes: { components: { badge: { height: 31 } } } });
  assert.equal(saved().sel, "badge");
  assert.deepEqual(errors.splice(0), []);
});

test("studio: every refused entry says what is valid and what stays, until the next one", async () => {
  await open("studio");
  const said = () => $$("[role=alert]").map(e => e.textContent), refuse = async (field, text) => { await type(field, text, true); return said().join(); };
  assert.equal(await refuse($("#t-height"), ""), "height must be a number from 24 to 64. It is still 40.");
  assert.equal($("#t-height").getAttribute("aria-describedby"), $("[role=alert]").id);
  await type($("#t-height"), "41");
  assert.deepEqual(said(), [], "gone with the next entry");
  await refuse($("#t-height"), "7");
  await click(button("Undo"));
  assert.deepEqual([said(), $("#t-height").value], [[], "40"], "gone with another value");
  await type($("#t-fontFamily"), "custom");
  assert.match(await refuse($('[aria-label="fontFamily names"]'), "9;x"), /^fontFamily must be font names .* It is still /);
  await click(button("Type", "nav"));
  assert.match(await refuse($("#f-fontWeight"), "450.5"), /^fontWeight must be a whole number from 100 to 900\. It is still 400\.$/);
  await click(button("Color", "nav"));
  assert.match(await refuse($("#c-primary"), "red"), /^primary must be a color such as #1a2b3c\. It is still #/);
  const press = async key => { $("#c-primary").dispatchEvent(new window.KeyboardEvent("keydown", { key, bubbles: true })); await settled(); };
  await type($("#c-primary"), "#12");
  await press("Enter");
  assert.equal(said().length, 1, "Enter answers as leaving does");
  await press("Escape");
  assert.deepEqual(said(), []);
  await openPanel();
  assert.match(await refuse($("#system-name"), "  "), /^This can't be empty\. It is still Fawn copy\.$/);
  assert.deepEqual(errors.splice(0), []);
});

test("agent: a link that the page has already written over still asks, once", async () => {
  await open("studio");
  const { requests } = agentServer(), bar = () => $('[aria-label="AI agent"]')?.textContent;
  // What the listener finds when Next.js writes the address between a link and its event. The browser smoke has the real thing.
  const arrive = hash => { window.dispatchEvent(new window.HashChangeEvent("hashchange", { newURL: `http://localhost/${hash}` })); return settled(); };
  for (const hash of ["", "#agent=5123.short", "#agent=http://example.com", "#other"]) { await arrive(hash); assert.equal(bar(), undefined, `${hash} is no link`); }
  await arrive("#agent=5123.0123456789abcdefKEY");
  assert.match(bar() ?? "", /Connect only if you asked it to/);
  await click(button("Not now", '[aria-label="AI agent"]'));
  await arrive("");
  assert.deepEqual([bar(), requests.length, window.location.hash], [undefined, 0, ""], "answered once, and nothing was contacted");
  assert.deepEqual(errors.splice(0), []);
});

test("agent: a command that names a system applies to that one or to nothing", async () => {
  const a = `${systemKey}a`, record = (name, created) => JSON.stringify({ name, created, design: create(), catalog: list.length });
  await open("studio", { [a]: record("Alpha", 1), [`${systemKey}b`]: record("Beta", 2), [viewKey]: { active: "b", sel: "button" } });
  const { send } = agentServer(), height = n => ({ components: { button: { height: n } } }), heights = () => Object.fromEntries(Object.entries(stored()).map(([name, { design }]) => [name, design.components.button?.height]));
  window.location.hash = "#agent=5123.0123456789abcdefKEY";
  await until(() => $('[aria-label="AI agent"]'), "the question before connecting");
  await click(button("Connect", '[aria-label="AI agent"]'));

  const beta = (await send({ type: "read" })).reply;
  assert.deepEqual([beta.name, beta.system], ["Beta", "b"]);
  await choose("Alpha");
  for (const type of ["patch", "patch", "read"]) {
    const { reply, error } = await send({ type, changes: height(60), system: "b" });
    assert.deepEqual(heights(), { Alpha: undefined, Beta: undefined });
    assert.equal(reply, undefined, "nothing for a copy either");
    assert.match(error, /“Alpha” is open in the studio now/);
  }
  // Deleted in another tab, without an event: a frozen tab hears nothing.
  window.localStorage.removeItem(a);
  for (let i = 0; i < 2; i++) assert.match((await send({ type: "patch", changes: height(60), system: "a" })).error, /“Beta” is open in the studio now/);
  assert.deepEqual(heights(), { Beta: undefined });
  assert.equal((await send({ type: "patch", changes: height(44), system: "b" })).reply.system, "b");
  assert.equal((await send({ type: "patch", changes: height(46) })).reply.name, "Beta", "CLI 0.5.0 names none");

  // Commands sent before the agent heard of the copy still name the starter.
  await choose("Fawn");
  const fawn = (await send({ type: "read" })).reply.system, copy = (await send({ type: "patch", changes: height(50), system: fawn })).reply;
  assert.equal(copy.name, "Fawn copy");
  assert.equal((await send({ type: "patch", changes: height(51), system: fawn })).reply.system, copy.system);
  assert.deepEqual(heights(), { Beta: 46, "Fawn copy": 51 }, "one copy");
  // Once it has read the starter again, that is the one it means.
  await choose("Fawn");
  assert.equal((await send({ type: "read" })).reply.system, fawn);
  await choose("Fawn copy");
  assert.match((await send({ type: "patch", changes: height(52), system: fawn })).error, /“Fawn copy” is open/);
  assert.equal(heights()["Fawn copy"], 51);
  assert.deepEqual(errors.splice(0), []);
});

test("agent: the answer says when a change was not saved", async () => {
  await open("studio");
  const { send } = agentServer(), change = n => send({ type: "patch", changes: { components: { badge: { height: n } } } });
  window.location.hash = "#agent=5123.0123456789abcdefKEY";
  await until(() => $('[aria-label="AI agent"]'), "the question before connecting");
  await click(button("Connect", '[aria-label="AI agent"]'));
  assert.ok(!(await change(30)).reply.unsaved);
  const room = failing();
  assert.equal((await change(31)).reply.unsaved, true);
  assert.equal((await send({ type: "create", name: "Calm", code: encode(create()) })).reply.unsaved, true);
  assert.match(said(), /“Fawn copy” and “Calm” are not saved/);
  room();
  assert.ok(!(await change(32)).reply.unsaved);
  await allSaved();
  assert.deepEqual(errors.splice(0), []);
});

test("export: a design code can replace the open system or become a new one", async () => {
  const design = create();
  design.foundation.color.source = "#2563eb";
  await open("studio");
  await click($$("header button").find(e => e.textContent === "Export"));
  await type($("textarea"), encode(design));
  await click(button("Load as new system"));
  assert.equal(trigger().textContent, "Loaded system");
  assert.equal(await source(), "#2563eb");
  await choose("Fawn");
  assert.equal(await source(), create().foundation.color.source);
  assert.equal(button("Load"), undefined, "a starter can't be replaced");
  await make("Mine");
  await type($("textarea"), encode(design));
  await click(button("Load"));
  assert.equal(stored().Mine.design.foundation.color.source, "#2563eb");
  await click(button("Design"));
  await click(button("Undo"));
  assert.equal(await source(), create().foundation.color.source);
  assert.deepEqual(errors.splice(0), []);
});

test("export: the largest design loads as a new system, as a code and as a file, and one over the limit is refused with its size", async () => {
  const design = largest(), { json } = files(design), message = () => $('main [role="status"]').textContent;
  await open("studio");
  await click($$("header button").find(e => e.textContent === "Export"));
  for (const [n, text] of [encode(design), json, spacious(json)].entries()) {
    await type($("textarea"), text);
    await click(button("Load as new system"));
    const name = n ? `Loaded system ${n + 1}` : "Loaded system";
    assert.equal(message(), `Loaded as “${name}”.`);
    assert.deepEqual(stored()[name].design, design);
  }
  const before = stored();
  await type($("textarea"), json.replace("{", `{${" ".repeat(200_000)}`));
  await click(button("Load as new system"));
  assert.match(message(), /Could not load this\..+ Details: too long, with 2\d\d,\d{3} characters of at most 200,000$/);
  assert.deepEqual(stored(), before, "nothing is stored");
  assert.deepEqual(errors.splice(0), []);
});

test("starters: the first real change makes a copy, and the starter stays", async () => {
  await open("studio");
  await openPanel();
  assert.deepEqual(systemNames(), starterNames);
  assert.equal($("#system-name"), null, "a starter can't be renamed");
  assert.ok(!button("Delete", "header") && !button("Reset all"));
  await choose("Flint");
  assert.match(css(), /--bui-button-height: 32px/);
  const color = await source();
  await brand(color);
  assert.deepEqual(stored(), {}, "setting the same value is no change");
  await edits(799, ...["33", "34", "35"].map(value => () => type($("#t-height"), value)));
  assert.equal(trigger().textContent, "Flint copy");
  assert.match($$('[role="status"]').at(-1).textContent, /Created “Flint copy”\. Flint stays as it was\./);
  assert.deepEqual(Object.keys(stored()), ["Flint copy"], "one drag makes one copy");
  assert.match(css(), /--bui-button-height: 35px/);
  await click(button("Undo"));
  assert.match(css(), /--bui-button-height: 32px/, "one drag is one undo step");
  await brand("#111111");
  await make("Mine", "Duplicate");
  await reload("studio");
  await click(button("Reset all"));
  assert.equal(await source(), color, "a copy of a copy resets to the starter too");
  await choose("Flint");
  assert.equal(await source(), color);
  await brand("#222222");
  assert.equal(trigger().textContent, "Flint copy 2");
  await openPanel();
  assert.deepEqual(systemNames(), [...starterNames, "Flint copy", "Mine", "Flint copy 2"]);
  assert.deepEqual(errors.splice(0), []);
});

test("starters: records of when they were editable are kept if changed, hidden if not", async () => {
  const record = ({ was, name, design }, created, change = () => {}) => { const d = design(); change(d); return [systemKey + was, JSON.stringify({ name, created, design: d, catalog: list.length })]; };
  const [fawn, moss, flint] = starters;
  const old = Object.fromEntries([record(fawn, 0), record(moss, 1, d => { d.foundation.color.source = "#2563eb"; }), record(flint, 2)]);
  await open("studio", { ...old, [startersKey]: "1", [viewKey]: { active: "flint" } });
  assert.equal(trigger().textContent, "Flint", "an untouched one opens as the starter");
  await openPanel();
  assert.deepEqual(systemNames(), [...starterNames, "Moss copy"]);
  for (const [key, text] of Object.entries(old)) assert.equal(window.localStorage.getItem(key), text, "nothing is rewritten by a visit");
  await choose("Moss copy");
  assert.equal(await source(), "#2563eb");
  await click(button("Reset all"));
  assert.equal(await source(), moss.design().foundation.color.source);
  await reload("studio");
  assert.equal(trigger().textContent, "Moss copy");
  await open("studio", { ...Object.fromEntries([record(fawn, 0, d => { d.components.button = { height: 44 }; })]), [startersKey]: "1" });
  assert.equal(trigger().textContent, "Fawn copy", "the work of someone who never switched is open");
  assert.match(css(), /--bui-button-height: 44px/);
  assert.deepEqual(errors.splice(0), []);
});

test("studio: a component's panel lists what is hard to read, in both modes, and changes no color", async () => {
  const panel = async (sel, components) => {
    const design = { ...create(), components };
    await open("studio", { [systemKey + "a"]: { name: "Mine", created: 1, catalog: list.length, design }, [viewKey]: { active: "a", sel } });
    for (let i = 0; i < 100 && !$$("h2").some(e => e.textContent === `${list.find(({ id }) => id === sel).name} properties`); i++) await wait(50);
    const heading = $$("h2").find(e => e.textContent === "Hard to read"), rows = [];
    for (let at = heading?.nextElementSibling; at && at.localName !== "details"; at = at.nextElementSibling) rows.push(at.textContent);
    assert.deepEqual(saved().design.components, components);
    // The agent's answer about the same design names the same pairs, modes and ratios.
    const told = lowContrast({ ...design, include: [sel] }).map(line => line.replace(/^(.+) on (.+) in (\w+) mode: .+ is ([\d.]+):1$/, "$1 / $2, $3$4 too low"));
    assert.deepEqual(rows.slice(1).sort(), told.sort(), `${sel}: the panel and the agent`);
    return rows;
  };
  const [intro, ...table] = await panel("table", { table: { selectedBg: "#111111" } });
  assert.equal(intro, "Text should reach at least 4.5:1, graphics and icons 3:1.");
  assert.equal(table.length, 1);
  assert.match(table[0], /^table\.text \/ table\.selectedBg, light1\.\d\d too low$/);
  assert.match((await panel("toast", { toast: { error: "#ffcccc" } })).at(-1), /^toast\.error \/ toast\.bg, light1\.\d\d too low$/);
  assert.match((await panel("toast", { toast: { error: "#330000" } })).at(-1), /^toast\.error \/ toast\.bg, dark1\.\d\d too low$/, "in the mode that is not shown");
  assert.deepEqual(await panel("tabs", { tabs: { tabBg: "#000000", tabActiveBg: "#000000", text: "#ffffff", textActive: "#ffffff" } }), []);
  assert.ok((await panel("accordion", { accordion: { bg: "#ffffff", triggerHover: "#ffffff", icon: "#cccccc" } })).some(row => /^accordion\.icon \/ accordion\.bg, light1\.\d\d too low$/.test(row)), "an icon");
  assert.deepEqual(await panel("button", {}), []);
});
