#!/usr/bin/env node
// Drives the production build in Chromium: pnpm build and pnpm build:cli, then CHROME_PATH=… pnpm test:browser [--screenshots] [pages] [components] [studio] [frozen]
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { rmSync } from "node:fs";
import { mkdir, mkdtemp, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createInterface } from "node:readline";
import { fileURLToPath } from "node:url";
import { productTitle } from "../app/product-copy.ts";
import { contrastRatio, create, files, list } from "../app/token-studio/core.ts";
import { withSourceBrowser } from "./source-browser-session.mjs";

const root = fileURLToPath(new URL("../", import.meta.url)), shots = join(root, ".next/browser-review");
const screenshots = process.argv.includes("--screenshots");
if (screenshots) await mkdir(shots, { recursive: true });
const downloads = await mkdtemp(join(tmpdir(), "bambiui-downloads-"));
// Stopped from outside, the sessions still close their browsers on exit.
for (const signal of ["SIGINT", "SIGTERM", "SIGHUP"]) process.once(signal, () => { rmSync(downloads, { recursive: true, force: true }); process.exit(1); });
const q = selector => `document.querySelector(${JSON.stringify(selector)})`;

/** What every session works with: the page, waiting for it, and the keyboard. */
const tools = ({ send, evaluate, wait, click, origin }) => {
  const frame = () => evaluate("new Promise(done => requestAnimationFrame(() => requestAnimationFrame(() => done(true))))");
  const size = async (width, height = 900) => { await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: false }); await frame(); };
  const open = async (path, ready) => { await send("Page.navigate", { url: origin + path }); await wait(`location.pathname === ${JSON.stringify(path)} && document.readyState === "complete" && ${ready}`); await evaluate("document.fonts.ready.then(() => true)"); await frame(); };
  const shot = async name => { if (screenshots) { await frame(); await writeFile(join(shots, `${name}.png`), Buffer.from((await send("Page.captureScreenshot", { format: "png", optimizeForSpeed: true })).data, "base64")); } };
  /** Clicks the visible control with this exact text or accessible label. */
  const press = async (text, scope = "body") => {
    await evaluate(`(() => { document.querySelector("[data-smoke]")?.removeAttribute("data-smoke");
      const e = [...document.querySelectorAll(${JSON.stringify(`${scope} button, ${scope} a, ${scope} [role=combobox]`)})].find(e => (e.textContent.trim() === ${JSON.stringify(text)} || e.getAttribute("aria-label") === ${JSON.stringify(text)}) && e.checkVisibility());
      if (!e) throw Error("No control: " + ${JSON.stringify(text)}); e.setAttribute("data-smoke", ""); })()`);
    await click("[data-smoke]");
    await frame();
  };
  const noSideScroll = async label => assert.ok(await evaluate("document.documentElement.scrollWidth <= innerWidth"), `${label}: no sideways scroll`);
  /** One frame is enough here: a picture waits for the next one itself. */
  const soon = () => evaluate("new Promise(done => requestAnimationFrame(() => done(true)))");
  const codes = { Tab: 9, Enter: 13, Escape: 27, End: 35, Home: 36, ArrowLeft: 37, ArrowUp: 38, ArrowRight: 39, ArrowDown: 40, Backspace: 8, Shift: 16, F6: 117, F10: 121, " ": 32 };
  /** A real key press. "Shift+Tab" holds Shift down. */
  const tap = async name => {
    const shift = name.startsWith("Shift+"), key = shift ? name.slice(6) : name, text = key === "Enter" ? "\r" : key.length === 1 ? key : undefined;
    for (const type of ["keyDown", "keyUp"]) await send("Input.dispatchKeyEvent", { type, key, code: key === " " ? "Space" : /^[a-z]$/i.test(key) ? `Key${key.toUpperCase()}` : key, windowsVirtualKeyCode: codes[key] ?? key.toUpperCase().charCodeAt(0), modifiers: shift ? 8 : 0, ...(type === "keyDown" && text && { text }) });
    await soon();
  };
  const media = async features => { await send("Emulation.setEmulatedMedia", { features: Object.entries(features).map(([name, value]) => ({ name, value })) }); await soon(); };
  const show = async name => { await evaluate(`[...document.querySelectorAll("nav button")].find(e => e.textContent.trim() === ${JSON.stringify(name)}).click()`); await wait(`[...document.querySelectorAll("h2")].some(e => e.textContent === ${JSON.stringify(name)})`); };
  const system = async name => { await click("header button[aria-expanded]"); await click(`header ul button[title="${name}"]`); await wait(`${q("header button[aria-expanded]")}.title === "${name}"`); };
  return { frame, size, open, shot, press, noSideScroll, soon, tap, media, show, system };
};
const check = async (name, task) => { try { await task(); console.log(`PASS ${name}`); } catch (error) { console.log(`FAIL ${name}`); throw error; } };

/*
 * The keyboard pattern of every interactive family: the variant, then a key and what it has to lead to, in turn. The keys are real, and the
 * first Tab enters the variant from its start. A family with a Tab stop and no row fails, and so does a row whose family has none.
 *
 * What to expect: `focus("Bold")` is on the control with this name, `active("Fig")` is the highlighted option while focus may be elsewhere,
 * `has(".x")` finds something in the variant, `popup(".x")` finds it in an open popup, and `value()` is what the focused control holds.
 * An arrow key that moves focus or the highlight also has to move it the way it points.
 */
const keyboard = {
  button: [["Default", "Tab", `focus("Save changes")`], ["FocusableWhenDisabled", "Tab", `focus("Saving") && has("[aria-disabled=true]")`], ["RenderedAsDiv", "Tab", `focus("Custom element") && has("[role=button]")`]],
  toggle: [["Default", "Tab", `focus("Pin") && !has("[data-pressed]")`, " ", `has("[aria-pressed=true]")`, "Enter", `has("[aria-pressed=false]")`]],
  "toggle-group": [
    ["Default", "Tab", `focus("List")`, "ArrowRight", `focus("Grid") && !has("[data-pressed]:focus")`, " ", `has("[aria-pressed=true]:focus")`, "End", `focus("Map")`, "Home", `focus("List")`],
    ["Vertical", "Tab", `focus("List")`, "ArrowDown", `focus("Grid")`, "ArrowUp", `focus("List")`],
  ],
  toolbar: [
    ["Default", "Tab", `focus("Bold")`, "ArrowRight", `focus("Italic")`, "ArrowRight", `focus("Quote")`, "ArrowLeft", `focus("Italic")`],
    ["Vertical", "Tab", `focus("Bold")`, "ArrowDown", `focus("Italic")`, "ArrowDown", `focus("Quote")`],
    ["WithLink", "Tab", `focus("Share")`, "ArrowRight", `focus("Edited today")`],
    ["WithInput", "Tab", `focus("Go to")`, "ArrowRight", `focus("Page number")`],
    ["WithToggleGroup", "Tab", `focus("Left")`, "ArrowRight", `focus("Center")`, " ", `has("[aria-pressed=true]:focus")`],
  ],
  input: [["Default", "Tab", `focus("Search projects")`, "a", `value() === "a"`], ["ReadOnly", "Tab", `focus("Invoice")`, "a", `value() === "INV-0042"`]],
  field: [["Required", "Tab", `focus("Company") && !has(".bui-field-error")`, "a", `value() === "a"`, "Backspace", `value() === ""`, "Tab", `has("[aria-invalid=true]") && has(".bui-field-error")`]],
  fieldset: [["Default", "Tab", `focus("Company")`, "Tab", `focus("Tax ID")`]],
  form: [["Default", "Tab", `focus("Website")`, "Enter", `has(".bui-field-error") && has("[aria-invalid=true]:focus")`, "Tab", `focus("Submit")`]],
  "number-field": [
    ["Default", "Tab", `focus("Quantity")`, "ArrowUp", `value() === "5"`, "ArrowDown", `value() === "4"`],
    ["MinAndMax", "Tab", `focus("Quantity")`, "End", `value() === "5"`, "ArrowUp", `value() === "5"`, "Home", `value() === "0"`],
  ],
  "otp-field": [["FourDigits", "Tab", `focus("Verification code")`, "1", `focus("Character 2 of 4")`, "2", `focus("Character 3 of 4")`, "ArrowLeft", `focus("Character 2 of 4") && value() === "2"`, "Backspace", `!has(".bui-otp-field-input:nth-of-type(3)[value='2']")`]],
  checkbox: [["Unchecked", "Tab", `focus()`, " ", `has("[aria-checked=true]:focus")`, " ", `has("[aria-checked=false]:focus")`], ["ReadOnly", "Tab", `focus()`, " ", `has("[aria-checked=true]:focus")`]],
  "checkbox-group": [["Default", "Tab", `focus("All permissions") && has("[aria-checked=mixed]:focus")`, " ", `has("[aria-checked=true]:focus") && !has("[aria-checked=false]")`, "Tab", `focus("read")`, " ", `has("[aria-checked=mixed]")`]],
  "radio-group": [
    ["Default", "Tab", `focus("Monthly")`, "ArrowDown", `focus("Yearly") && has("[aria-checked=true]:focus")`, "ArrowUp", `focus("Monthly") && has("[aria-checked=true]:focus")`],
    ["Horizontal", "Tab", `focus("Monthly")`, "ArrowRight", `focus("Yearly") && has("[aria-checked=true]:focus")`],
    ["NothingSelected", "Tab", `focus("Monthly") && !has("[aria-checked=true]")`, " ", `has("[aria-checked=true]:focus")`],
  ],
  switch: [["Off", "Tab", `focus()`, " ", `has("[aria-checked=true]:focus")`, "Enter", `has("[aria-checked=false]:focus")`]],
  slider: [
    ["Default", "Tab", `focus("Volume") && value() === "64"`, "ArrowRight", `value() === "65"`, "ArrowLeft", `value() === "64"`, "Home", `value() === "0"`, "End", `value() === "100"`],
    ["Range", "Tab", `focus("Lowest price")`, "Tab", `focus("Highest price")`, "ArrowLeft", `value() === "69"`],
    ["Vertical", "Tab", `focus("Volume")`, "ArrowUp", `value() === "61"`],
  ],
  select: [["Default", "Tab", `focus("City")`, "Enter", `active("Istanbul")`, "ArrowDown", `active("Ankara")`, "Enter", `!popup("*") && focus("City") && text() === "Ankara"`, "ArrowDown", `active("Ankara")`, "Escape", `!popup("*") && focus("City")`]],
  combobox: [
    ["Default", "Tab", `focus("Fruit") && value() === "Fig"`, "ArrowDown", `popup("[role=listbox]")`, "ArrowDown", `active()`, "Escape", `!popup("*") && focus("Fruit")`],
    ["Grouped", "Tab", `focus("Fruit")`, "z", `popup(".bui-combobox-empty")`],
    ["AutoHighlight", "Tab", `focus("Fruit")`, "c", `active("Cherry")`, "Enter", `!popup("*") && value() === "Cherry"`],
    ["Multiple", "Tab", `focus("Fruits")`, "ArrowLeft", `focus("Fig")`, "Backspace", `!has(".bui-combobox-chip") && focus("Fruits")`],
    ["SearchInsidePopup", "Tab", `focus("Fruit")`, "Enter", `focus("Search fruit")`, "Escape", `!popup("*") && focus("Fruit")`],
  ],
  autocomplete: [["Default", "Tab", `focus("Search tags")`, "b", `popup("[role=listbox]")`, "ArrowDown", `active("accessibility")`, "Enter", `!popup("*") && value() === "accessibility"`], ["InlineCompletion", "Tab", `focus("Search tags")`, "d", `popup("[role=listbox]")`, "ArrowDown", `active("design") && value() === "design"`, "Escape", `!popup("*")`], ["Default", "Tab", `focus("Search tags")`, "z", `popup(".bui-autocomplete-empty")`]],
  menu: [
    ["Default", "Tab", `focus("Actions")`, "Enter", `active("Rename")`, "ArrowDown", `active("Duplicate")`, "End", `active("Delete")`, "Home", `active("Rename")`, "Escape", `!popup("*") && focus("Actions")`, "ArrowDown", `active("Rename")`, "Enter", `!popup("*") && focus("Actions")`],
    ["CheckboxItems", "Tab", `focus("Actions")`, "Enter", `active("Rulers")`, "ArrowDown", `active("Grid")`, " ", `popup("[aria-checked=true][data-highlighted]")`, "Escape", `!popup("*")`],
  ],
  "context-menu": [["Default", "Tab", `focus("Actions")`, "Enter", `active("Copy")`, "ArrowDown", `active("Paste")`, "Escape", `!popup("*") && focus("Actions")`]],
  menubar: [
    ["Default", "Tab", `focus("File")`, "ArrowRight", `focus("Edit")`, "Enter", `active("Undo")`, "ArrowDown", `active("Redo")`, "ArrowRight", `popup("[role=menu]") && shown("[role=menuitem]").some(e => words(e) === "Zoom in")`, "Escape", `!popup("*") && focus("View")`],
    ["Vertical", "Tab", `focus("File")`, "ArrowDown", `focus("Edit")`],
  ],
  dialog: [["Default", "Tab", `focus("Open dialog")`, "Enter", `focus("Cancel")`, "Tab", `focus("Save")`, "Tab", `focus("Cancel")`, "Shift+Tab", `focus("Save")`, "Escape", `!popup("*") && focus("Open dialog")`]],
  "alert-dialog": [["Default", "Tab", `focus("Delete project")`, "Enter", `focus("Keep it")`, "Tab", `focus("Delete")`, "Tab", `focus("Keep it")`, "Enter", `!popup("*") && focus("Delete project")`]],
  drawer: [["Default", "Tab", `focus("From the right")`, "Enter", `document.activeElement.matches("[role=dialog]")`, "Tab", `focus("Done")`, "Tab", `focus("Done")`, "Escape", `!popup("*") && focus("From the right")`]],
  popover: [["WithCloseButton", "Tab", `focus("Close button")`, "Enter", `focus("Got it")`, "Enter", `!popup("*") && focus("Close button")`, " ", `focus("Got it")`, "Escape", `!popup("*") && focus("Close button")`]],
  "preview-card": [["Default", "Tab", `focus("Base UI") && popup(".bui-preview-card-popup")`, "Escape", `!popup("*") && focus("Base UI")`]],
  tooltip: [["Default", "Tab", `focus("Hover me") && popup(".bui-tooltip-popup")`, "Escape", `!popup("*") && focus("Hover me")`]],
  toast: [["StaysUntilClosed", "Tab", `focus()`, "Enter", `popup(".bui-toast")`, "F6", `document.activeElement.closest(".bui-toast-viewport")`, "Tab", `document.activeElement.closest(".bui-toast")`, "Escape", `!popup(".bui-toast") && at.contains(document.activeElement)`]],
  tabs: [
    ["Default", "Tab", `focus("General")`, "ArrowRight", `focus("Team") && !has("[aria-selected=true]:focus")`, "Enter", `has("[aria-selected=true]:focus")`, "End", `focus("Billing")`, "Tab", `focus("Members and their roles.")`],
    ["Vertical", "Tab", `focus("General")`, "ArrowDown", `focus("Team")`], ["ActivateOnFocus", "Tab", `focus("General")`, "ArrowRight", `focus("Team") && has("[aria-selected=true]:focus")`],
  ],
  "navigation-menu": [
    ["Default", "Tab", `focus("Product")`, "ArrowRight", `focus("Pricing")`, "ArrowLeft", `focus("Product")`, "Enter", `popup(".bui-navigation-menu-popup")`, "Tab", `document.activeElement.matches("[href='#tokens']")`, "Escape", `!popup("*") && focus("Product")`],
    ["Vertical", "Tab", `focus("Product")`, "ArrowDown", `focus("Pricing")`, "ArrowUp", `focus("Product")`],
  ],
  accordion: [["Default", "Tab", `focus("What is Base UI?") && has("[aria-expanded=true]:focus")`, "Tab", `focus("Will my code change?")`, "Enter", `has("[aria-expanded=true]:focus")`, " ", `has("[aria-expanded=false]:focus")`]],
  collapsible: [["Closed", "Tab", `focus("Recovery keys") && has("[aria-expanded=false]")`, "Enter", `has("[aria-expanded=true]:focus") && has(".bui-collapsible-content")`, " ", `has("[aria-expanded=false]:focus")`]],
  "scroll-area": [["Default", "Tab", `focus() && document.activeElement.scrollTop === 0`, "ArrowDown", `document.activeElement.scrollTop > 0`]],
  card: [["LinkCard", "Tab", `document.activeElement.matches("a.bui-card-link")`], ["WithForm", "Tab", `document.activeElement.matches("input")`, "Tab", `document.activeElement.matches("button")`]],
  item: [["LinkItem", "Tab", `document.activeElement.matches("a.bui-item")`], ["WithMenu", "Tab", `focus()`, "Enter", `active()`, "Escape", `!popup("*") && at.contains(document.activeElement)`]],
  table: [
    ["Sortable", "Tab", `document.activeElement.matches("[role=region]")`, "Tab", `document.activeElement.matches(".bui-table-sort")`, "Enter", `document.activeElement.closest("[aria-sort=ascending]")`, "Enter", `document.activeElement.closest("[aria-sort=descending]")`],
    ["SelectableRows", "Tab", `focus()`, "Tab", `focus()`, " ", `document.activeElement.matches("[aria-checked=true]") && !has("[aria-checked=false]")`],
    ["ExpandableRows", "Tab", `focus()`, "Tab", `has("[aria-expanded=false]:focus")`, "Enter", `has("[aria-expanded=true]:focus")`],
  ],
  badge: [["Removable", "Tab", `document.activeElement.matches(".bui-badge-remove")`, "Enter", `document.querySelectorAll('[data-variant-name="Removable"] .bui-badge-remove').length === 2 && document.activeElement !== document.body`]],
  kbd: [["InTooltip", "Tab", `focus() && popup(".bui-tooltip-popup .bui-kbd")`, "Escape", `!popup("*")`]],
  alert: [["Dismissible", "Tab", `focus("Dismiss")`, "Enter", `!has(".bui-alert") && document.activeElement !== document.body`]],
  empty: [["Default", "Tab", `focus()`, "Tab", `focus()`]],
  spinner: [["InButton", "Tab", `focus()`]],
  breadcrumb: [["Default", "Tab", `focus("Projects")`, "Tab", `focus("Forest house")`], ["Collapsed", "Tab", `focus("Home")`, "Tab", `focus("Show hidden pages")`, "Enter", `active("Clients")`, "ArrowDown", `active("Forest Ltd")`, "Escape", `!popup("*") && focus("Show hidden pages")`]],
  pagination: [["Default", "Tab", `focus("Previous page")`, "Tab", `focus("Page 1")`]],
  "button-group": [["Default", "Tab", `focus("Reply")`, "Tab", `focus("Forward")`], ["SplitButton", "Tab", `focus("Save")`, "Tab", `focus()`, "Enter", `active()`, "Escape", `!popup("*") && at.contains(document.activeElement)`]],
  "input-group": [["Clearable", "Tab", `focus("Filter projects")`, "Tab", `focus("Clear")`, "Enter", `focus("Filter projects") && value() === ""`], ["ShowPassword", "Tab", `document.activeElement.matches("[type=password]")`, "Tab", `focus()`, " ", `has("input[type=text]")`]],
  textarea: [["Default", "Tab", `focus("Note")`, "a", `value() === "a"`, "Enter", `value() === "a\\n"`]],
  "native-select": [["Multiple", "Tab", `focus("Topics")`, "End", `document.activeElement.selectedOptions.length === 1 && document.activeElement.options[document.activeElement.options.length - 1].selected`]],
};

/** Selectors of the exported CSS that nothing in the examples matches, by reason. One that does match, or is gone, fails too. */
const unreached = {
  "Base UI 1.8 never sets this. Harmless, but dead: only Select has the side none, a chip has only the focus, and the direction of a navigation menu is on its root": [
    ...["combobox", "autocomplete", "menu"].map(id => `.bui-${id}-popup[data-side="none"]`), ".bui-combobox-chip[data-highlighted]", '.bui-navigation-menu-list[data-orientation="vertical"]', '.bui-navigation-menu-list[aria-orientation="vertical"]',
  ],
  "The app picks the side of a popup. Each example with an arrow uses one side, and all sides come from one function in the catalog": [
    ...["menu", "popover", "preview-card"].flatMap(id => ["right", "top", "left"].map(side => `.bui-${id}-arrow[data-side="${side}"]`)), ...["bottom", "right", "left"].map(side => `.bui-tooltip-arrow[data-side="${side}"]`),
  ],
  "No example has this state, which Base UI sets for a prop of the app: a disabled option, a current link in the popup. The states checks set the last by hand": [
    ".bui-combobox-item[data-disabled]", ".bui-autocomplete-item[data-disabled]",
    ".bui-navigation-menu-link[data-active]", ".bui-navigation-menu-link[data-active]:focus-visible", ".bui-navigation-menu-link[data-active] .bui-navigation-menu-link-description",
  ],
  "No example puts these parts and variants together. They are for apps that do": [
    ".bui-combobox-separator", ".bui-autocomplete-separator", ".bui-card-media:last-child", '.bui-item[data-variant="filled"]:is(a, button):hover', '.bui-input-group-addon[data-variant="filled"]:last-child',
    '.bui-button-group[data-orientation="vertical"] > .bui-button-group-divider.bui-button-group-divider', '.bui-button-group[data-size="small"] > .bui-button[data-icon]', '.bui-button-group[data-size="large"] > .bui-button[data-icon]',
  ],
  "Such a badge shows only after the last tag is removed, and no check presses it": [
    '.bui-badge:is(a, button):is([data-variant="outline"], [data-variant="ghost"]):active:not(:disabled, [aria-disabled="true"], [data-disabled], [data-readonly])',
  ],
};

/** Runs in the studio's page: what the checks of the components ask of it. */
const probe = `(() => {
  const words = e => (e?.textContent ?? "").replace(/\\s+/g, " ").trim(), live = e => e.closest("[data-variant-name], [data-base-ui-portal]") || e.matches(":root, [data-bui-mode]");
  /** Good enough to tell the controls of an example apart. The names themselves are read from Chrome's accessibility tree. */
  const name = e => { const by = e.getAttribute("aria-labelledby")?.split(" ").map(id => words(document.getElementById(id))).join(" "); return by || e.getAttribute("aria-label") || (e.labels?.length ? words(e.labels[0]) : e.closest("label") && !e.matches("button") ? words(e.closest("label")) : words(e)); };
  const shown = selector => [...document.querySelectorAll("[data-base-ui-portal] " + selector)].filter(e => e.checkVisibility() && !e.matches("[data-ending-style], [data-closed]") && !e.closest("[data-ending-style], [data-closed]"));
  Object.assign(window, { live, shown, words,
    focus: wanted => { const e = document.activeElement; return e !== document.body && live(e) && (wanted === undefined || name(e) === wanted || words(e) === wanted); },
    active: wanted => { const e = shown("[role][data-highlighted]").at(-1); return Boolean(e) && (wanted === undefined || words(e) === wanted); },
    has: selector => Boolean(at.querySelector(selector)),
    popup: selector => (selector === "*" ? shown("[class*='-popup']").length : shown(selector).length) > 0,
    value: () => document.activeElement.value, text: () => words(document.activeElement),
    /** Where the keyboard is: the highlighted option, or else the focus. */
    place: () => { const e = shown("[role][data-highlighted]").at(-1) ?? document.activeElement, r = e.getBoundingClientRect(); return { e, in: e.closest("[role=menu], [role=listbox], [data-variant-name]"), x: r.x + r.width / 2, y: r.y + r.height / 2, left: r.left, right: r.right, top: r.top, bottom: r.bottom }; },
  });
  /** The parts of a selector list, split at the commas outside of brackets and quotes. */
  const parts = list => { const out = [""]; let depth = 0, quote = ""; for (const c of list) { if (quote) quote = c === quote ? "" : quote; else if (c === '"') quote = c; else if ("([".includes(c)) depth++; else if (")]".includes(c)) depth--; if (c === "," && !depth && !quote) out.push(""); else out[out.length - 1] += c; } return out.map(part => part.trim()); };
  const sheet = new CSSStyleSheet();
  sheet.replaceSync(css);
  const rules = list => [...list].flatMap(rule => rule instanceof CSSStyleRule ? parts(rule.selectorText) : rule instanceof CSSKeyframesRule ? [] : rules(rule.cssRules ?? []));
  // A pseudo-element matches when its element does.
  window.all = [...new Set(rules(sheet.cssRules))];
  window.unmatched = new Map(all.map(selector => [selector, selector.replace(/::[-a-z]+(\\([^)]*\\))?/g, "") || "*"]));
  window.scan = () => { for (const [selector, plain] of unmatched) for (const e of document.querySelectorAll(plain)) if (live(e)) { unmatched.delete(selector); break; } };
  // Also what lasts only one frame, such as the first style of an opening popup.
  // Base UI takes data-starting-style of a toast away before anyone else gets to look, so it is put back for the moment of the scan.
  window.observer = new MutationObserver(records => {
    const gone = [...new Set(records.filter(({ attributeName, oldValue }) => attributeName === "data-starting-style" && oldValue !== null).map(({ target }) => target))].filter(e => !e.hasAttribute("data-starting-style"));
    scan();
    if (!gone.length) return;
    gone.forEach(e => e.setAttribute("data-starting-style", ""));
    scan();
    gone.forEach(e => e.removeAttribute("data-starting-style"));
    observer.takeRecords();
  });
  observer.observe(document.documentElement, { subtree: true, childList: true, attributes: true, attributeOldValue: true });
  /** Elements for the rules of a pressed or hovered element: what matches without that state, in view. */
  const tried = new Map();
  window.pointed = () => { for (const [selector, plain] of unmatched) {
    if (!/:(hover|active)(?![-\\w])/.test(plain)) continue;
    let found = [];
    try { found = [...document.querySelectorAll(plain.replace(/:(hover|active)(?![-\\w])/g, ":is(*)"))].filter(e => live(e) && e.checkVisibility()); } catch {}
    for (const e of found.filter(e => !(tried.get(selector) ?? tried.set(selector, new Set()).get(selector)).has(e)).slice(0, 3)) { tried.get(selector).add(e); e.scrollIntoView({ block: "center", behavior: "instant" }); const r = e.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2; if (e.contains(document.elementFromPoint(x, y))) return { x, y, press: /:active(?![-\\w])/.test(plain) }; }
  } };
  /** Keyboard focus on every element that takes it. The key before it makes the browser show it. */
  window.visit = () => { for (const e of document.querySelectorAll("[data-variant-name] *, [data-base-ui-portal] *")) if (e.tabIndex >= 0 && e.checkVisibility()) { e.focus({ preventScroll: true }); scan(); } document.activeElement.blur(); };
  /** What opens a popup: one of each kind per variant, since the rows of a table repeat theirs. */
  window.openers = (root = document) => { const seen = new Set(); return [...root.querySelectorAll("[aria-haspopup], [aria-expanded].bui-navigation-menu-trigger, .bui-preview-card-trigger, [data-base-ui-tooltip-trigger], .bui-context-menu-area")].filter(e => {
    const key = (e.closest("[data-variant-name]")?.dataset.variantName ?? "") + e.className;
    return live(e) && e.checkVisibility() && !e.matches(":disabled, [data-disabled], [data-trigger-disabled], [data-readonly], [aria-readonly=true]") && !(e.matches(".bui-context-menu-area") && e.parentElement.querySelector(":disabled")) && !seen.has(key) && seen.add(key);
  }); };
  window.until = (test, ms = 2000) => new Promise(done => { const end = performance.now() + ms, look = () => { let ok = false; try { ok = Boolean(test()); } catch {} if (ok || performance.now() > end) done(ok); else requestAnimationFrame(look); }; look(); });
})(), 0`;

/** Runs in the studio's page: the controls of `root` that a reader cannot get to. By pointer only boxes that a person can scroll move, not one that hides the rest. By keyboard the focus has to bring its control into view. */
const reach = `(() => {
  const words = e => (e.getAttribute("aria-label") || e.labels?.[0]?.textContent || e.textContent).trim().slice(0, 40) || e.outerHTML.slice(0, 60), hides = e => /hidden|clip/.test(getComputedStyle(e).overflowY);
  // The first line, for links that go on in the next one.
  const middle = e => { const r = e.getClientRects()[0]; return [r.x + r.width / 2, r.y + r.height / 2]; };
  const hit = (e, down = 0) => { const [x, y] = middle(e), found = document.elementFromPoint(x, y + down); return found && (e.contains(found) || [...e.labels ?? []].some(label => label.contains(found))); };
  window.controls = root => [...root.querySelectorAll("a[href], button, input, select, textarea, summary, [tabindex]")].filter(e => e.tabIndex >= 0 && !e.disabled && e.checkVisibility() && !e.closest("[aria-hidden=true]"));
  window.unreachable = root => controls(root).filter(e => getComputedStyle(e).clipPath === "none").flatMap(e => {
    e.focus();
    const edge = e.getClientRects()[0].height / 2 - 4, keyboard = hit(e) || hit(e, -edge) || hit(e, edge); // a tall text field shows its caret
    for (let box = e.parentElement; box; box = box.parentElement) {
      const page = box === document.documentElement, { top, height } = page ? { top: 0, height: innerHeight } : box.getBoundingClientRect();
      if (page ? hides(document.body) || hides(box) : hides(box)) box.scrollTop = 0;
      else if (page || /auto|scroll/.test(getComputedStyle(box).overflowY)) box.scrollTop += middle(e)[1] - top - height / 2;
    }
    return [!keyboard && words(e) + " by keyboard", !hit(e) && words(e) + " by pointer"].filter(Boolean);
  });
})(), 0`;

/** The CLI as an agent runs it, and the studio in this tab as it sees it. */
const agentWith = (session, project) => {
  const { evaluate, wait, click, origin } = session, { open, press } = tools(session);
  const server = spawn(process.execPath, [join(root, "cli/dist/bambiui.mjs"), "mcp", "--no-open", "--studio", origin, "--cwd", project], { stdio: ["pipe", "pipe", "inherit"] });
  const waiting = new Map(), bar = q('[aria-label="AI agent"]'), connected = `Boolean(!${bar} && ${q('header [aria-label="Agent connected"]')})`;
  createInterface({ input: server.stdout }).on("line", line => { const { id, result } = JSON.parse(line); waiting.get(id)({ failed: result.isError, text: result.content[0].text }); });
  const call = (name, args) => new Promise(done => { const id = waiting.size; waiting.set(id, done); server.stdin.write(JSON.stringify({ jsonrpc: "2.0", id, method: "tools/call", params: { name, arguments: args } }) + "\n"); });
  const read = () => call("get_design", { target: "studio" }), set = (id, n) => call("update_design", { target: "studio", changes: { components: { [id]: { height: n } } } });
  /** Every stored system, by name, with the height of its button. */
  const systems = () => evaluate(`Object.fromEntries(Object.entries({ ...localStorage }).filter(([key]) => key.startsWith("bambiui.token-studio.system.v1.")).map(([, text]) => JSON.parse(text)).map(({ name, design }) => [name, design.components.button?.height ?? null]))`);
  const choose = async name => { await click("header button[aria-expanded]"); await press(name, "header"); await wait(`${q("header button[aria-expanded]")}.textContent === ${JSON.stringify(name)}`); };
  let link;
  /** The agent's question in the open studio. Asked for once: the server waits before it gives its link again. */
  const ask = async () => { [link] = link ? [link] : /http\S+#agent=\S+/.exec((await call("connect_studio", {})).text); await evaluate(`location.href = ${JSON.stringify(link)}`); await wait(bar); };
  /** Opens the studio with two systems, uses Beta, and lets the agent in. */
  const connect = async () => {
    for (const name of ["Alpha", "Beta"]) await evaluate(`localStorage.setItem("bambiui.token-studio.system.v1.smoke-${name}", ${JSON.stringify(JSON.stringify({ name, created: 1, design: create(), catalog: list.length }))})`);
    await open("/studio", q("nav"));
    await choose("Beta");
    await ask();
    await press("Connect", '[aria-label="AI agent"]');
    await wait(connected);
  };
  return { call, read, set, systems, choose, ask, connect, connected, stop: () => server.kill() };
};

try {
  const pages = async session => {
    const { send, evaluate, wait, click, origin, waitForDownload } = session;
    const { frame, size, open, shot, press, noSideScroll, soon, tap, media, show, system } = tools(session);

    await check("landing: local requests only, fits phones, brand color recolors the hero", async () => {
      await open("/", `${q("h1")}?.textContent === ${JSON.stringify(productTitle)}`);
      await shot("landing");
      await evaluate(`${q('[aria-labelledby="agent"]')}.scrollIntoView({ block: "end", behavior: "instant" })`);
      await shot("landing-agent");
      await evaluate("scrollTo(0, 0)");
      assert.deepEqual(await evaluate("performance.getEntriesByType('resource').map(e => e.name).filter(name => !name.startsWith(location.origin))"), []);
      const hero = `getComputedStyle(${q("h1")}.parentElement.parentElement).backgroundColor`, before = await evaluate(hero);
      await press("Use #2563eb");
      await wait(`${hero} !== ${JSON.stringify(before)}`);
      await size(390, 844);
      await noSideScroll("landing");
      await shot("landing-phone");
      await size(1440);
      await press("Open the studio");
      await wait(`location.pathname === "/studio" && ${q("nav button")}`);
      await press("Color", "nav");
      await wait(`${q("#brand")}?.value === "#2563eb"`);
    });

    await check("landing: fits every width and the logo stays clear of the text", async () => {
      await open("/", q("h1"));
      for (const width of [320, 390, 640, 700, 900, 1000, 1440, 1920, 2560, 3840]) {
        await size(width);
        await noSideScroll(`landing ${width}`);
        if (width < 700) continue;
        const gap = await evaluate(`(() => {
          const range = document.createRange(), right = e => { range.selectNodeContents(e); return Math.max(range.getBoundingClientRect().right, e.matches("button, input") ? e.getBoundingClientRect().right : 0); };
          const hero = ${q("h1")}.parentElement;
          return hero.querySelector("svg").getBoundingClientRect().left - Math.max(...[...hero.querySelectorAll("h1, p, button, input")].map(right));
        })()`);
        assert.ok(gap > 0, `${width}: the logo covers ${-gap}px of the text`);
      }
      await size(1440);
    });

    await check("landing: a picked system restyles the page and opens in the studio", async () => {
      const height = () => evaluate(`getComputedStyle(${q(".bui-button")}).height`), before = await height();
      await click('[aria-labelledby="systems"] button[title="Flint"]');
      await wait(`${q('[aria-labelledby="systems"] button[title="Flint"]')}.getAttribute("aria-pressed") === "true"`);
      assert.notEqual(await height(), before);
      await shot("landing-flint");
      await press("Open the studio");
      await wait(`location.pathname === "/studio" && ${q("header button[aria-expanded]")}?.textContent === "Flint"`);
      await click("header button[aria-expanded]");
      await shot("systems-starter");
      await press("Duplicate", "header");
      await wait(`${q("#system-name")}?.value === "Flint copy"`);
      await shot("systems-copy");
    });

    await check("docs: fits desktop and phone", async () => {
      await open("/docs", `${q("h1")}?.textContent === "Get started"`);
      await shot("docs");
      await evaluate(`${q("#agent")}.scrollIntoView({ behavior: "instant" })`);
      await shot("docs-agent");
      await size(390, 844);
      await noSideScroll("docs");
      await size(1440);
      await open("/studio", q("nav"));
    });

    await check("studio: one screen without page scroll, on desktop, tablet and phone", async () => {
      for (const [width, height] of [[1440, 900], [820, 1100], [390, 844]]) {
        await size(width, height);
        assert.ok(await evaluate("document.documentElement.scrollHeight <= innerHeight"), `${width}: page does not scroll`);
        await noSideScroll(`studio ${width}`);
        await shot(`studio-${width}`);
      }
      await size(1440);
    });

    await check("studio: the list keeps its group in view, and the search narrows it", async () => {
      const nav = 'nav[aria-label="Foundations and components"]';
      await shot("nav-all");
      await evaluate(`${q(nav)}.scrollTop = 500`);
      await frame();
      assert.ok(await evaluate(`(() => { const top = ${q(nav)}.getBoundingClientRect().top; return [...document.querySelectorAll('${nav} h2')].some(e => Math.abs(e.getBoundingClientRect().top - top - 56) < 2); })()`), "a heading stays under the search");
      await shot("nav-scrolled");
      const search = async text => {
        await evaluate(`(() => { const e = ${q(`${nav} input`)}; e.focus(); e.select(); })()`);
        if (text) await send("Input.insertText", { text });
        else for (const type of ["keyDown", "keyUp"]) await send("Input.dispatchKeyEvent", { type, key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 });
      };
      await search("group");
      await wait(`document.querySelectorAll('${nav} button').length === 5`);
      await shot("nav-search");
      await search("");
      await wait(`document.querySelectorAll('${nav} button').length === ${list.length + 4}`);
      // Down to the last component and back up, not through the search, which would shorten the list and scroll it itself: the open one comes into view, clear of the search and the heading.
      for (const name of [list.at(-1).name, "Button"]) {
        await evaluate(`(e => { e.value = [...e.options].find(option => option.text === ${JSON.stringify(name)}).value; e.dispatchEvent(new Event("change", { bubbles: true })); })(${q('[aria-label="Foundation or component"]')})`);
        await wait(`${q(`${nav} [aria-current]`)}.textContent === ${JSON.stringify(name)}`);
        assert.ok(await evaluate(`(() => { const list = ${q(nav)}.getBoundingClientRect(), item = ${q(`${nav} [aria-current]`)}, { top, bottom } = item.getBoundingClientRect(); return item.textContent === ${JSON.stringify(name)} && top >= list.top + 95 && bottom <= list.bottom; })()`), `${name} is in view`);
      }
    });

    await check("studio: every component paints in light and dark", async () => {
      await press("Both");
      for (const { id, name } of list) {
        await press(name, "nav");
        await wait(`${q("header ~ main h2")} && [...document.querySelectorAll("h2")].some(e => e.textContent === ${JSON.stringify(name)})`);
        const empty = await evaluate(`[...document.querySelectorAll("[data-variant-name]")].filter(e => { const r = e.lastElementChild.getBoundingClientRect(); return !r.width || !r.height; }).map(e => e.dataset.variantName)`);
        assert.deepEqual(empty, [], `${id}: variants without a size`);
        if (["button", "select", "dialog", "table", "otp-field", "navigation-menu"].includes(id)) await shot(`component-${id}`);
      }
    });

    await check("studio: a popup opens above the page with its preview's mode", async () => {
      await press("Dialog", "nav");
      const trigger = `[data-bui-mode="dark"] [data-variant-name="Default"] button`;
      await click(trigger);
      await wait(`${q("body > [data-base-ui-portal] .bui-dialog-popup")} && !${q(".bui-dialog-popup[data-starting-style]")}`);
      const dark = await evaluate(`getComputedStyle(${q('[data-bui-mode="dark"]')}).getPropertyValue("--bui-color-background") === getComputedStyle(${q("body > [data-base-ui-portal] .bui-dialog-popup")}).getPropertyValue("--bui-color-background")`);
      assert.ok(dark, "popup uses the dark tokens");
      await shot("dialog-open-dark");
      await send("Input.dispatchKeyEvent", { type: "keyDown", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 });
      await send("Input.dispatchKeyEvent", { type: "keyUp", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 });
      await wait(`!${q("body > [data-base-ui-portal] .bui-dialog-popup")}`);
    });

    await check("studio: a token edit reaches the component and the export", async () => {
      await press("Light");
      await press("Button", "nav");
      await evaluate(`(() => { const e = ${q("#t-height")}; Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(e, "52"); e.dispatchEvent(new Event("input", { bubbles: true })); })()`);
      await wait(`${q('[data-variant-name="Default"] .bui-button')}.getBoundingClientRect().height === 52`);
      await press("Color", "nav");
      await shot("studio-color");
      await press("Export", "header");
      await wait(`${q("main pre")}?.textContent.includes("--bui-button-height: 52px")`);
      await shot("export");
      await press("Download");
      const { suggestedFilename, guid } = await waitForDownload();
      assert.equal(suggestedFilename, "bambiui.css");
      assert.ok(guid);
      assert.match(await readFile(join(downloads, "pages/bambiui.css"), "utf8"), /--bui-button-height: 52px/);
    });

    await check("studio: when copying fails, the text is selected, and the keyboard goes on from there", async () => {
      const at = expression => evaluate(`(() => { const e = document.activeElement; return ${expression}; })()`);
      for (const fail of ["{ writeText: () => Promise.reject(Error()) }", "undefined"]) {
        await evaluate(`Object.defineProperty(navigator, "clipboard", { configurable: true, value: ${fail} }); 0`);
        await press("Copy design code", "main");
        await wait(`${q('[aria-label="Text to copy"]')}?.contains(document.activeElement)`);
        assert.match(await at("getSelection().toString()"), /^bui1_[\w-]+$/);
        assert.match(await at("e.labels[0].textContent"), /^Copy failed/);
        await shot("copy-failed");
        await tap("Tab");
        assert.equal(await at("e.textContent"), "Close");
        await tap("Escape");
        assert.equal(await at("e.textContent"), "Copy design code");
        assert.equal(await evaluate(q('[aria-label="Text to copy"]')), null);
      }
      await evaluate("delete navigator.clipboard; 0");
    });

    // States you can see: marks, forced colors, invalid, read-only and reduced motion. Keys and clicks set a state where a control can take it.
    {
      // Not the body, which takes the mode of the stage in use.
      const stage = (mode, variant, selector) => `div[data-bui-mode="${mode}"] [data-variant-name="${variant}"] ${selector}`;
      /** The element that shows in an open popup. A closed Select or Combobox can stay in the page, hidden. */
      const popup = selector => `[...document.querySelectorAll(${JSON.stringify(`body > [data-base-ui-portal] ${selector}`)})].find(e => e.checkVisibility())`;
      /** Keeps one element as window.target, away from pointer and focus. */
      const take = async selector => { await evaluate(`window.target = ${q(selector)}; target.scrollIntoView({ block: "center" }); 0`); await rest(); };
      const rest = async () => { await send("Input.dispatchMouseEvent", { type: "mouseMoved", x: 1, y: 1 }); await evaluate("document.activeElement.blur()"); await soon(); };
      /** Whole pixels: text makes some elements a fraction wide, and a clip between pixels blurs the picture. */
      const box = (around = 0) => evaluate(`(() => { const r = target.getBoundingClientRect(), x = Math.round(r.x), y = Math.round(r.y); return { x: x - ${around}, y: y - ${around}, width: Math.round(r.right) - x + ${2 * around}, height: Math.round(r.bottom) - y + ${2 * around}, scale: 1 }; })()`);
      const picture = async (around = 4) => (await send("Page.captureScreenshot", { format: "png", optimizeForSpeed: true, clip: await box(around) })).data;
      // A fresh page, since a note of the check before would lie over the pictures.
      await open("/studio", q("nav"));
      await evaluate(`window.pixels = async data => {
        const image = Object.assign(new Image(), { src: "data:image/png;base64," + data });
        await image.decode();
        const context = Object.assign(document.createElement("canvas"), { width: image.width, height: image.height }).getContext("2d");
        context.drawImage(image, 0, 0);
        return context.getImageData(0, 0, image.width, image.height);
      }, 0`);
      /** The share of pixels that differ between two pictures of one element. Below 1% it is only the smoothing of text. */
      await evaluate(`window.changed = (a, b) => {
        let count = 0;
        for (let i = 0; i < a.length; i += 4) if ([0, 1, 2].some(c => Math.abs(a[i + c] - b[i + c]) > 24)) count++;
        return count / (a.length / 4);
      }, 0`);
      const difference = (a, b) => evaluate(`Promise.all(${JSON.stringify([a, b])}.map(pixels)).then(([a, b]) => changed(a.data, b.data))`);
      /**
       * The contrast of the mark along this edge with both of its neighbors, the lower one, read from 3px outside the element to 8px inside.
       * A mark is a band that starts at the edge, give or take a pixel, and has another color on each side. Text lies further in. 1 without a mark.
       * Pixels closer than 1.3:1 are one band, since a round edge blends the outer one. The ratio is that of the pixels that touch.
       */
      const markContrast = async edge => {
        const colors = await evaluate(`pixels(${JSON.stringify(await picture(3))}).then(({ data, width, height }) => Array.from({ length: 11 }, (_, i) => {
          const [x, y] = ${edge === "bottom" ? "[width >> 1, height - 1 - i]" : "[width - 1 - i, height >> 1]"};
          return "#" + [0, 1, 2].map(c => data[(y * width + x) * 4 + c].toString(16).padStart(2, "0")).join("");
        }))`);
        const ratio = i => contrastRatio(colors[i - 1], colors[i]), edges = colors.flatMap((_, i) => i && ratio(i) >= 1.3 ? [i] : []);
        return Math.max(1, ...edges.slice(0, -1).map((start, i) => start < 2 || start > 4 ? 1 : Math.min(ratio(start), ratio(edges[i + 1]))));
      };
      const starterNames = ["Fawn", "Moss", "Flint"], modes = ["light", "dark"], weak = [];
      const marked = async (label, edge) => { const ratio = await markContrast(edge); if (ratio < 3) weak.push(`${label} ${ratio.toFixed(2)}`); };
      /** Moves the keyboard focus to window.target, which has to be a Tab stop. */
      const focus = async () => {
        await evaluate(`(() => { const all = [...document.querySelectorAll("a[href], button, input, [tabindex='0']")].filter(e => e.tabIndex === 0 && !e.disabled && e.checkVisibility()); all[all.indexOf(target) - 1].focus({ preventScroll: true }); })()`);
        await tap("Tab");
        assert.ok(await evaluate(`target.matches(":focus-visible")`), "the keyboard reaches it");
      };
      const place = () => evaluate(`JSON.stringify([target, ...target.parentElement.children, ...target.children].filter(e => !e.matches(".bui-tabs-indicator")).map(e => { const r = e.getBoundingClientRect(); return [r.x, r.y, r.width, r.height]; }))`);
      /** Rest, focused, marked and focused, marked: all of window.target. */
      const four = async (label, on, reach) => {
        const seen = {}, before = await place();
        seen.rest = await picture();
        await reach();
        seen.focused = await picture();
        await on();
        seen.both = await picture();
        await rest();
        seen.marked = await picture();
        if (screenshots) for (const [state, data] of Object.entries(seen)) await writeFile(join(shots, `mark-${label.toLowerCase().replaceAll(" ", "-")}-${state}.png`), Buffer.from(data, "base64"));
        if (await place() !== before) weak.push(`${label}: the mark moves the layout`);
        for (const [a, b] of [["rest", "marked"], ["marked", "both"], ["focused", "both"], ["rest", "focused"]]) { const share = await difference(seen[a], seen[b]); if (share < 0.01) weak.push(`${label}: ${a} and ${b} look the same (${(share * 100).toFixed(2)}%)`); }
      };
      /** The next item of a list with roving focus, reached with the arrow key from the one that has the Tab stop. */
      const next = async selector => { await evaluate(`${q(selector)}.focus({ preventScroll: true })`); await tap("ArrowRight"); assert.ok(await evaluate(`target.matches(":focus-visible")`), "the arrow key reaches it"); };
      const listOption = async (id, open) => {
        await take(open);
        await evaluate("target.focus()");
        await tap("ArrowDown");
        await wait(`${popup(`.bui-${id}-item`)} && !${popup("[data-starting-style]")}`);
        if (!await evaluate(`Boolean(${popup(`.bui-${id}-item[data-highlighted]`)})`)) await tap("ArrowDown");
        await evaluate(`window.target = ${popup(`.bui-${id}-item[data-highlighted]`)}, 0`);
      };
      const close = async () => { await tap("Escape"); await wait(`!${popup('[class*="-popup"]')}`); await rest(); };
      const lists = [["Select", "select", "Default", ".bui-select-trigger"], ["Combobox", "combobox", "Default", ".bui-combobox-input"], ["Autocomplete", "autocomplete", "Default", ".bui-autocomplete-input"]];

      await check("states: active, pressed and current items have a mark of 3:1 in six modes, and focus shows on top of it", async () => {
        await media({ "prefers-reduced-motion": "reduce" });
        for (const starter of starterNames) {
          await system(starter);
          await press("Both");
          for (const [name, on, reach, off, ...marks] of [
            ["Toolbar", () => tap(" "), () => next(stage("light", "WithToggleGroup", ".bui-toolbar-button[data-pressed]")), ".bui-toolbar-button:not([data-pressed])", ["WithToggleGroup", ".bui-toolbar-button[data-pressed]", "bottom"]],
            ["Tabs", () => tap("Enter"), () => next(stage("light", "Default", ".bui-tabs-tab[data-active]")), ".bui-tabs-tab:not([data-active])", ["Default", ".bui-tabs-tab[data-active]", "bottom"], ["Vertical", ".bui-tabs-tab[data-active]", "right"]],
            // The example's link is always the current one, so here the attribute goes and comes back.
            ["Navigation menu", () => evaluate(`target.setAttribute("data-active", "")`).then(soon), focus, ".bui-navigation-menu-trigger[data-active]", ["Default", ".bui-navigation-menu-trigger[data-active]", "bottom"]],
          ]) {
            await show(name);
            for (const mode of modes) for (const [variant, selector, edge] of marks) {
              await take(stage(mode, variant, selector));
              await marked(`${starter} ${mode} ${name} ${variant}`, edge);
            }
            await take(stage("light", marks[0][0], off));
            await evaluate(`target.removeAttribute("data-active")`);
            await four(`${starter} ${name}`, on, reach);
            await shot(`states-${name.toLowerCase().replace(" ", "-")}-${starter.toLowerCase()}`);
          }
          await show("Progress");
          // A value starts at the edge: at rest the bar without one keeps the track in view on both sides.
          for (const mode of modes) {
            const [height, before, bar, after] = await evaluate(`(() => { const bar = ${q(stage(mode, "Indeterminate", ".bui-progress-indicator"))}, b = bar.getBoundingClientRect(), t = bar.parentElement.getBoundingClientRect(); return [b.height / bar.parentElement.clientHeight, (b.left - t.left) / t.width, b.width / t.width, (t.right - b.right) / t.width]; })()`);
            if (height !== 1 || Math.min(before, bar, after) < 0.2) weak.push(`${starter} ${mode} Progress without a value: ${[height, before, bar, after].map(n => n.toFixed(2))}`);
          }
          for (const [name, id, variant, control] of lists) {
            await show(name);
            for (const mode of modes) {
              await evaluate(`window.target = ${q(`div[data-bui-mode="${mode}"] .bui-${id}-item[data-highlighted]`)}; target.scrollIntoView({ block: "center" }); 0`);
              await marked(`${starter} ${mode} ${name}, drawn open`, "bottom");
            }
            if (starter !== "Moss") continue;
            await listOption(id, stage("light", variant, control));
            await marked(`${starter} light ${name}`, "bottom");
            await shot(`states-${id}`);
            await close();
          }
        }
        await media({});
        assert.deepEqual(weak, []);
      });

      await check("states: forced colors keep every state, track and placeholder visible", async () => {
        const same = [], compare = async (label, a, b) => { if (await difference(a, b) < 0.01) same.push(label); };
        /** What is on or highlighted is filled, not only outlined. */
        const filled = async label => { if (!await evaluate(`(() => { const e = document.body.appendChild(document.createElement("i")); e.style.background = "Highlight"; const color = getComputedStyle(e).backgroundColor; e.remove(); return getComputedStyle(target).backgroundColor === color; })()`)) same.push(`${label}: no fill`); };
        await system("Fawn");
        await press("Light");
        await media({ "forced-colors": "active", "prefers-reduced-motion": "reduce" });
        for (const [name, variant, selector] of [
          ["Toggle", "Default", ".bui-toggle"], ["Toggle group", "Default", ".bui-toggle-group-item:not([data-pressed])"], ["Toolbar", "WithToggleGroup", ".bui-toolbar-button:not([data-pressed])"],
          ["Checkbox", "Default", ".bui-checkbox"], ["Radio group", "Default", ".bui-radio[data-unchecked]"], ["Switch", "Default", ".bui-switch"], ["Tabs", "Default", ".bui-tabs-tab:not([data-active])"],
          ["Accordion", "Default", ".bui-accordion-trigger"], ["Table", "SelectableRows", "tbody .bui-checkbox"],
        ]) {
          await show(name);
          await take(stage("light", variant, selector));
          const press = q(stage("light", variant, selector));
          await evaluate(`${press}.setAttribute("data-smoke-state", "")`);
          if (name === "Table") await evaluate(`target = target.closest("tr"), 0`);
          const off = await picture();
          await click("[data-smoke-state]");
          await rest();
          const on = await picture();
          await compare(`${name}: on and off`, off, on);
          if (["Toggle", "Toggle group", "Toolbar", "Tabs"].includes(name)) await filled(name);
          if (name === "Switch") await shot("forced-switch");
          if (name === "Table") continue;
          await evaluate(`target = document.querySelector("[data-smoke-state]"), 0`);
          await focus();
          await compare(`${name}: on with and without focus`, on, await picture());
        }
        for (const [name, variant, selector, state] of [["Navigation menu", "Default", ".bui-navigation-menu-trigger[data-active]", "data-active"], ["Pagination", "Default", "[aria-current]", "aria-current"]]) {
          await show(name);
          await take(stage("light", variant, selector));
          const on = await picture();
          await focus();
          await compare(`${name}: current with and without focus`, on, await picture());
          await rest();
          await evaluate(`target.removeAttribute("${state}")`);
          await soon();
          await compare(`${name}: current and not`, on, await picture());
        }
        for (const [name, id, variant, control] of [...lists, ["Menu", "menu", "Default", ".bui-button"]]) {
          await show(name);
          await listOption(id, stage("light", variant, control));
          const on = await picture(0);
          await filled(name);
          if (id !== "combobox") await shot(`forced-${id}`);
          await tap("ArrowDown");
          assert.ok(!await evaluate(`target.hasAttribute("data-highlighted")`), `${name}: the highlight moved on`);
          await compare(`${name}: highlighted and plain`, on, await picture(0));
          await close();
        }
        for (const [name, variant, selector, control, key] of [["Combobox", "Multiple", ".bui-combobox-chip", ".bui-combobox-input", "ArrowLeft"], ["Menubar", "Default", ".bui-menubar-trigger", ".bui-menubar-trigger", "Enter"]]) {
          await show(name);
          await take(stage("light", variant, selector));
          const off = await picture(0);
          await evaluate(`${q(stage("light", variant, control))}.focus()`);
          await tap(key);
          assert.ok(await evaluate(`target.matches("[data-popup-open], :focus")`), `${name}: the key reaches it`);
          await compare(`${name}: ${selector} active and not`, off, await picture(0));
          await close();
        }
        // An invalid control is told apart from every other state and keeps its height. Copies of one control, a state each, need two pictures: focus is in one place at a time.
        const kinds = ["plain", "invalid", "disabled", "read-only", "focused", "invalid focused"];
        for (const [name, selector, inner] of [["Input", ".bui-input"], ["Textarea", ".bui-input"], ["Native select", ".bui-input"], ["Input group", ".bui-input-group", ".bui-input"], ["Number field", ".bui-number-field-group"], ["OTP field", ".bui-otp-field-input"], ["Checkbox", ".bui-checkbox"], ["Radio group", ".bui-radio"], ["Switch", ".bui-switch"], ["Slider", ".bui-slider-thumb"], ["Select", ".bui-select-trigger"], ["Autocomplete", ".bui-autocomplete-input"], ["Combobox", ".bui-combobox-control"]]) {
          await show(name);
          const native = /^(Input|Textarea)/.test(name);
          await take(stage("light", "Invalid", selector));
          const heights = await evaluate(`(() => {
            const marked = e => ${inner ? `e.querySelector("${inner}")` : "e"}, { width, height } = target.getBoundingClientRect(), row = Math.ceil(height) + 12;
            if (!marked(target).hasAttribute("data-invalid")) throw Error("Base UI marks it");
            const sheet = document.createElement("div");
            sheet.style.cssText = "position: fixed; inset: 0 auto auto 0; z-index: 99; background: Canvas; width: " + (Math.round(width) + 24) + "px; height: " + 6 * row + "px";
            window.copies = ${JSON.stringify(kinds)}.map((state, i) => {
              const e = target.cloneNode(true), own = marked(e);
              for (const name of ["data-invalid", "data-disabled", "data-readonly", "readonly"]) own.removeAttribute(name);
              if (state.startsWith("invalid")) own.setAttribute("data-invalid", "");
              if (state === "disabled") own.setAttribute("data-disabled", "");
              if (state === "read-only") own.setAttribute("${native ? "readonly" : "data-readonly"}", "");
              e.style.cssText += "; position: absolute; inset: auto; translate: none; left: 12px; width: " + Math.round(width) + "px; top: " + (i * row + 6) + "px";
              return sheet.appendChild(e);
            });
            target.closest("[data-bui-mode]").append(sheet);
            window.target = sheet;
            return copies.map(e => e.getBoundingClientRect().height);
          })()`);
          if (new Set(heights).size > 1) same.push(`${name}: a state changes the height, ${heights}`);
          const seen = [];
          for (const i of [4, 5]) {
            await evaluate(`(() => { const e = copies[${i}], able = "input, textarea, select, button, [tabindex='0']", to = e.matches(able) ? e : e.querySelector(able); to.focus({ preventScroll: true }); if (!to.matches(":focus-visible")) throw Error("${name}: no visible focus"); })()`);
            seen.push(await picture(0));
          }
          if (screenshots) for (const [i, data] of seen.entries()) await writeFile(join(shots, `forced-states-${name.toLowerCase().replace(" ", "-")}-${i}.png`), Buffer.from(data, "base64"));
          const pairs = [["plain", "invalid"], ["disabled", "invalid"], ["read-only", "invalid"], ["read-only", "plain"], ["read-only", "disabled"], ["focused", "invalid"], ["invalid", "invalid focused"], ["focused", "invalid focused"]].filter(pair => !pair.includes("read-only") || !["Slider", "Native select"].includes(name));
          const shares = await evaluate(`Promise.all(${JSON.stringify(seen)}.map(pixels)).then(([first, second]) => ${JSON.stringify(pairs.map(pair => pair.map(state => kinds.indexOf(state))))}.map(pair => {
            const row = first.height / 6, size = first.width * row * 4, [a, b] = pair.map(i => (i === 5 ? second : first).data.subarray(i * size, (i + 1) * size));
            return changed(a, b);
          }))`);
          pairs.forEach(([a, b], i) => { if (shares[i] < 0.01) same.push(`${name}: ${a} and ${b}`); });
          await evaluate("target.remove()");
        }
        await show("Progress");
        await take(stage("light", "Indeterminate", ".bui-progress-track"));
        const waiting = await picture(0);
        await take(stage("light", "Default", ".bui-progress-track"));
        for (const value of [0, 40, 100]) {
          await evaluate(`target.firstElementChild.style.width = "${value}%", 0`);
          await compare(`Progress: no value and ${value}%`, waiting, await picture(0));
        }
        // Parts that are only a background, hidden here, and states no key or click reaches in the examples, taken away or set.
        const hide = `target.style.visibility = "hidden"; for (const child of target.children) child.style.visibility = "visible"`, toggle = state => `target.toggleAttribute("${state}")`;
        for (const [name, ...parts] of [
          ["Slider", ["Default", "slider-track"], ["Default", "slider-indicator"], ["Default", "slider-thumb"]], ["Progress", ["Default", "progress-track"], ["Default", "progress-indicator"]], ["Meter", ["Default", "meter-track"], ["Default", "meter-indicator"]],
          ["Skeleton", ["Default", "skeleton"], ["Wave", "skeleton"]], ["Spinner", ["Default", "spinner"]], ["Tabs", ["Default", "tabs-indicator"]], ["Separator", ["Default", "separator"]],
          ["Switch", ["Default", "switch-thumb"], ["ReadOnly", "switch-thumb"]], ["Radio group", ["ReadOnly", "radio-indicator"]], ["Toolbar", ["Default", "toolbar-separator"]], ["OTP field", ["Grouped", "otp-field-separator"]],
          ["Badge", ["WithDot", "badge-dot"]], ["Button group", ["SplitButton", "button-group-divider"]], ["Table", ["Loading", "table-skeleton"]], ["Scroll area", ["Default", "scroll-area-thumb"]],
          ["Context menu", ["Default", "context-menu-area", toggle("data-popup-open")]],
          ["Menu", [null, "menu-separator"], [null, 'menu-item[data-tone="danger"][data-highlighted]', toggle("data-highlighted")], [null, "menu-item", toggle("data-popup-open")]],
          ["Navigation menu", [null, "navigation-menu-link", toggle("data-active")]],
        ]) {
          await show(name);
          await rest();
          for (const [variant, part, change = hide] of parts) {
            // Without a variant it is in the popup that the studio draws open.
            const at = variant ? stage("light", variant, `.bui-${part}`) : `div[data-bui-mode="light"] .bui-${name.toLowerCase().replace(" ", "-")}-popup .bui-${part}`;
            await evaluate(`window.target = ${q(at)}; target.scrollIntoView({ block: "center" }); 0`);
            if (part.includes("danger")) await filled(name + " danger");
            const seen = await picture(2);
            await evaluate(`${change}; 0`);
            await compare(`${variant ?? "drawn open"} .bui-${part}: ${change === hide ? "is not visible" : "with and without its state"}`, seen, await picture(2));
          }
        }
        await media({});
        assert.deepEqual(same, []);
      });

      await check("states: invalid and read-only controls look different", async () => {
        const wrong = [], look = "borderTopStyle borderTopColor outlineStyle outlineColor backgroundColor".split(" ");
        const styles = (selector, props) => evaluate(`(() => { const s = getComputedStyle(${q(selector)}); return ${JSON.stringify(props)}.map(p => s[p]); })()`);
        const danger = await evaluate(`(() => { const e = document.body.appendChild(document.createElement("i")); e.style.color = "var(--bui-color-danger)"; const { color } = getComputedStyle(e); e.remove(); return color; })()`);
        for (const [name, selector] of [["Combobox", ".bui-combobox-control"], ["Autocomplete", ".bui-autocomplete-input"]]) {
          await show(name);
          if (!await evaluate(`Boolean(${q(stage("light", "Invalid", selector))})`)) { wrong.push(`${name}: no Invalid example`); continue; }
          if ((await styles(stage("light", "Invalid", selector), ["borderTopColor"]))[0] !== danger) wrong.push(`${name}: no danger color`);
        }
        await show("Slider");
        for (const [part, prop] of [["thumb", "borderTopColor"], ["indicator", "backgroundColor"]]) if ((await styles(stage("light", "Invalid", `.bui-slider-${part}`), [prop]))[0] !== danger) wrong.push(`Slider ${part}: no danger color`);
        for (const [name, selector] of [["Select", ".bui-select-trigger"], ["Combobox", ".bui-combobox-control"], ["Autocomplete", ".bui-autocomplete-input"], ["Number field", ".bui-number-field-group"], ["OTP field", ".bui-otp-field-input"], ["Checkbox", ".bui-checkbox"], ["Radio group", ".bui-radio"], ["Switch", ".bui-switch"], ["Input", ".bui-input"], ["Textarea", ".bui-input"], ["Input group", ".bui-input-group"]]) {
          await show(name);
          const control = stage("light", "ReadOnly", selector);
          if (!await evaluate(`Boolean(${q(control)})`)) { wrong.push(`${name}: no ReadOnly example`); continue; }
          // Input and Textarea only have the attribute of HTML.
          const locked = await styles(control, look), native = /^(Input|Textarea)/.test(name), attribute = native ? "readonly" : "data-readonly";
          assert.ok(await evaluate(`Boolean(${q(control)}.closest("[${attribute}]") ?? ${q(control)}.querySelector("[${attribute}]"))`), `${name}: it is marked`);
          if (native) {
            const field = `(${q(control)}.querySelector("input") ?? ${q(control)})`;
            await evaluate(`window.target = ${field}; target.scrollIntoView({ block: "center" }); target.focus(); target.select(); 0`);
            assert.deepEqual(await evaluate(`[document.activeElement === target, target.tabIndex, target.selectionEnd - target.selectionStart === target.value.length, getComputedStyle(target).opacity, getComputedStyle(target).cursor]`), [true, 0, true, "1", "text"], `${name}: its text can be reached, read and selected`);
            await rest();
          }
          await evaluate(`for (const e of [${q(control)}, ...${q(control)}.querySelectorAll("*")]) e.removeAttribute("${attribute}")`);
          if (JSON.stringify(locked) === JSON.stringify(await styles(control, look))) wrong.push(`${name}: read-only looks editable`);
          await show("Button");
        }
        await show("Field");
        await evaluate(`${q(stage("light", "Default", ".bui-input"))}.readOnly = true, 0`);
        if ((await styles(stage("light", "Default", ".bui-input"), ["borderTopStyle"]))[0] !== "dashed") wrong.push("Field: read-only looks editable");
        // What :read-only would match too.
        for (const [name, variant] of [["Input", "Disabled"], ["Native select", "Default"]]) {
          await show(name);
          if ((await styles(stage("light", variant, ".bui-input"), ["borderTopStyle"]))[0] !== "solid") wrong.push(`${name} ${variant}: looks read-only`);
        }
        assert.deepEqual(wrong, []);
      });

      await check("states: a read-only Toolbar input looks different from an editable and a disabled one, in six modes and forced colors", async () => {
        const same = [], emulate = palette => media({ "prefers-reduced-motion": "reduce", ...(palette && { "forced-colors": "active", "prefers-color-scheme": palette }) });
        // Marked as Base UI does it.
        const as = { "read-only": "target.readOnly = true, 0", editable: "target.readOnly = false, 0", disabled: `target.readOnly = false, target.setAttribute("data-disabled", ""), target.setAttribute("aria-disabled", "true"), 0` };
        await evaluate(`window.edges = (states, seen = {}) => {
          for (const mode of ["light", "dark"]) {
            window.target = document.querySelector('div[data-bui-mode="' + mode + '"] [data-variant-name="ReadOnlyInput"] .bui-toolbar-input');
            if (!target.readOnly) throw Error("The example is read-only");
            seen[mode] = Object.fromEntries(Object.entries(states).map(([name, code]) => { eval(code); const s = getComputedStyle(target); return [name, { edge: s.borderTopStyle + s.outlineStyle + s.backgroundColor + s.opacity, text: [s.color, s.opacity, s.cursor].join(" ") }]; }));
            target.removeAttribute("data-disabled"); target.removeAttribute("aria-disabled"); target.readOnly = true;
          }
          return seen;
        }, 0`);
        for (const starter of ["Moss", "Flint", "Fawn"]) {
          await system(starter);
          await press("Both");
          await show("Toolbar");
          for (const palette of ["", ...modes]) {
            await emulate(palette);
            for (const [mode, seen] of Object.entries(await evaluate(`edges(${JSON.stringify(as)})`))) {
              const label = `${starter} ${mode}${palette && `, forced ${palette}`}`;
              for (const other of ["editable", "disabled"]) if (seen["read-only"].edge === seen[other].edge) same.push(`${label}: like the ${other} one`);
              assert.equal(seen["read-only"].text, seen.editable.text, `${label}: its text stays as it was`);
            }
          }
        }
        for (const palette of ["", ...modes]) {
          await emulate(palette);
          await take(stage("light", "ReadOnlyInput", ".bui-toolbar-input"));
          await shot(`toolbar-read-only-${palette ? `forced-${palette}` : "normal"}`);
          const seen = {};
          for (const [state, code] of Object.entries(as)) { await evaluate(code); seen[state] = await picture(); }
          await evaluate(`target.removeAttribute("data-disabled"), target.removeAttribute("aria-disabled"), target.readOnly = true, 0`);
          for (const other of ["editable", "disabled"]) if (await difference(seen["read-only"], seen[other]) < 0.01) same.push(`${palette || "normal"} colors, on the screen: like the ${other} one`);
        }
        await media({});
        await evaluate("target.focus(), target.select(), 0");
        await tap("5");
        assert.deepEqual(await evaluate("[document.activeElement === target, target.value, target.selectionEnd - target.selectionStart]"), [true, "12", 2], "its text can be selected, not changed");
        await rest();
        assert.deepEqual(same, []);
      });

      await check("states: a press looks different from hover and from what is on, and moves nothing; locked controls ignore it", async () => {
        const wrong = [];
        await media({ "prefers-reduced-motion": "reduce" });
        const mouse = (type, at) => send("Input.dispatchMouseEvent", { type, ...at, ...(type !== "mouseMoved" && { button: "left", clickCount: 1, buttons: type === "mousePressed" ? 1 : 0 }) });
        await evaluate(`window.look = () => [target, ...target.querySelectorAll("*")].map(e => {
          const s = getComputedStyle(e), r = e.getBoundingClientRect(), inside = document.createRange(); inside.selectNodeContents(e); const text = inside.getBoundingClientRect();
          let under = e; while (under.parentElement && getComputedStyle(under).backgroundColor === "rgba(0, 0, 0, 0)") under = under.parentElement;
          return { colors: [getComputedStyle(under).backgroundColor, s.color, parseFloat(s.borderTopWidth) ? s.borderTopColor : ""], shadow: s.boxShadow, place: [r.x, r.y, r.width, r.height, text.x, text.y].join() };
        }), 0`);
        const hex = color => "#" + (color.match(/\d+/g) ?? [0, 0, 0]).slice(0, 3).map(n => (+n).toString(16).padStart(2, "0")).join("");
        /** Another shadow, or a color that is at least 1.25:1 to the one before. The starters' muted and pressed fills are 1.4:1. */
        const differ = (a, b) => a.some((part, i) => !b[i] || part.shadow !== b[i].shadow || part.colors.some((color, n) => contrastRatio(hex(color), hex(b[i].colors[n])) >= 1.25));
        /** What shows under the pointer and while the button is down. It is let go elsewhere, so nothing is clicked. */
        const pressed = async (selector, around) => {
          // A scrollbar appears once its area is measured.
          await wait(q(selector));
          const at = await evaluate(`(() => { const e = ${q(selector)}; window.held = e; window.target = ${around ? `e.closest("${around}")` : "e"}; target.scrollIntoView({ block: "center" }); const r = e.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; })()`);
          await mouse("mouseMoved", at);
          // Read during the event itself: once a popup is open, its trigger is no longer :active.
          const hover = await evaluate(`window.down = null; addEventListener("pointerdown", () => { window.down = held.matches(":active") && look(); }, { capture: true, once: true }); look()`);
          await mouse("mousePressed", at);
          const { down, opens } = await evaluate(`({ down, opens: held.matches("[aria-haspopup]:not(:disabled, [data-disabled], [data-readonly])") })`);
          assert.ok(down, `${selector}: the press reaches it`);
          if (opens) await wait(`held.ariaExpanded === "true"`);
          await mouse("mouseReleased", { x: 1, y: 1 });
          // An open popup would take the next press.
          if (opens) await close();
          return { hover, down };
        };
        await system("Fawn");
        await press("Light");
        const locked = {
          Button: [["Disabled", ".bui-button"], ["FocusableWhenDisabled", ".bui-button"]], Toggle: [["Disabled", ".bui-toggle"], ["DisabledPressed", ".bui-toggle"]], Toolbar: [["Disabled", ".bui-toolbar-button"]], "Number field": [["Disabled", ".bui-number-field-button"], ["ReadOnly", ".bui-number-field-button"]],
          Checkbox: [["Disabled", ".bui-checkbox"], ["ReadOnly", ".bui-checkbox"]], "Radio group": [["Disabled", ".bui-radio"], ["ReadOnly", ".bui-radio"]], Switch: [["Disabled", ".bui-switch"], ["ReadOnly", ".bui-switch"]], Slider: [["Disabled", ".bui-slider-thumb"]],
          Select: [["Disabled", ".bui-select-trigger"], ["ReadOnly", ".bui-select-trigger"]], Combobox: [["Disabled", ".bui-combobox-button"], ["ReadOnly", ".bui-combobox-button"]], Tabs: [["DisabledTab", ".bui-tabs-tab[data-disabled]"]], Pagination: [["FirstPage", '[aria-disabled="true"]']],
        };
        // Name, then variant and selector; no variant is the popup that the studio draws open. What is on follows what is off.
        for (const [name, ...targets] of [
          ["Button", ["Default", ".bui-button"], ["Soft", ".bui-button"], ["Outline", ".bui-button"], ["Ghost", ".bui-button"]], ["Toggle", ["Default", ".bui-toggle"]],
          ["Toggle group", ["Default", ".bui-toggle-group-item:not([data-pressed])", "[data-pressed]"]], ["Toolbar", ["WithToggleGroup", ".bui-toolbar-button:not([data-pressed])", "[data-pressed]"], ["WithLink", ".bui-toolbar-link"]],
          ["Number field", ["Default", ".bui-number-field-button"]], ["Checkbox", ["Unchecked", ".bui-checkbox"], ["Default", ".bui-checkbox"]], ["Radio group", ["Default", ".bui-radio[data-unchecked]", "[data-checked]"]], ["Switch", ["Off", ".bui-switch"], ["Default", ".bui-switch"]],
          ["Slider", ["Default", ".bui-slider-thumb"]], ["Select", [null, ".bui-select-item[data-highlighted]"], ["Default", ".bui-select-trigger"]], ["Combobox", [null, ".bui-combobox-item[data-highlighted]"], ["Multiple", ".bui-combobox-chip-remove"], ["Default", ".bui-combobox-button"], ["SearchInsidePopup", ".bui-combobox-control"]],
          ["Autocomplete", [null, ".bui-autocomplete-item[data-highlighted]"]], ["Menu", [null, ".bui-menu-item[data-highlighted]"], [null, '.bui-menu-item[data-tone="danger"][data-highlighted]']], ["Menubar", ["Default", ".bui-menubar-trigger"]],
          ["Alert dialog", [null, ".bui-alert-dialog-confirm"]], ["Toast", [null, ".bui-toast-action"], [null, ".bui-toast-close"]], ["Preview card", ["Default", ".bui-preview-card-trigger"]],
          ["Tabs", ["Default", ".bui-tabs-tab:not([data-active])", "[data-active]"]], ["Navigation menu", [null, ".bui-navigation-menu-link"], ["Default", ".bui-navigation-menu-trigger:not([data-active])", "[data-active]"]], ["Accordion", ["Default", ".bui-accordion-trigger"]], ["Collapsible", ["Default", ".bui-collapsible-trigger"]],
          ["Scroll area", ["Default", ".bui-scroll-area-thumb"]], ["Card", ["LinkCard", ".bui-card-link", "", ".bui-card"]], ["Item", ["LinkItem", "a.bui-item"]], ["Table", ["Sortable", ".bui-table-sort"], ["RowActions", ".bui-table-icon"]], ["Badge", ["LinkBadge", ".bui-badge"], ["Removable", ".bui-badge-remove"]],
          ["Alert", ["WithActions", ".bui-alert-action"], ["AnnouncedError", ".bui-alert-action"], ["Dismissible", ".bui-alert-close"]], ["Breadcrumb", ["Default", ".bui-breadcrumb-link"], ["WithMenu", ".bui-breadcrumb-menu"]], ["Pagination", ["Default", "a.bui-pagination-link:not([aria-current])", "[aria-current]"]],
        ]) {
          await show(name);
          for (const [variant, off, on, around] of targets) {
            const find = selector => variant ? stage("light", variant, selector) : `div[data-bui-mode="light"] [aria-hidden] ${selector}`, both = [off, ...on ? [off.replace(/:not\(.*\)|\[data-unchecked\]/, on)] : []], seen = [];
            for (const selector of both) {
              const look = await pressed(find(selector), around), label = `${name} ${variant ?? "drawn open"} ${selector}`;
              if (!differ(look.hover, look.down)) wrong.push(`${label}: pressed looks like hover`);
              if (name !== "Slider" && look.hover.some(({ place }, i) => place !== look.down[i]?.place)) wrong.push(`${label}: a press moves it`);
              seen.push(look);
            }
            if (on && !differ(seen[0].down, seen[1].hover)) wrong.push(`${name}: pressed looks like on`);
          }
          for (const [variant, selector] of locked[name] ?? []) {
            const { hover, down } = await pressed(stage("light", variant, selector));
            if (JSON.stringify(hover) !== JSON.stringify(down)) wrong.push(`${name} ${variant} ${selector}: reacts to a press`);
          }
        }
        await show("Button");
        await take(stage("light", "Default", ".bui-button"));
        await focus();
        const before = await evaluate("look()"), key = { key: " ", code: "Space", windowsVirtualKeyCode: 32 };
        await send("Input.dispatchKeyEvent", { type: "keyDown", text: " ", ...key });
        if (!differ(before, await evaluate("look()"))) wrong.push("Button: the space bar shows no press");
        assert.equal(await evaluate("getComputedStyle(target).outlineStyle"), "solid", "focus stays visible");
        await send("Input.dispatchKeyEvent", { type: "keyUp", ...key });
        await media({});
        assert.deepEqual(wrong, []);
      });

      await check("states: reduced motion stops every transition and animation, and popups still close", async () => {
        await media({ "prefers-reduced-motion": "reduce" });
        const moving = `[...new Set([...document.querySelectorAll('[class*="bui-"], [class*="bui-"] *')].flatMap(e => ["", "::before", "::after"].filter(part => { const s = getComputedStyle(e, part || null); return s.animationName !== "none" || s.transitionDuration.split(", ").some(time => parseFloat(time)); }).map(part => (e.getAttribute("class") ?? e.parentElement.getAttribute("class") + " > " + e.tagName) + part)))]`;
        // The studio's own page stops all motion too. Without that rule the exported CSS is on its own.
        assert.equal(await evaluate(`[...document.styleSheets].flatMap(sheet => [...sheet.cssRules].filter(rule => rule.media?.mediaText.includes("reduced-motion") && rule.cssRules[0].selectorText === "*").map(rule => sheet.deleteRule([...sheet.cssRules].indexOf(rule)))).length`), 1);
        const found = {};
        for (const { id, name } of list.filter(({ css }) => /transition|animation/.test(css))) {
          await show(name);
          const parts = await evaluate(moving);
          if (parts.length) found[id] = parts;
        }
        for (const [name, id, key] of [["Dialog", "dialog", "Enter"], ["Alert dialog", "alert-dialog", "Enter"], ["Drawer", "drawer", "Enter"], ["Popover", "popover", "Enter"], ["Menu", "menu", "Enter"], ["Select", "select", "Enter"], ["Navigation menu", "navigation-menu", "Enter"], ["Tooltip", "tooltip"], ["Preview card", "preview-card"]]) {
          await show(name);
          await take(stage("light", "Default", `:is(button, a, [role="combobox"])`));
          await focus();
          if (key) await tap(key);
          const opened = popup(`.bui-${id}-popup`);
          await wait(opened);
          const parts = await evaluate(moving);
          if (parts.length) found[`${id} open`] = parts;
          await tap("Escape");
          await wait(`!${opened}`);
        }
        await media({});
        assert.deepEqual(found, {});
      });
    }

    await check("agent: the header button opens the guide, inside the screen, and Escape closes it", async () => {
      await open("/studio", q("nav"));
      const isOpen = `${q("#agent-help")}.matches(":popover-open")`;
      for (const [width, height] of [[1440, 900], [390, 844]]) {
        await size(width, height);
        await press("Connect agent", "header");
        await wait(isOpen);
        await shot(`agent-help-${width}`);
        await press("Cursor", "#agent-help");
        assert.ok(await evaluate(`(() => { const r = ${q("#agent-help")}.getBoundingClientRect(); return r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight; })()`), `${width}: inside the screen`);
        await noSideScroll(`agent help ${width}`);
        await press("Claude Code", "#agent-help");
        for (const type of ["keyDown", "keyUp"]) await send("Input.dispatchKeyEvent", { type, key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 });
        await wait(`!${isOpen}`);
      }
      await size(1440);
    });

    await check("agent: connects through the real server, and its edit shows on the component", async () => {
      const agent = spawn(process.execPath, [join(root, "cli/dist/bambiui.mjs"), "mcp", "--no-open", "--studio", origin], { stdio: ["pipe", "pipe", "inherit"] });
      try {
        const answers = createInterface({ input: agent.stdout })[Symbol.asyncIterator]();
        const call = async (name, args = {}) => {
          agent.stdin.write(JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name, arguments: args } }) + "\n");
          const { result } = JSON.parse((await answers.next()).value);
          assert.ok(!result.isError, result.content[0].text);
          return result.content[0].text;
        };
        const [link] = /http\S+#agent=\S+/.exec(await call("connect_studio"));
        await open("/studio", q("nav"));
        await evaluate(`location.href = ${JSON.stringify(link)}`);
        await wait(q('[aria-label="AI agent"]'));
        await shot("agent-ask");
        await press("Connect", '[aria-label="AI agent"]');
        await wait(`!${q('[aria-label="AI agent"]')} && ${q('header [aria-label="Agent connected"]')}`);
        await call("get_design", { target: "studio" });
        await call("update_design", { target: "studio", changes: { components: { button: { height: 60, radius: "full" } } } });
        await wait(`${q('[data-variant-name="Default"] .bui-button')}?.getBoundingClientRect().height === 60`);
        assert.ok(await evaluate("document.documentElement.scrollHeight <= innerHeight"), "the page stays on one screen");
        await press("Agent connected", "header");
        await shot("agent-connected");
        await size(390, 844);
        await noSideScroll("agent connected");
        await shot("agent-phone");
        await size(1440);
        await press("Disconnect", "#agent-help");
        await wait(`${q('header [aria-label="Connect agent"]')} && !${q("#agent-help")}.matches(":popover-open")`);
      } finally { agent.kill(); }
    });

    await check("recovery: downloads the records of earlier versions and changes none", async () => {
      await evaluate(`localStorage.setItem("bambiui.systems.v1", "raw system"); localStorage.setItem("bambiui.studio.workspace.v1", "raw workspace")`);
      const stored = "JSON.stringify(Object.entries({ ...localStorage }).sort())", before = await evaluate(stored);
      await open("/examples/page-editor", `${q("h1")}?.textContent === "Recover saved browser data"`);
      await shot("recovery");
      await press("Download saved data");
      assert.equal((await waitForDownload()).suggestedFilename, "bambiui-local-recovery.json");
      const { records } = JSON.parse(await readFile(join(downloads, "pages/bambiui-local-recovery.json"), "utf8"));
      assert.deepEqual(records.map(({ raw }) => raw), ["raw workspace", "raw system"]);
      assert.equal(await evaluate(stored), before);
    });

    // One agent and one tab for the last two checks.
    const project = join(downloads, "project"), { call, read, set, systems, choose, connect, connected, stop } = agentWith(session, project);
    try {
      await check("agent: a change and a copy to the project reach only the system the agent read", async () => {
        await mkdir(project);
        await writeFile(join(project, "package.json"), "{}");
        await connect();
        assert.match((await read()).text, /^“Beta”/);
        await choose("Alpha");
        for (let i = 0; i < 2; i++) {
          const change = await set("button", 60), copy = await call("create_design", { target: "project", from: "studio" }), { Alpha, Beta } = await systems();
          assert.deepEqual([Alpha, Beta, await readdir(project)], [null, null, ["package.json"]], "no system and no file changed");
          for (const { failed, text } of [change, copy]) assert.ok(failed && text.includes("“Alpha”"), text);
        }
        await read();
        assert.ok(!(await set("button", 60)).failed);
        assert.equal((await systems()).Alpha, 60);

        await choose("Moss");
        await read();
        const before = Object.keys(await systems()).length, answers = await Promise.all([set("button", 50), set("badge", 21), set("kbd", 22)]);
        assert.ok(answers.every(({ failed }) => !failed), JSON.stringify(answers));
        assert.equal(Object.keys(await systems()).length, before + 1, "three changes to a starter reach one copy");
      });

      await check("agent: a reload and links stay connected, a tab opened from the studio asks", async () => {
        const answers = async () => assert.ok(!(await read()).failed);
        await evaluate("window.before = true");
        await send("Page.reload");
        await wait(`!window.before && document.readyState === "complete" && ${connected}`);
        await answers();
        await evaluate("window.same = true");
        await press("bambiui home", "header");
        await wait(`location.pathname === "/" && ${q("h1")}`);
        await press("Open the studio");
        await wait(`location.pathname === "/studio" && ${connected}`);
        assert.ok(await evaluate("window.same"), "without loading the page again");
        await answers();

        // The new tab starts with a copy of this one's sessionStorage.
        await send("Runtime.evaluate", { expression: `window.opened = window.open("/studio"), 0`, userGesture: true });
        const its = selector => `opened.document.querySelector(${JSON.stringify(selector)})`;
        await wait(`opened.document.readyState === "complete" && ${its('[aria-label="AI agent"]')}?.textContent.includes("Connect only if you asked it to")`);
        await answers();
        assert.ok(await evaluate(connected), "the first tab keeps the agent");
        await evaluate("opened.before = true, opened.location.reload()");
        await wait(`!opened.before && opened.document.readyState === "complete" && ${its('header [aria-label="Connect agent"]')}`);
        await answers();
        assert.ok(await evaluate(connected), "reloading is no answer to the question");
        await evaluate("opened.close()");
      });
    } finally { stop(); }
  };

  /** What the checks of the components share: popups opened and closed with real keys, and the studio with the probe in its page. */
  const examples = session => {
    const { send, evaluate } = session, { open, press, tap, media, system } = tools(session);
    const until = (test, ms) => evaluate(`until(() => ${test}, ${ms})`);
    const mouse = (type, { x, y }, more) => send("Input.dispatchMouseEvent", { type, x, y, ...more });
    /** Opens popup number i of the page, or of the popup that is open: with a real key or click, or only the focus for hints. */
    const enter = async (i, root = "document") => {
      await tap("Shift"); // after a click, the browser shows a focus from a script as one of the mouse, and hints stay closed
      const kind = await evaluate(`(() => { window.before = shown("[class*='-popup']").length; const e = openers(${root})[${i}]; e.scrollIntoView({ block: "center", behavior: "instant" });
        const r = e.getBoundingClientRect(); if (e.matches(".bui-context-menu-area")) return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; e.focus(); return e.matches("input") ? "ArrowDown" : e.matches(".bui-preview-card-trigger, [data-base-ui-tooltip-trigger]") ? "" : "Enter"; })()`);
      if (kind.x) for (const [type, buttons] of [["mousePressed", 2], ["mouseReleased", 0]]) await mouse(type, kind, { button: "right", buttons, clickCount: 1 });
      else if (kind) await tap(kind);
      return until(`shown("[class*='-popup']").length > before && !document.querySelector("[data-starting-style]")`);
    };
    const leave = async () => { for (let i = 0; i < 4 && await evaluate(`popup("*")`); i++) { await tap("Escape"); await until(`!popup("*")`, 300); } await evaluate("document.activeElement.blur()"); };
    /** The first popup of a variant of this mode, open. */
    const opened = async (mode, variant) => { await evaluate(`window.only = document.querySelector('div[data-bui-mode="${mode}"] [data-variant-name="${variant}"]'), 0`); assert.ok(await enter(0, "only"), `${await evaluate("document.activeElement.outerHTML.slice(0, 200)")}: its popup opens`); };
    const start = async () => {
      await open("/studio", q("nav"));
      await system("Fawn");
      await press("Light");
      await media({ "prefers-reduced-motion": "reduce" });
      await evaluate(`window.css = ${JSON.stringify(files(create()).css)}, 0`);
      await evaluate(probe);
    };
    /** These checks do not build on each other, so the ones after a failure run too. */
    const failed = [], collect = (name, task) => check(name, task).catch(error => failed.push(error));
    const report = () => { if (failed.length) throw new AggregateError(failed, failed.map(error => error.message).join("\n\n")); };
    return { until, mouse, enter, leave, opened, start, collect, report };
  };

  /** Ids, names, selectors and keys of every component. Findings are collected, so one defect does not hide the next. */
  const components = async session => {
    const { send, evaluate } = session, { press, tap, soon, media, show, system, shot } = tools(session), { until, mouse, enter, leave, opened, start, collect, report } = examples(session);
    const named = new Set("button link textbox searchbox combobox listbox checkbox radio switch slider spinbutton tab tabpanel menu menubar menuitem menuitemcheckbox menuitemradio option dialog alertdialog radiogroup tablist toolbar table progressbar meter image region".split(" "));
    // Not navigation: a landmark needs a name only next to another one of its kind.
    /** In these, two entries with one name cannot be told apart. */
    const groups = new Set("radiogroup listbox menu menubar tablist toolbar group".split(" "));
    /** Ids that occur twice and controls without a name, or with that of their neighbor, in the page as it is now. */
    const audit = async where => {
      const found = (await evaluate(`(() => { const ids = [...document.querySelectorAll("[id]")].map(e => e.id); return [...new Set(ids.filter((id, i) => ids.indexOf(id) !== i))]; })()`)).map(id => `${where}: the id ${id} is there twice`);
      const { nodes } = await send("Accessibility.getFullAXTree"), byId = new Map(nodes.map(node => [node.nodeId, node])), seen = new Set();
      const at = async ({ backendDOMNodeId }) => {
        const { object } = await send("DOM.resolveNode", { backendNodeId: backendDOMNodeId });
        return (await send("Runtime.callFunctionOn", { objectId: object.objectId, returnByValue: true, functionDeclaration: `function() { const e = this.nodeType === 1 ? this : this.parentElement; return (e.closest("[data-variant-name]")?.dataset.variantName ?? "popup") + " <" + e.tagName.toLowerCase() + " class=\\"" + (e.getAttribute("class") ?? "") + "\\">"; }` })).result.value;
      };
      for (const node of nodes) {
        const role = node.role?.value, name = node.name?.value?.trim();
        if (node.ignored || !named.has(role)) continue;
        if (!name) { found.push(`${where}, ${await at(node)}: a ${role} without a name`); continue; }
        let group = byId.get(node.parentId);
        while (group && (group.ignored || !groups.has(group.role?.value))) group = byId.get(group.parentId);
        const key = `${group?.nodeId} ${role} ${name}`;
        if (group && seen.has(key)) found.push(`${where}, ${await at(node)}: two of ${role} “${name}” in one ${group.role.value}`);
        seen.add(key);
      }
      return found;
    };
    const away = () => mouse("mouseMoved", { x: 1, y: 1 });
    /** Points at, and where a rule asks for it presses, what the open rules for that need. Tells whether there was any. */
    const point = async () => {
      let moved = false;
      for (let at; (at = await evaluate("pointed()")); moved = true) {
        await mouse("mouseMoved", at);
        if (at.press) await mouse("mousePressed", at, { button: "left", buttons: 1, clickCount: 1 });
        await soon();
        await evaluate("scan()");
        if (at.press) { await away(); await mouse("mouseReleased", { x: 1, y: 1 }, { button: "left", buttons: 0, clickCount: 1 }); await evaluate("document.activeElement.blur()"); }
      }
      await away();
      return moved;
    };
    /** Pulls the last of these to the right with the mouse, and lets go. */
    const drag = async selector => {
      const at = await evaluate(`(() => { const r = shown(${JSON.stringify(selector)}).at(-1).getBoundingClientRect(); return { x: r.x + 20, y: r.y + 12 }; })()`);
      await mouse("mousePressed", at, { button: "left", buttons: 1, clickCount: 1 });
      for (let by = 20; by <= 200; by += 20) { await mouse("mouseMoved", { ...at, x: at.x + by }, { button: "left", buttons: 1 }); await soon(); }
      await mouse("mouseReleased", { ...at, x: at.x + 200 }, { button: "left", buttons: 0, clickCount: 1 });
      await soon();
    };
    await start();
    await press("Both");
    await evaluate("scan()");
    await press("Light");
    // The studio around the examples has selects with hundreds of options, which would be read out each time.
    await evaluate(`document.head.append(window.bare = Object.assign(document.createElement("style"), { textContent: "header:not([data-variant-name] *), nav[aria-label='Foundations and components'], main > section > :not(:has([data-bui-mode])) { display: none !important; } main > section { display: block !important; }" })), 0`);
    const interactive = new Set();

    await collect("components: every id is there once and every control has a name, with each popup open", async () => {
      const found = [];
      for (const { id, name, css } of list) {
        // A trigger that the mouse just left can close its popup a moment later, also one that a key opens since then. So the keys get examples that no mouse was on.
        const anew = async () => { await show("Separator"); await show(name); };
        await show(name);
        if (await evaluate(`[...document.querySelectorAll("[data-variant-name] *")].some(e => e.tabIndex >= 0 && e.checkVisibility())`)) interactive.add(id);
        await evaluate("scan()");
        found.push(...await audit(id));
        await evaluate("visit()");
        if (await point()) await anew();
        if (css.includes('[dir="rtl"]')) await evaluate(`document.dir = "rtl", scan(), document.dir = "", 0`);
        const count = await evaluate("openers().length");
        for (let i = 0; i < count; i++) {
          const variant = await evaluate(`openers()[${i}].closest("[data-variant-name]").dataset.variantName`);
          if (!await enter(i)) { found.push(`${id} ${variant}: its popup does not open`); await leave(); continue; }
          found.push(...await audit(`${id} ${variant}, open`));
          const moved = await point();
          if (await evaluate(`openers(shown("[class*='-popup']").at(-1)).some(e => !e.matches("input"))`)) {
            if (await enter(0, `shown("[class*='-popup']").at(-1)`)) found.push(...await audit(`${id} ${variant}, second popup`));
            else found.push(`${id} ${variant}: its second popup does not open`);
          }
          if (id === "drawer" && !i) await drag(".bui-drawer-popup");
          await leave();
          if (moved) await anew();
        }
        if (id !== "toast") continue;
        // Toasts of every kind, and four of one kind, of which the first no longer fits. Then one is thrown out to the right.
        const notify = async n => { await evaluate(`document.querySelectorAll("[data-variant-name] .bui-button")[${n}].focus()`); await tap("Enter"); };
        await notify(3);
        await until(`shown(".bui-toast-action").length`);
        await point();
        for (const n of [0, 0, 0, 0, 1, 2, 4, 5]) await notify(n);
        await until(`shown(".bui-toast").length > 7`);
        found.push(...await audit("toast, shown"));
        await evaluate("visit()");
        await point();
        await drag(".bui-toast");
      }
      assert.deepEqual(found, []);
    });

    await collect("components: the keys of every interactive family do what they should", async () => {
      const found = [];
      // With motion, as most people have it. Panels skip the first and last style of a transition without it.
      await media({});
      for (const { id, name } of list) {
        if (interactive.has(id) !== Boolean(keyboard[id])) found.push(`${id}: ${interactive.has(id) ? "has a Tab stop, but no row in the keyboard table" : "is in the keyboard table, but has no Tab stop"}`);
        for (const [variant, ...steps] of keyboard[id] ?? []) {
          await show("Separator");
          await show(name);
          // The box around the variant takes the focus first, so Tab goes to its first control.
          await evaluate(`window.at = ${q(`[data-variant-name="${variant}"]`)}; at.scrollIntoView({ block: "center", behavior: "instant" }); at.tabIndex = -1; at.focus({ preventScroll: true })`);
          for (let i = 0; i < steps.length; i += 2) {
            const [key, expected] = [steps[i], steps[i + 1]], label = `${id} ${variant}: ${steps.filter((_, n) => n % 2 === 0 && n <= i).map(key => key === " " ? "Space" : key).join(", ")}`;
            await evaluate("window.from = place(), 0");
            await tap(key);
            if (!await until(expected)) { found.push(`${label}: expected ${expected}, focus is on ${await evaluate(`document.activeElement.outerHTML.slice(0, 160)`)}, shown ${await evaluate(`JSON.stringify([shown("[data-highlighted]").map(words), words(at)])`)}`); break; }
            const wrong = /^Arrow/.test(key) && await evaluate(`(() => { const to = place(); if (to.e === from.e || !to.in || to.in !== from.in) return ""; const ok = { ArrowDown: to.top >= from.bottom - 1, ArrowUp: to.bottom <= from.top + 1, ArrowRight: to.left >= from.right - 1, ArrowLeft: to.right <= from.left + 1 }.${key}; return ok ? "" : words(from.e) + " to " + words(to.e) + ", which is " + Math.round(to.x - from.x) + "px across and " + Math.round(to.y - from.y) + "px down"; })()`);
            if (wrong) { found.push(`${label}: goes from ${wrong}`); break; }
          }
          await leave();
        }
      }
      for (const id of Object.keys(keyboard)) if (!list.some(c => c.id === id)) found.push(`${id}: is in the keyboard table, but not in the catalog`);
      assert.deepEqual(found, []);
    });

    await collect("components: every selector of the exported CSS matches something", async () => {
      const left = await evaluate("[...unmatched.keys()]"), known = Object.values(unreached).flat();
      assert.deepEqual({ "never matches": left.filter(selector => !known.includes(selector)), "excluded, but matches or is gone": known.filter(selector => !left.includes(selector)) }, { "never matches": [], "excluded, but matches or is gone": [] });
    });

    // The examples alone are no longer enough: these two change the system and the mode.
    await evaluate("bare.disabled = true, observer.disconnect(), 0");
    await collect("components: the highlighted page in the menu of a Breadcrumb has 4.5:1 in six modes", async () => {
      const weak = [], hex = color => `#${color.match(/\d+/g).slice(0, 3).map(part => Number(part).toString(16).padStart(2, "0")).join("")}`;
      await media({ "prefers-reduced-motion": "reduce" });
      await show("Breadcrumb");
      await press("Both");
      for (const starter of ["Fawn", "Moss", "Flint"]) {
        await system(starter);
        for (const mode of ["light", "dark"]) {
          await opened(mode, "WithMenu");
          await until("active()");
          const ratio = contrastRatio(...(await evaluate(`(() => { const { color, backgroundColor } = getComputedStyle(shown("[role][data-highlighted]")[0]); return [color, backgroundColor]; })()`)).map(hex));
          if (ratio < 4.5) weak.push(`${starter} ${mode}: ${ratio.toFixed(2)}`);
          await leave();
        }
      }
      assert.deepEqual(weak, []);
    });

    await collect("components: the options of a Checkbox group have 24 px of size or spacing in six modes, also without a gap", async () => {
      const close = [];
      await show("Checkbox group");
      await press("Both");
      for (const starter of ["Fawn", "Moss", "Flint"]) {
        await system(starter);
        // WCAG 2.5.8: a target is 24 px high, or a circle of 24 px around its center meets no other one.
        const { groups, small } = await evaluate(`(() => {
          const small = [], groups = [...document.querySelectorAll(".bui-checkbox-group")];
          for (const gap of ["", "0px"]) for (const e of groups) {
            e.style.setProperty("--bui-checkbox-group-gap", gap);
            const boxes = [...e.querySelectorAll(".bui-checkbox-label")].map(label => label.getBoundingClientRect());
            boxes.forEach((box, i) => { const step = i ? (box.top + box.bottom - boxes[i - 1].top - boxes[i - 1].bottom) / 2 : 24; if (Math.min(box.height, boxes[i - 1]?.height ?? 24) < 24 && step < 23.99) small.push([e.closest("[data-bui-mode]").dataset.buiMode, e.closest("[data-variant-name]").dataset.variantName, gap && "no gap", step.toFixed(2)].join(" ")); });
            e.style.removeProperty("--bui-checkbox-group-gap");
          }
          return { groups: groups.length, small };
        })()`);
        assert.ok(groups > 1, "light and dark are in view");
        close.push(...small.map(found => `${starter} ${found}`));
        await shot(`checkbox-group-${starter.toLowerCase()}`);
      }
      assert.deepEqual(close, []);
    });

    report();
  };

  /** Components in forced colors, in the browser of the studio. */
  const forced = async session => {
    const { send, evaluate } = session, { press, tap, soon, media, show, system, shot } = tools(session), { until, leave, opened, start, collect, report } = examples(session);
    await start();
    await evaluate("observer.disconnect(), 0");

    await collect("components: every popup has an edge in forced colors, also where a starter gives it no border", async () => {
      const open = [], look = async (starter, { id, name }) => {
        await show(name);
        if (id === "toast") { await evaluate(`document.querySelector('[data-variant-name="Default"] button').focus()`); await tap("Enter"); await until(`shown(".bui-toast").length`); }
        else await opened("light", "Default");
        const box = await evaluate(`(() => { const r = shown(".bui-${id}${id === "toast" ? "" : "-popup"}").at(-1).getBoundingClientRect(), x = Math.round(r.x), y = Math.round(r.y); return { x, y, width: Math.round(r.right) - x, height: Math.round(r.bottom) - y, seen: [innerWidth, innerHeight] }; })()`);
        const { data } = await send("Page.captureScreenshot", { format: "png", optimizeForSpeed: true });
        /** Seven pixels across the middle of each side that is not at the edge of the screen. */
        const sides = await evaluate(`(async ({ x, y, width, height, seen }) => {
          const image = Object.assign(new Image(), { src: "data:image/png;base64,${data}" });
          await image.decode();
          const context = Object.assign(document.createElement("canvas"), { width: image.width, height: image.height }).getContext("2d");
          context.drawImage(image, 0, 0);
          const line = (x, y, dx, dy) => Array.from({ length: 7 }, (_, i) => "#" + [...context.getImageData(x + dx * (i - 3), y + dy * (i - 3), 1, 1).data].slice(0, 3).map(c => c.toString(16).padStart(2, "0")).join(""));
          const cx = x + (width >> 1), cy = y + (height >> 1);
          return Object.entries({ left: x > 3 && line(x, cy, 1, 0), right: x + width < seen[0] - 3 && line(x + width, cy, 1, 0), top: y > 3 && line(cx, y, 0, 1), bottom: y + height < seen[1] - 3 && line(cx, y + height, 0, 1) }).filter(([, colors]) => colors);
        })(${JSON.stringify(box)})`);
        assert.ok(sides.length, `${id}: a side is in view`);
        for (const [side, colors] of sides) if (!colors.some((color, i) => i && contrastRatio(colors[i - 1], color) >= 3)) open.push(`${starter} ${id}: no edge on the ${side}`);
        if (id === "tooltip") await shot(`forced-tooltip-${starter.toLowerCase()}`);
        await leave();
      };
      const popups = list.filter(({ id, css }) => id === "toast" || css.includes(`.bui-${id}-popup {`));
      assert.ok(popups.length > 10, "the catalog names the popups");
      await press("Light");
      await media({ "forced-colors": "active", "prefers-reduced-motion": "reduce" });
      for (const starter of ["Moss", "Fawn", "Flint"]) {
        await system(starter);
        for (const component of popups) if (starter === "Moss" || component.id === "tooltip") await look(starter, component);
      }
      assert.deepEqual(open, []);
    });

    await collect("components: the Spinner, sort and select icons have 3:1 in light and dark forced colors", async () => {
      const weak = [], palette = scheme => media({ "forced-colors": "active", "prefers-color-scheme": scheme, "prefers-reduced-motion": "reduce" });
      const atLeast = (label, a, b) => { const ratio = contrastRatio(a, b); if (ratio < 3) weak.push(`${label}: ${ratio.toFixed(2)}`); };
      await media({ "prefers-reduced-motion": "reduce" });
      await press("Both");
      /** In this mode and variant: the head and ring of a Spinner, the arrow of a select and what it lies on, or the two sort arrows and the page. As they show, with their opacity over the page. */
      await evaluate(`window.icons = (mode, variant) => {
        const at = document.querySelector('div[data-bui-mode="' + mode + '"] [data-variant-name="' + variant + '"]'), page = at.appendChild(document.createElement("i"));
        page.style.backgroundColor = "Canvas";
        at.scrollIntoView({ block: "center" });
        const numbers = color => color.match(/[\\d.]+/g).map(Number), under = numbers(getComputedStyle(page).backgroundColor);
        page.remove();
        const solid = (color, opacity = 1) => { const over = numbers(color), alpha = (over[3] ?? 1) * opacity; return "#" + [0, 1, 2].map(i => Math.round(over[i] * alpha + under[i] * (1 - alpha)).toString(16).padStart(2, "0")).join(""); };
        const style = selector => getComputedStyle(at.querySelector(selector)), spinner = at.querySelector(".bui-spinner"), sort = at.querySelector(".bui-table-sort");
        if (spinner) return [solid(style(".bui-spinner").borderTopColor), solid(style(".bui-spinner").borderRightColor)];
        if (sort) return [...["up", "down"].map(part => { const { stroke, opacity } = style('.bui-table-sort [data-part="' + part + '"]'); return solid(stroke, +opacity); }), solid("rgba(0, 0, 0, 0)"), sort.dataset.sorted ?? ""];
        return [solid(style(".bui-native-select > svg").stroke), solid(style("select").backgroundColor)];
      }, 0`);
      for (const starter of ["Moss", "Fawn", "Flint"]) {
        await system(starter);
        for (const [name, variant] of [["Spinner", "Default"], ["Spinner", "CurrentColor"], ["Native select", "Default"], ["Table", "Sortable"]]) {
          await show(name);
          for (const sorted of name === "Table" ? ["", "asc", "desc"] : [""]) {
            if (sorted) { await evaluate(`for (const at of document.querySelectorAll('[data-variant-name="${variant}"]')) at.querySelector(".bui-table-sort").click()`); await soon(); }
            for (const scheme of ["light", "dark"]) {
              await palette(scheme);
              for (const mode of ["light", "dark"]) {
                const label = `${starter} ${mode}, ${scheme} palette: ${name} ${variant}`, [a, b, page, now] = await evaluate(`icons("${mode}", "${variant}")`);
                if (starter === "Fawn" && mode === "dark" && sorted !== "desc") await shot(`forced-icons-${`${name} ${sorted || variant}`.toLowerCase().replaceAll(" ", "-")}-${scheme}`);
                if (name !== "Table") { atLeast(label, a, b); continue; }
                assert.equal(now, sorted, `${label}: the click sorts`);
                if (sorted) atLeast(`${label}, the arrows of ${sorted}`, a, b);
                if (sorted !== "desc") atLeast(`${label}, up ${sorted || "at rest"}`, a, page);
                if (sorted !== "asc") atLeast(`${label}, down ${sorted || "at rest"}`, b, page);
              }
            }
          }
        }
        await media({ "prefers-reduced-motion": "reduce" });
      }
      await media({});
      assert.deepEqual(weak, []);
    });
    report();
    // Where the next check starts.
    await system("Fawn");
    await press("Light");
    await show("Button");
  };

  const firstEdit = async session => {
    const { send, evaluate, wait, click } = session, { frame, open, press } = tools(session);
    await check("studio: the first edit on a starter works like one on a copy, and a real switch drops drafts", async () => {
      const trigger = q("header button[aria-expanded]"), keys = { ArrowRight: 39, Enter: 13, Escape: 27, "#": 51 };
      const key = async (key, text = key.length === 1 ? key : undefined) => {
        const event = { key, code: key.length > 1 ? key : "", windowsVirtualKeyCode: keys[key] ?? key.toUpperCase().charCodeAt(0) };
        await send("Input.dispatchKeyEvent", { type: text ? "keyDown" : "rawKeyDown", text, ...event });
        await send("Input.dispatchKeyEvent", { type: "keyUp", ...event });
      };
      const type = async text => { for (const letter of text) await key(letter); };
      const named = name => wait(`${trigger}.title === ${JSON.stringify(name)}`);
      const choose = async name => { await click("header button[aria-expanded]"); await click(`header ul button[title=${JSON.stringify(name)}]`); await named(name); };
      /** Opens Fawn, or a new copy of it, on this page of the panel, and keeps the control so a replaced one is noticed. */
      const begin = async (kind, page, selector) => {
        await choose("Fawn");
        if (kind === "copy") { await click("header button[aria-expanded]"); await press("Duplicate", "header"); await key("Escape"); await wait(`${trigger}.title !== "Fawn" && !${q("#system-name")}`); }
        await press(page, "nav");
        await evaluate(`(() => { window.control = ${q(selector)}; control.focus(); if (control.select) control.select(); })()`);
      };
      /** What was stored, what the control shows, and if it is still the same one with focus. */
      const result = async path => {
        await frame();
        return evaluate(`(() => { const { active } = JSON.parse(sessionStorage.getItem("bambiui.token-studio.view.v1")), saved = JSON.parse(localStorage.getItem("bambiui.token-studio.system.v1." + active));
          return { stored: saved?.design.foundation.${path}, shown: control.value, focus: document.activeElement === control ? "kept" : "on " + document.activeElement.tagName }; })()`);
      };
      const edits = {
        typing: async kind => { await begin(kind, "Spacing", "#f-md"); await type("16"); return result("spacing.md"); },
        arrows: async kind => { await begin(kind, "Spacing", '[aria-label="sm slider"]'); for (let i = 0; i < 5; i++) await key("ArrowRight"); return result("spacing.sm"); },
        drag: async kind => {
          await begin(kind, "Spacing", '[aria-label="lg slider"]');
          const { x, y } = await evaluate("(() => { const r = control.getBoundingClientRect(); return { x: r.x + 8 + (control.value - control.min) / (control.max - control.min) * (r.width - 16), y: r.y + r.height / 2 }; })()");
          const mouse = (type, by, buttons) => send("Input.dispatchMouseEvent", { type, x: x + by, y, button: "left", buttons, clickCount: 1 });
          await mouse("mousePressed", 0, 1);
          for (let by = 10; by <= 140; by += 10) await mouse("mouseMoved", by, 1);
          await mouse("mouseReleased", 140, 0);
          return result("spacing.lg");
        },
        enter: async kind => { await begin(kind, "Color", "#brand-hex"); await type("#2563eb"); await key("Enter", "\r"); return result("color.source"); },
        // The browser's color dialog sends its events to the input it was opened from.
        color: async kind => {
          await begin(kind, "Color", "#brand");
          for (const color of ["#112233", "#223344", "#334455"]) {
            await evaluate(`Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(control, "${color}"); control.dispatchEvent(new Event("input", { bubbles: true })); 0`);
            await frame();
          }
          return result("color.source");
        },
      };
      await open("/studio", q("nav"));
      const starter = {}, copy = {};
      for (const [name, run] of Object.entries(edits)) { starter[name] = await run("starter"); copy[name] = await run("copy"); }
      const done = (stored, shown = String(stored)) => ({ stored, shown, focus: "kept" });
      assert.ok(copy.drag.stored > 30, `the drag moves far: ${copy.drag.stored}`);
      const expected = { typing: done(16), arrows: done(9), drag: done(copy.drag.stored), enter: done("#2563eb"), color: done("#334455") };
      assert.deepEqual(copy, expected, "on a copy");
      assert.deepEqual(starter, expected, "on a starter");

      // Undo takes back the edit, not the copy it made.
      await edits.enter("starter");
      const made = await evaluate(`${trigger}.title`), draft = `${q("#brand-hex")}.value`;
      await press("Undo");
      assert.notEqual(await evaluate(draft), "#2563eb");
      assert.deepEqual(await evaluate(`[${trigger}.title, ${q('[aria-label="Undo"]')}.disabled]`), [made, true]);

      const source = await evaluate(draft), unfinished = async () => {
        await evaluate(`(() => { const e = ${q("#brand-hex")}; e.focus(); e.select(); })()`);
        await type("#12");
        assert.equal(await evaluate(draft), "#12");
      };
      await unfinished();
      await choose("Fawn");
      assert.equal(await evaluate(draft), source, "a switch in the menu, back to the starter it came from");
      await choose(made);
      await unfinished();
      // Another tab deletes the open system. Focus stays in the field, so only a new field drops the draft.
      await evaluate(`(() => { const other = document.body.appendChild(document.createElement("iframe")); other.contentWindow.localStorage.removeItem("bambiui.token-studio.system.v1." + JSON.parse(sessionStorage.getItem("bambiui.token-studio.view.v1")).active); other.remove(); })()`);
      await wait(`${trigger}.title !== ${JSON.stringify(made)}`);
      assert.match(await evaluate(draft), /^#[0-9a-f]{6}$/, "a switch because of another tab");
    });
  };

  /** Storage is filled for real; Beta is open and the agent has read it. */
  const saving = async (session, { call, set, systems, choose }) => {
    const { send, evaluate, wait } = session, { shot, size, show, tap, noSideScroll } = tools(session);
    const height = "#t-height", warning = `[...document.querySelectorAll("body [role=status]")].find(e => e.textContent.includes("not saved: this browser"))`, note = `[...document.querySelectorAll("body [role=status]")].at(-1).textContent`;
    const up = async () => { await evaluate(`${q(height)}.focus()`); await tap("ArrowUp"); };
    await check("saving: a full storage is said below the header and to the agent, until each system is saved", async () => {
      const known = Object.keys(await systems()).length;
      await show("Button");
      await evaluate(`(() => { let text = ""; for (let size = 2 ** 22; size >= 1; size /= 2) try { localStorage.setItem("fill", text + "x".repeat(size)); text += "x".repeat(size); } catch {} })()`);
      await up();
      await wait(`${warning}?.checkVisibility()`);
      assert.equal(await evaluate(`${q("header button[aria-expanded]")}.ariaExpanded`), "false");
      assert.match(await evaluate(`${warning}.textContent`), /^“Beta” is not saved/);
      assert.equal((await systems()).Beta, null, "the browser refused it");
      const { text, failed } = await set("button", 60);
      assert.ok(!failed && /Changed in “Beta”[\s\S]*Not saved: .*“Beta”/.test(text), text);
      const made = await call("create_design", { target: "studio", from: "defaults", name: "A long name ".repeat(5).trim() });
      assert.ok(/Not saved/.test(made.text), made.text);
      for (const width of [1440, 768, 390]) {
        await size(width);
        await noSideScroll(`not saved ${width}`);
        assert.deepEqual(await evaluate(`[...document.querySelectorAll("header a, header button")].filter(e => { const r = e.getBoundingClientRect(); return e.checkVisibility() && (r.left < 0 || r.right > innerWidth || r.bottom > ${warning}.getBoundingClientRect().top); }).map(e => e.textContent)`), [], `${width}: the header fits`);
        await shot(`not-saved-${width}`);
      }
      await size(1440);
      await choose("Alpha");
      assert.match(await evaluate(`${warning}.textContent`), /^“Beta” and “A long name/, "it stays with another system open");
      await evaluate(`localStorage.removeItem("fill")`);
      await up();
      await wait(`!${warning}`);
      const saved = await systems();
      assert.deepEqual([saved.Beta, typeof saved.Alpha, Object.keys(saved).length], [60, "number", known + 1]);
    });

    await check("saving: a change and a deletion in another tab are said in this one", async () => {
      await evaluate(`window.opened = window.open("/studio"), 0`);
      await wait(`opened.document.readyState === "complete" && opened.document.querySelector("header button[aria-expanded]")?.textContent === "Alpha"`); // not only the page as it was built, which shows a starter
      const there = script => evaluate(`(() => { const { document } = opened, trigger = document.querySelector("header button[aria-expanded]"); ${script} })()`);
      await there(`if (trigger.textContent !== "Alpha") throw Error("open there: " + trigger.textContent); const input = document.querySelector("${height}");
        Object.getOwnPropertyDescriptor(opened.HTMLInputElement.prototype, "value").set.call(input, "47"); input.dispatchEvent(new opened.Event("input", { bubbles: true }));`);
      await wait(`${q('[aria-label="Undo"]')}.disabled`);
      if (await evaluate("document.hidden")) { // the other tab is in front: the news waits for the reader
        assert.doesNotMatch(await evaluate(note), /another tab/);
        await send("Page.bringToFront");
      }
      await wait(`${note}.startsWith("“Alpha” was changed in another tab.")`);
      await size(390);
      await shot("changed-elsewhere-390");
      await there(`opened.confirm = () => true; trigger.click();`);
      await wait(`opened.document.querySelector('header [aria-label="Delete"]')`);
      await there(`document.querySelector('header [aria-label="Delete"]').click();`);
      await wait(`${note}.startsWith("“Alpha” was deleted in another tab. Another system is open here now.")`);
      assert.notEqual(await evaluate(`${q("header button[aria-expanded]")}.textContent`), "Alpha");
      await size(1440);
      await shot("deleted-elsewhere");
      await evaluate("opened.close()");
    });
  };

  /** Before the agent of that browser connects. The crowded studio: long names, work that is not saved, a copy that failed, an agent's question and a refused entry, all at once. */
  const small = async (session, { choose }) => {
    const { evaluate, wait, click, send } = session, { shot, size, open, press, tap, noSideScroll } = tools(session);
    await check("small screens: every control can be reached by pointer and keyboard, and the preview keeps its room", async () => {
      const found = [], names = ["one", "two"].map(end => `A long name for a system of our own, the ${end}`), trigger = q("header button[aria-expanded]"), menu = q("header [role=group]:has(li)");
      const at = async (state, root, more = "[]", ...before) => {
        for (const [width, height] of [[320, 256], [320, 640], [640, 512], [844, 390], [360, 640]]) {
          await size(width, height);
          for (const script of before) await evaluate(script);
          await noSideScroll(`${state} ${width}`);
          if (height < 400) await shot(`small-${width}x${height}-${state}`);
          found.push(...(await evaluate(`[...${more}, ...unreachable(${root})]`)).map(what => `${width}x${height}, ${state}: ${what}`));
        }
      };
      /** Real Tab presses from the first control on, and the controls they do not get to. */
      const byTab = async (state, root) => {
        await evaluate(`window.missed = new Set(controls(${root})), addEventListener("focusin", e => missed.delete(e.target)), controls(${root})[0].focus(), 0`);
        const count = await evaluate("missed.size");
        await Promise.all(Array.from({ length: count + 2 }, () => ["keyDown", "keyUp"].map(type => send("Input.dispatchKeyEvent", { type, key: "Tab", code: "Tab", windowsVirtualKeyCode: 9 }))).flat());
        found.push(...await evaluate(`[...missed].map(e => "${state}: Tab does not get to " + (e.ariaLabel || e.id || e.textContent))`));
      };
      await evaluate(`(${JSON.stringify([...Array.from({ length: 198 }, (_, i) => `System ${i}`), ...names])}).forEach((name, i) => localStorage.setItem("bambiui.token-studio.system.v1.small-" + i, JSON.stringify({ name, created: i + 1, design: ${JSON.stringify(create())}, catalog: ${list.length} })))`);
      await open("/studio", q("nav"));
      await evaluate(reach);
      const full = `Storage.prototype.setItem = () => { throw new Error("full"); }`;
      await evaluate(`window.store = Storage.prototype.setItem, ${full}, navigator.clipboard.writeText = () => Promise.reject(new Error("no")), 0`);
      await choose(names[0]);
      // The first edit that is not saved, far down the page, with the field at the top of the screen. The agent's question below makes the page long enough for that.
      const question = q('[aria-label="AI agent"]'), arrive = `new Promise(done => { addEventListener("hashchange", () => requestAnimationFrame(() => requestAnimationFrame(() => done(scrollY)))); location.hash = "#agent=5123.0123456789abcdefKEY"; })`;
      await size(320, 256);
      await evaluate(arrive);
      const save = async () => { await evaluate(`Storage.prototype.setItem = store, (e => { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(e, "44"); e.dispatchEvent(new Event("input", { bubbles: true })); })(${q("#t-height")})`); await wait(`!${q("header + [role=status]")}.textContent`); };
      const atTop = async y => { await click("#t-height"); await evaluate(`scrollBy(0, ${q("#t-height")}.getBoundingClientRect().top - ${y})`); };
      await atTop(12);
      const place = `Math.round(${q("#t-height")}.getBoundingClientRect().top)`, before = await evaluate(place);
      assert.ok(before < 20, `the field is at the top, at ${before}`);
      await tap("ArrowUp");
      await wait(`${q("header + [role=status]")}.textContent`);
      await shot("small-320x256-not-saved");
      assert.equal(await evaluate(place), before, "the field in use stays where it is");
      const seen = await evaluate(`[...document.querySelectorAll("body *")].filter(e => !e.children.length && /not saved/i.test(e.textContent) && !e.closest("script, style")).map(e => { const r = e.getBoundingClientRect(), f = ${q("#t-height")}.getBoundingClientRect(); return { status: Boolean(e.closest("[role=status], [role=alert]")), hidden: Boolean(e.closest("[aria-hidden=true]")), shown: r.top >= 0 && r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight && (r.top >= f.bottom || r.bottom <= f.top) }; })`);
      assert.deepEqual(seen, [{ status: true, hidden: false, shown: false }, { status: false, hidden: true, shown: true }], "said once to screen readers, and once on screen, clear of the field");
      // Saved again with the page at its end, which gets shorter then.
      await evaluate("scrollTo(0, 9999)");
      const main = `Math.round(${q("main")}.getBoundingClientRect().top)`, from = await evaluate(main);
      await save();
      assert.equal(await evaluate(main), from, "the screen stays where it is when the warning goes");
      await choose("Fawn");
      await atTop(84); // where that line comes low
      await evaluate(`${full}, 0`);
      await tap("ArrowUp");
      assert.ok(await evaluate(`((note, line) => note.textContent.startsWith("Created") && line.bottom <= note.getBoundingClientRect().top && note.getBoundingClientRect().bottom <= innerHeight)([...document.querySelectorAll("[role=status]")].at(-1), ${q("header ~ [aria-hidden=true]")}.getBoundingClientRect())`), "the note about the copy is clear of that line");
      await shot("small-320x256-not-saved-copy");
      await save();
      await evaluate(`${full}, 0`);
      await size(1440);
      for (const name of names) { await choose(name); await click("#t-height"); await tap("ArrowUp"); }
      await press("Export", "header");
      await press("Copy init command");
      await wait(`document.body.textContent.includes("are not saved") && ${q("textarea[readonly]")}`);
      await size(320, 256);
      await evaluate("document.activeElement.blur(), scrollTo(0, 0)");
      await evaluate(arrive);
      assert.ok(await evaluate(`(({ top, bottom }) => top >= 0 && bottom <= innerHeight + 1)(${question}.getBoundingClientRect())`), "an agent's question comes into view");
      await click("#import");
      assert.equal(await evaluate("scrollY"), await evaluate(arrive), "but not while a field is in use");
      const bars = `[${q("main")}, ...document.querySelectorAll("main ~ [role=region]")].flatMap((e, i, all) => Math.abs(e.getBoundingClientRect().bottom - (all[i + 1]?.getBoundingClientRect().top ?? document.documentElement.scrollHeight - scrollY)) > 1 ? [(e.ariaLabel ?? "the screen") + " does not end where the next bar or the page does"] : [])`;
      await at("export", "document", bars);
      await size(1440);
      await press("Design", "header");
      const preview = `(e => e.clientHeight < 120 ? ["the preview is " + e.clientHeight + "px high"] : [])(${q("main [data-bui-mode]:has([data-variant-name], section)")}.parentElement)`;
      await click("#t-height");
      await evaluate(`${q("#t-height")}.select()`);
      for (const key of "999") await tap(key);
      await tap("Tab");
      await wait(q("#t-height + [role=alert]"));
      await at("design", "document", `[...${preview}, ...${bars}, ...(innerWidth <= 380 && ${trigger}.offsetWidth < 200 ? ["the header has no room for the name"] : [])]`);
      await byTab("design", "document");
      await size(1440);
      await press("Color", "nav");
      await at("color", "document", `[...${preview}, ...${bars}, ...[...document.querySelectorAll("main [title*=': #']")].filter(e => { const r = e.getBoundingClientRect(); return r.width < 24 || r.height < 24; }).slice(0, 1).map(e => { const r = e.getBoundingClientRect(); return "a palette step is " + r.width + " x " + r.height; })]`);
      await press("Connect agent", "header");
      await at("guide", q("#agent-help"));
      await evaluate(`${q("#agent-help")}.hidePopover()`);
      await at("menu", menu, `(e => e.contains(document.elementFromPoint(e.getBoundingClientRect().x + 20, e.getBoundingClientRect().y + 18)) ? [] : ["the open system is out of view"])(${q("header li [aria-current]")}).concat(${menu}.getBoundingClientRect().bottom <= innerHeight && ${trigger}.getBoundingClientRect().top >= 0 ? [] : ["the menu or its button is not on the screen"])`, `scrollTo(0, 0), ${trigger}.ariaExpanded === "true" && ${trigger}.click()`, `${trigger}.click()`);
      await byTab("menu", menu);
      await evaluate(`Object.keys(localStorage).filter(key => key.includes(".small-")).forEach(key => localStorage.removeItem(key))`);
      await size(1440);
      await open("/studio", q("nav"));
      assert.deepEqual(found, []);
    });
  };

  const whole = async session => {
    const { send, evaluate } = session, { frame, size, open, show, press } = tools(session);
    await check("text: token names, chosen references and commands are not cut or broken inside a word", async () => {
      const found = [], split = `(node, words) => [...node.data.matchAll(words)].filter(({ 0: word, index }) => { const range = document.createRange(); range.setStart(node, index); range.setEnd(node, index + word.length); return new Set([...range.getClientRects()].map(r => Math.round(r.top))).size > 1; }).map(([word]) => word)`;
      const text = (selector, words) => evaluate(`[...document.querySelectorAll(${JSON.stringify(selector)})].flatMap(e => { const walk = document.createTreeWalker(e, NodeFilter.SHOW_TEXT), out = []; while (walk.nextNode()) out.push(...(${split})(walk.currentNode, ${words})); return out; })`);
      for (const width of [1440, 900, 320]) {
        await size(width);
        for (const name of ["Button", "Navigation menu"]) {
          await show(name);
          found.push(...await text("[data-panel] label", "/[A-Z]?[^A-Z]+/g"));
          // Its arrow and padding take about 34px.
          found.push(...await evaluate(`(() => { const pen = document.createElement("canvas").getContext("2d"); return [...document.querySelectorAll("[data-panel] select")].filter(e => { pen.font = getComputedStyle(e).font; return e.clientWidth - pen.measureText(e.value).width < 28; }).map(e => e.value); })()`));
        }
      }
      // A place to break in the label may not end up in the name of its field, as Chromium tells it to screen readers.
      for (const name of ["Button", "Navigation menu", "Color"]) {
        await evaluate(`[...document.querySelectorAll("nav button")].find(e => e.textContent === "${name}").click()`);
        await frame();
        const fields = (await send("Accessibility.getFullAXTree")).nodes.filter(({ role }) => /^(combobox|spinbutton|textbox)$/i.test(role?.value)).map(({ name }) => name?.value);
        const labels = await evaluate(`[...document.querySelectorAll("[data-panel] label")].filter(e => e.checkVisibility()).map(e => e.textContent)`);
        assert.ok(labels.length > 5, `${name} has fields`);
        found.push(...labels.filter(label => label !== "source" && !fields.includes(label)).map(label => `${name}: no field is named ${label}`));
      }
      await size(390);
      await press("Connect agent", "header");
      found.push(...await text("#agent-help pre", "/\\S*-\\S*/g"));
      await open("/docs", q("h1"));
      const light = where => evaluate(`[...document.querySelectorAll("pre")].filter(e => getComputedStyle(e).colorScheme !== "dark").map(() => "a light scrollbar on dark code, ${where}")`);
      found.push(...await light("docs"));
      await size(1440);
      await open("/studio", q("nav"));
      await press("Export", "header");
      assert.ok(await evaluate(`Boolean(${q("main pre")})`), "the export shows code");
      found.push(...await light("export"));
      assert.deepEqual([...new Set(found)], []);
    });
  };

  /** Requests that match wait until the returned function is called. */
  let held = null;
  const hold = matches => { let release; held = { matches, until: new Promise(done => { release = () => { held = null; done(); }; }) }; return release; };
  /** An invalid control that is held down, in forced colors. */
  const heldInvalid = async session => {
    const { send, evaluate, wait } = session, { open, press, tap, soon, media, show, system } = tools(session);
    await open("/studio", q("nav"));
    await system("Fawn");
    await press("Light");
    await check("states: an invalid control keeps its mark, its focus and a pressed look while held, in light and dark forced colors", async () => {
      const wrong = [], down = { button: "left", buttons: 1, clickCount: 1 }, space = { key: " ", code: "Space", windowsVirtualKeyCode: 32 };
      const box = () => evaluate(`(() => { const r = target.getBoundingClientRect(), x = Math.round(r.x), y = Math.round(r.y); return { x: x - 6, y: y - 6, width: Math.round(r.right) - x + 12, height: Math.round(r.bottom) - y + 12, scale: 1 }; })()`);
      const picture = async () => (await send("Page.captureScreenshot", { format: "png", optimizeForSpeed: true, clip: await box() })).data;
      /** Down from 5px above the middle of the control to 5px inside, then a point 6px inside: "#rrggbb" each. */
      await evaluate(`window.look = async data => {
        const image = Object.assign(new Image(), { src: "data:image/png;base64," + data });
        await image.decode();
        const context = Object.assign(document.createElement("canvas"), { width: image.width, height: image.height }).getContext("2d");
        context.drawImage(image, 0, 0);
        return Array.from({ length: 13 }, (_, y) => "#" + [...context.getImageData(image.width >> 1, y, 1, 1).data].slice(0, 3).map(c => c.toString(16).padStart(2, "0")).join(""));
      }, 0`);
      /** A line, then a gap of one pixel, then what is inside, each 3:1 to the one before. The gap to a focus ring further out is wider. */
      const marked = colors => { const edges = colors.slice(4).flatMap((color, i) => contrastRatio(colors[i + 3], color) >= 3 ? [i + 4] : []); return edges.some((at, i) => i > 1 && at === edges[i - 1] + 1); };
      // A popup that opens would end the press. Its trigger does not get to hear of the mouse, so the press lasts and can be seen.
      await evaluate(`for (const type of ["pointerdown", "mousedown"]) addEventListener(type, e => window.still && e.stopPropagation(), true)`);
      for (const [name, variant, selector, key] of [["Checkbox", "Invalid", ".bui-checkbox", " "], ["Radio group", "Invalid", ".bui-radio", " "], ["Switch", "Invalid", ".bui-switch", " "], ["Select", "Invalid", ".bui-select-trigger", " "], ["Combobox", "SearchInsidePopup", "button.bui-combobox-control", " "], ["Slider", "Invalid", ".bui-slider-thumb"]]) {
        await show(name);
        await evaluate(`window.target = ${q(`[data-variant-name="${variant}"] ${selector}`)}; target.scrollIntoView({ block: "center" }); window.still = ${/^(Select|Combobox)$/.test(name)}; ${name === "Combobox" ? `target.setAttribute("data-invalid", "")` : ""}; 0`);
        for (const scheme of ["light", "dark"]) {
          await media({ "forced-colors": "active", "prefers-color-scheme": scheme, "prefers-reduced-motion": "reduce" });
          // Any key makes the browser show the focus.
          await evaluate(`(target.querySelector("input") ?? target).focus({ preventScroll: true })`);
          await tap("Shift");
          const { x, y, width, height } = await box(), at = { x: x + width / 2, y: y + height / 2 }, rest = await evaluate(`look(${JSON.stringify(await picture())})`);
          const held = async how => {
            const label = `${scheme}: ${name} held with ${how}`, data = await picture(), colors = await evaluate(`look(${JSON.stringify(data)})`);
            // Enlarged, since the mark is three pixels wide.
            if (screenshots) await writeFile(join(shots, `forced-invalid-held-${name.toLowerCase().replace(" ", "-")}-${how.split(" ").at(-1).toLowerCase()}-${scheme}.png`), Buffer.from((await send("Page.captureScreenshot", { format: "png", clip: { ...await box(), scale: 6 } })).data, "base64"));
            if (!marked(colors)) wrong.push(`${label}: no mark, ${colors.slice(4).join(" ")}`);
            if (!await evaluate(`target.matches(":focus-visible, :has(:focus-visible)") && getComputedStyle(target).outlineStyle === "solid"`)) wrong.push(`${label}: no focus ring`);
            return colors;
          };
          if (!marked(rest)) wrong.push(`${scheme}: ${name} at rest: no mark, ${rest.slice(4).join(" ")}`);
          await send("Input.dispatchMouseEvent", { type: "mouseMoved", ...at });
          await send("Input.dispatchMouseEvent", { type: "mousePressed", ...at, ...down });
          await soon();
          assert.ok(await evaluate(`target.matches(":active")`), `${name}: the press reaches it`);
          const pressed = await held("the mouse");
          // As far from what is on as the starters' fills are from each other; a Switch is on after the first press of Space.
          if (contrastRatio(pressed[12], rest[12]) < 1.25) wrong.push(`${scheme}: ${name} does not look pressed, ${rest[12]} and ${pressed[12]}`);
          await send("Input.dispatchMouseEvent", { type: "mouseReleased", x: 1, y: 1, ...down, buttons: 0 });
          if (!key) continue;
          await send("Input.dispatchKeyEvent", { type: "keyDown", text: " ", ...space });
          await soon();
          await held("Space");
          await send("Input.dispatchKeyEvent", { type: "keyUp", ...space });
          await soon();
          if (!await evaluate("still")) continue;
          // Here it opens the popup.
          await wait(`target.ariaExpanded === "true"`);
          await tap("Escape");
          await wait(`target.ariaExpanded === "false"`);
        }
      }
      await media({});
      await show("Button"); // where the next check starts
      assert.deepEqual(wrong, []);
    });
  };

  /** The studio with its agent, focus, small screens and storage. */
  const studio = async session => {
    const { send, evaluate, open, wait, origin, click, press, tap, show, shot, frame } = { ...session, ...tools(session) }, agent = agentWith(session, join(downloads, "studio")), { read, set, systems, ask, connect, connected, stop } = agent;
    try {
      await heldInvalid(session);
      await forced(session);
      await check("agent: a link that arrives at any stage of loading asks, once, and leaves the address", async () => {
        const link = "#agent=5123.0123456789abcdefKEY", bar = q('[aria-label="AI agent"]');
        const arrive = `new Promise(done => { addEventListener("hashchange", () => done(true), { once: true }); window.kept = true; location.hash = "${link}"; })`;
        const asks = async stage => {
          await wait(`document.readyState === "complete" && ${bar}`);
          const [text, ...rest] = await evaluate(`[${bar}.textContent, location.hash, window.kept, performance.getEntriesByType("resource").filter(({ name }) => name.includes(":5123")).length]`);
          assert.match(text, /Connect only if you asked it to/);
          assert.deepEqual(rest, ["", true, 0], `${stage}: the key is gone from the address, the page was loaded once, and nothing was contacted`);
        };
        const chunks = join(root, "out/_next/static/chunks"), scripts = (await readdir(chunks)).filter(name => name.endsWith(".js"));
        const own = (await Promise.all(scripts.map(async name => (await readFile(join(chunks, name), "utf8")).includes("#agent=") && name))).filter(Boolean);
        assert.ok(own.length, "the scripts with the studio's side of the agent");
        // The router notes the address when it starts, and writes it back when the studio's own script is there too.
        for (const [stage, late, reached] of [["before any script", scripts, "document.body"], ["after the router started", own, "window.next?.router"]]) {
          const release = hold(path => late.some(name => path.endsWith(name)));
          try {
            await send("Page.navigate", { url: `${origin}/studio` });
            await wait(`location.pathname === "/studio" && ${reached}`);
            await evaluate(arrive);
          } finally { release(); }
          await asks(stage);
          await press("Not now");
          await evaluate(`new Promise(done => { addEventListener("hashchange", () => done(true), { once: true }); location.hash = "#other"; })`);
          await frame();
          assert.equal(await evaluate(`Boolean(${bar})`), false, `${stage}: an answered link does not come back`);
          await send("Page.navigate", { url: "about:blank" });
        }
        const { identifier } = await send("Page.addScriptToEvaluateOnNewDocument", { source: `{ const write = history.replaceState; history.replaceState = function (...args) { history.replaceState = write; window.kept = true; location.hash = "${link}"; return write.apply(this, args); }; }` });
        await send("Page.navigate", { url: `${origin}/studio` });
        await asks("just before the router writes the address");
        await send("Page.removeScriptToEvaluateOnNewDocument", { identifier });

        await send("Page.navigate", { url: `${origin}/${link}` });
        await wait(`location.pathname === "/" && document.readyState === "complete" && ${q("h1")}`);
        await evaluate("window.same = true");
        await press("Open the studio");
        await wait(`location.pathname === "/studio" && ${q("header [popovertarget]")}`);
        await frame();
        assert.deepEqual(await evaluate(`[window.same, Boolean(${bar})]`), [true, false], "a link on another page is not for the studio");
      });
      await open("/studio", q("nav"));
      // Where the keyboard is: the name or the text of the control.
      const at = "((e = document.activeElement) => e.labels?.[0]?.textContent ?? e.getAttribute('aria-label') ?? (e === document.body ? 'body' : e.textContent))()";
      const on = async (name, after) => assert.equal(await evaluate(at), name, after);
      const type = async text => { for (const letter of text) await tap(letter); };
      const enter = async (selector, text) => { await click(selector); await evaluate(`${q(selector)}.select()`); await type(text); };
      const title = "document.querySelector('nav [aria-current]').textContent", refused = "document.querySelector('[role=alert]')?.textContent";

      await check("focus: the properties are near, and what a button removes hands focus on", async () => {
        await tap("Tab");
        await on("Skip to properties");
        assert.ok(await evaluate("(({ x, y, width, height }) => width > 40 && height > 20 && document.activeElement.contains(document.elementFromPoint(x + width / 2, y + height / 2)))(document.activeElement.getBoundingClientRect())"), "the skip link shows");
        await shot("skip-link");
        await tap("Enter");
        assert.ok(await evaluate("document.activeElement.id.startsWith('t-')"), "a property control");
        await enter("#t-height", "50");
        await tap("Shift+Tab");
        await on("height: Back to default");
        await tap("Enter");
        await on("height", "after ×");
        await tap("ArrowUp");
        await evaluate(`[...document.querySelectorAll("button")].find(e => e.textContent === "Reset Button").focus()`);
        await tap("Enter");
        await on("Button properties", "after Reset");
      });

      await check("errors: a refused entry is marked, and a sentence names the limits", async () => {
        const border = `getComputedStyle(${q("#t-height")}).borderColor`, calm = await evaluate(border);
        await enter("#t-height", "999");
        assert.notEqual(await evaluate(border), calm);
        assert.equal(await evaluate(`${q("#t-height")}.getAttribute("aria-invalid")`), "true");
        await shot("invalid-typed");
        await tap("Tab");
        assert.match(await evaluate(refused) ?? "", /^height must be a number from \d+ to \d+\. It is still 40\.$/);
        assert.equal(await evaluate(`${q("#t-height")}.value`), "40");
        await shot("invalid-refused");
        // Leaving with the mouse: the sentence may not move the button away from under the pointer.
        await enter("#t-height", "999");
        const last = "[...document.querySelectorAll('summary')].at(-1)", open = `${last}.parentElement.open`, before = await evaluate(open);
        await evaluate(`${last}.id = "last"`);
        await click("#last");
        await wait(refused);
        assert.equal(await evaluate(open), !before, "the click counts");
      });

      await check("undo: in an email example it is for the text, not the design", async () => {
        await enter("#t-height", "50");
        await show("Input group");
        await click("input[type=email]");
        await type("ab");
        const mac = process.platform === "darwin";
        for (const type of ["keyDown", "keyUp"]) await send("Input.dispatchKeyEvent", { type, key: "z", code: "KeyZ", windowsVirtualKeyCode: 90, modifiers: mac ? 4 : 2, ...(mac && type === "keyDown" && { commands: ["undo"] }) });
        await wait(`${q("input[type=email]")}.value !== "ab"`);
        assert.equal((await systems())["Fawn copy"], 50);
      });

      await check("agent: its question, connection and edits leave the keyboard where it belongs", async () => {
        const choose = async text => { await evaluate(`[...document.querySelectorAll('[aria-label="AI agent"] button, #agent-help button')].find(e => e.textContent === ${JSON.stringify(text)}).focus()`); await tap("Enter"); };
        await ask();
        await choose("Not now");
        await on("Connect agent", "after Not now");
        await ask();
        await evaluate(`window.trail = []; document.addEventListener("focusin", e => trail.push(e.target.getAttribute("aria-label")))`);
        await choose("Connect");
        await wait(connected);
        await on("Agent connected", "once connected");
        assert.ok((await evaluate("trail")).includes("AI agent"), "the bar after Connect");
        await read();
        await press("Color", "nav");
        await enter("#brand-hex", "12");
        assert.ok(!(await set("badge", 30)).failed);
        await wait(`document.body.textContent.includes("Agent changed badge.height.")`);
        assert.deepEqual(await evaluate(`[${title}, document.activeElement.id, document.activeElement.value]`), ["Color", "brand-hex", "12"]);
        let height = 25;
        for (const [name, variant] of [["Combobox", "SearchInsidePopup"], ["Select", "Default"]]) {
          await show(name);
          await evaluate(`${q(`[data-variant-name="${variant}"] [role=combobox]`)}.focus()`);
          await tap("Enter");
          await wait("document.activeElement.closest('body > [data-base-ui-portal]')");
          await evaluate("window.held = document.activeElement, 0");
          assert.ok(!(await set("badge", ++height)).failed);
          await wait(`document.querySelector("#agent-help").textContent.includes("Last: changed badge.height")`);
          await frame();
          assert.deepEqual(await evaluate(`[${title}, held.isConnected, held === document.activeElement]`), [name, true, true], "an open popup is in use too");
          await tap("Escape");
          await wait("!document.activeElement.closest('body > [data-base-ui-portal]')");
        }
        await click("main h2:not(nav h2)");
        await set("badge", 31);
        await wait(`${title} === "Badge"`);
        await evaluate(`${q('header [aria-label="Agent connected"]')}.focus()`);
        await tap("Enter");
        await choose("Disconnect");
        await on("Connect agent", "after Disconnect");
      });

      await small(session, agent);
      await whole(session);
      await firstEdit(session);
      await connect();
      await read();
      await saving(session, agent);
    } finally { stop(); }
  };

  /** In a browser of its own: the server waits 15 s for the frozen tab, and a tab that was frozen stays hidden and draws no more frames. */
  const frozen = async session => {
    const { send, evaluate } = session, { open } = tools(session), { call, read, systems, connect, stop } = agentWith(session, join(downloads, "frozen"));
    try {
      await open("/studio", q("nav"));
      await connect();
      await read();
      await check("agent: a command that timed out while the tab was frozen changes nothing when it wakes", async () => {
        const before = await systems();
        await send("Page.setWebLifecycleState", { state: "frozen" });
        const { failed, text } = await call("create_design", { target: "studio", from: "defaults", name: "Late" });
        await send("Page.setWebLifecycleState", { state: "active" });
        assert.ok(failed && text.includes("did not answer"), text);
        // The server takes the tab for gone until its first request after the thaw.
        let answer;
        for (let i = 0; i < 40 && (answer = await read()).failed; i++) await evaluate("new Promise(done => setTimeout(done, 100))");
        assert.ok(!answer.failed, answer.text);
        assert.deepEqual(await systems(), before);
      });
    } finally { stop(); }
  };

  // Four browsers at the same time, each with its own profile, port and storage, and its own agent where it has one. One that fails does not stop the others.
  const sessions = { pages, components, studio, frozen }, wanted = process.argv.slice(2).filter(word => !word.startsWith("--")), failures = [];
  assert.ok(wanted.every(name => sessions[name]), `the parts are ${Object.keys(sessions).join(", ")}`);
  await Promise.all(Object.entries(sessions).filter(([name]) => !wanted.length || wanted.includes(name)).map(async ([name, task]) => {
    try { await withSourceBrowser({ outDir: join(root, "out"), downloads: join(downloads, name), beforeRequest: name === "studio" ? async path => { if (held?.matches(path)) await held.until; } : undefined }, task); }
    catch (error) { failures.push([name, error]); }
  }));
  for (const [name, error] of failures) console.error(`\nIn the browser of "${name}": ${error.stack}`);
  if (failures.length) process.exitCode = 1;
} finally { await rm(downloads, { recursive: true, force: true }); }
