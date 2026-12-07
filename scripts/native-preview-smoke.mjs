import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { editFoundation } from "../app/studio/foundation/operations.ts";
import { resolveFoundation } from "../app/studio/foundation/resolve.ts";
import { createFoundation } from "../app/studio/foundation/schema.ts";
import { emitScopedCss } from "../app/studio/style/css.ts";
import { validateNativeMetadata } from "../app/studio/style/metadata.ts";
import { createStyleOverrides, setStyleOverride } from "../app/studio/style/overrides.ts";
import { createStyleEngine } from "../app/studio/style/resolve.ts";
import { withSourceBrowser } from "./source-browser-session.mjs";

const outDir = fileURLToPath(new URL("../out", import.meta.url));
const route = "/architecture-preview";
const base = "base-ui";
const radix = "radix-primitives";
const probe = (library, component) => `[data-probe="${library}/${component}"]`;
const metadata = validateNativeMetadata(JSON.parse(readFileSync(new URL("../app/studio/catalog/generated/metadata.json", import.meta.url), "utf8")));
const foundation = createFoundation();
const noOverrides = createStyleOverrides();
const styleEngine = createStyleEngine(metadata, noOverrides, resolveFoundation(foundation));

const keyCodes = { Tab: 9, Enter: 13, Escape: 27, ArrowDown: 40, ArrowRight: 39, " ": 32 };
const colors = { light: "rgb(232, 103, 60)", dark: "rgb(244, 114, 71)", changed: "rgb(20, 108, 67)", nested: "rgb(68, 85, 102)", override: "rgb(116, 36, 96)" };
let checks = 0;
const pass = name => { checks++; console.log(`PASS ${name}`); };

await withSourceBrowser({ outDir }, async ({ send, evaluate, wait, click, origin }) => {
  const q = selector => `document.querySelector(${JSON.stringify(selector)})`;
  const attr = (selector, name) => `${q(selector)}?.getAttribute(${JSON.stringify(name)})`;
  const has = (selector, name) => `${q(selector)}?.hasAttribute(${JSON.stringify(name)})`;
  const computed = (selector, property) => `getComputedStyle(${q(selector)}).getPropertyValue(${JSON.stringify(property)})`;
  const value = (form, name) => `new FormData(${q(form)}).get(${JSON.stringify(name)})`;
  const focus = selector => `${q(selector)} === document.activeElement`;
  const expect = async (expression, expected) => {
    try { await wait(`(${expression}) === ${JSON.stringify(expected)}`); }
    catch (error) { assert.equal(await evaluate(expression), expected, error.message); throw error; }
  };
  const key = async (name, modifiers = 0) => {
    const code = name === " " ? "Space" : name;
    const common = { key: name, code, windowsVirtualKeyCode: keyCodes[name], modifiers };
    await send("Input.dispatchKeyEvent", { type: "keyDown", ...common, ...(name === "Enter" ? { text: "\r" } : {}) });
    await send("Input.dispatchKeyEvent", { type: "keyUp", ...common });
  };
  const tabInto = async (card, target) => {
    await evaluate(`${q(`${card} [data-toggle-probe]`)}.focus()`);
    await key("Tab");
    await wait(focus(target));
  };

  const response = await fetch(origin + route, { signal: AbortSignal.timeout(5000) });
  assert.equal(response.status, 200);
  const html = await response.text();
  const rendered = [...html.matchAll(/ data-preview-instance="([a-z0-9-]+)"/g)].map(result => result[1]);
  assert.equal(rendered.length, 11, "static HTML includes every available probe and three isolation specimens");
  assert.equal(new Set(rendered).size, rendered.length);
  assert.match(html, /<meta name="robots" content="noindex, nofollow"/);
  await send("Page.addScriptToEvaluateOnNewDocument", { source: `
    window.previewStorageWrites = 0;
    for (const name of ['setItem', 'removeItem', 'clear']) {
      const original = Storage.prototype[name];
      Storage.prototype[name] = function (...args) {
        window.previewStorageWrites++;
        return original.apply(this, args);
      };
    }
  ` });
  await send("Page.navigate", { url: origin + route });
  await wait(`document.querySelectorAll('[data-probe]').length === 8 && document.readyState === 'complete'`);
  assert.deepEqual(await evaluate("[...document.querySelectorAll('[data-preview-instance]')].map(e => e.dataset.previewInstance)"), rendered);
  assert.equal(await evaluate("document.querySelectorAll('[role=dialog]').length"), 0);
  await click(`${probe(radix, "switch")} [data-change-mode]`);
  await expect(attr(`${probe(radix, "switch")} [role=switch]`, "data-bui-mode"), "dark");
  pass(`${route}: static markup, hydration, eight discovered bindings and stable scope IDs`);

  const renderedSheets = await evaluate(`[...document.querySelectorAll('[data-probe]')].map(card => {
    const instance = card.querySelector('[data-preview-instance]');
    const [library, component] = card.dataset.probe.split('/');
    return { library, component, scope: instance.dataset.previewInstance, css: instance.querySelector('style').textContent };
  })`);
  assert.deepEqual(renderedSheets.map(({ library, component }) => `${library}/${component}`).sort(), [
    "base-ui/accordion", "base-ui/dialog", "base-ui/radio-group", "base-ui/switch", "base-ui/tabs",
    "radix-primitives/accordion", "radix-primitives/dialog", "radix-primitives/switch",
  ]);
  for (const { css, ...selection } of renderedSheets) {
    assert.equal(css, emitScopedCss(styleEngine, selection), `Standalone CSS parity: ${selection.library}/${selection.component}`);
  }
  pass("All eight live stylesheets match the standalone shared emitter byte for byte");

  for (const library of [base, radix]) {
    const card = probe(library, "switch");
    const control = `${card} [role="switch"][aria-label="Notifications"]`;
    const disabled = `${card} [role="switch"][aria-label="Unavailable notifications"]`;
    const thumb = `${control} .bui-${library}_switch_thumb`;
    const form = `${card} form`;
    const expected = library === base ? colors.light : colors.dark;
    await expect(attr(control, "aria-checked"), "false");
    if (library === base) await wait(has(control, "data-unchecked"));
    else await expect(attr(control, "data-state"), "unchecked");
    await expect(computed(control, "width"), "44px");
    await expect(computed(thumb, "width"), "18px");
    await expect(value(form, "notifications"), null);
    const originalThumb = await evaluate(`${q(thumb)}.getBoundingClientRect().left`);
    await tabInto(card, control);
    await expect(computed(control, "outline-style"), "solid");
    await expect(computed(control, "outline-width"), "2px");
    await expect(computed(control, "outline-color"), expected);
    await key(" ");
    await expect(attr(control, "aria-checked"), "true");
    if (library === base) await wait(`${has(control, "data-checked")} && ${has(thumb, "data-checked")}`);
    else { await expect(attr(control, "data-state"), "checked"); await expect(attr(thumb, "data-state"), "checked"); }
    await expect(computed(control, "background-color"), expected);
    await expect(computed(thumb, "background-color"), library === base ? "rgb(41, 27, 21)" : "rgb(0, 0, 0)");
    assert.ok(await evaluate(`${q(thumb)}.getBoundingClientRect().left > ${originalThumb}`));
    await expect(value(form, "notifications"), "enabled");
    await click(disabled);
    await wait(has(disabled, "data-disabled"));
    await expect(computed(disabled, "opacity"), "0.55");
    await expect(attr(disabled, "aria-checked"), "false");
    await click(control);
    await expect(attr(control, "aria-checked"), "false");
    await expect(value(form, "notifications"), null);
    pass(`${library} Switch: accessible native state, focus, keyboard, track/thumb, disabled and form data`);
  }

  for (const library of [base, radix]) {
    const card = probe(library, "accordion");
    const first = `${card} .bui-${library}_accordion_item:nth-child(1) button`;
    const second = `${card} .bui-${library}_accordion_item:nth-child(2) button`;
    const disabled = `${card} .bui-${library}_accordion_item:nth-child(3) button`;
    const content = `${card} .bui-${library}_accordion_item:nth-child(1) .bui-${library}_accordion_${library === base ? "panel" : "content"}`;
    await expect(attr(first, "aria-expanded"), "false");
    await tabInto(card, first);
    await expect(computed(first, "outline-width"), "2px");
    await expect(computed(first, "outline-style"), "solid");
    await key("Enter");
    await expect(attr(first, "aria-expanded"), "true");
    await wait(`${q(content)}?.textContent.includes('two business days')`);
    if (library === base) await wait(`${has(first, "data-panel-open")} && ${has(content, "data-open")}`);
    else await expect(attr(content, "data-state"), "open");
    await expect(computed(content, "padding-top"), "4px");
    await expect(computed(content, "background-color"), "rgb(255, 248, 246)");
    await key(library === base ? "Tab" : "ArrowDown");
    await wait(focus(second));
    await key(" ");
    await expect(attr(second, "aria-expanded"), "true");
    await expect(attr(first, "aria-expanded"), "false");
    if (library === base) await wait(`!${has(first, "data-panel-open")} && !${has(content, "data-open")} && ${q(content)}.hidden`);
    else await expect(attr(first, "data-state"), "closed");
    await click(disabled);
    await expect(attr(disabled, "aria-expanded"), "false");
    await wait(has(disabled, "data-disabled"));
    pass(`${library} Accordion: native keyboard navigation, focus, disabled item, panel transitions and computed styles`);
  }

  for (const library of [base, radix]) {
    const card = probe(library, "dialog");
    const trigger = `${card} .bui-${library}_dialog_trigger`;
    const dialog = `${card} [data-preview-portal] [role="dialog"]`;
    const backdrop = `${card} [data-preview-portal] .bui-${library}_dialog_${library === base ? "backdrop" : "overlay"}`;
    const viewport = `${card} [data-preview-instance]`;
    await tabInto(card, trigger);
    await expect(computed(trigger, "outline-width"), "2px");
    await key("Enter");
    await wait(`${q(dialog)}?.contains(document.activeElement)`);
    assert.equal(await evaluate("document.querySelectorAll('[role=dialog]').length"), 1);
    assert.equal(await evaluate(attr(dialog, "data-bui-scope")), await evaluate(attr(viewport, "data-preview-instance")));
    if (library === base) await wait(`${has(trigger, "data-popup-open")} && ${has(dialog, "data-open")}`);
    else await expect(attr(dialog, "data-state"), "open");
    await expect(computed(dialog, "background-color"), "rgb(255, 248, 246)");
    await expect(computed(dialog, "border-radius"), "12px");
    await expect(computed(backdrop, "position"), "fixed");
    await expect(computed(backdrop, "opacity"), "0.45");
    await wait(`${q(dialog)}.getBoundingClientRect().width > 0 && Math.abs(${q(dialog)}.getBoundingClientRect().x + ${q(dialog)}.getBoundingClientRect().width / 2 - innerWidth / 2) < 12`);
    const { nodes } = await send("Accessibility.getFullAXTree");
    const accessible = nodes.find(node => !node.ignored && node.role?.value === "dialog" && node.name?.value === "Notification settings");
    assert.equal(accessible?.description?.value, "Edit the note for this specimen.");
    for (const modifiers of [0, 0, 0, 0, 8, 8, 8, 8]) {
      await key("Tab", modifiers);
      await wait(`${q(dialog)}.contains(document.activeElement)`);
    }
    // Programmatic authored mode change while the native modal prevents user interaction outside it.
    await evaluate(`${q(`${card} [data-change-mode]`)}.click()`);
    await expect(attr(dialog, "data-bui-mode"), "dark");
    await expect(attr(backdrop, "data-bui-mode"), "dark");
    for (const part of [backdrop, ...["title", "description", "close"].map(name => `${dialog} .bui-${library}_dialog_${name}`)]) {
      await expect(attr(part, "data-bui-scope"), await evaluate(attr(viewport, "data-preview-instance")));
      await expect(attr(part, "data-bui-mode"), "dark");
    }
    await expect(computed(dialog, "background-color"), "rgb(14, 7, 6)");
    await key("Escape");
    await wait(`!${q(dialog)} && (${focus(trigger)})`);
    await click(trigger);
    await wait(`${q(dialog)}?.contains(document.activeElement)`);
    await click(`${dialog} .bui-${library}_dialog_close`);
    await wait(`!${q(dialog)} && (${focus(trigger)})`);
    await click(trigger);
    await wait(`${q(dialog)}?.contains(document.activeElement)`);
    await evaluate(`${q(`${card} [data-toggle-probe]`)}.click()`);
    await wait(`!${q(`${card} [data-preview-portal]`)} && !document.querySelector('[role=dialog]')`);
    await click(`${card} [data-toggle-probe]`);
    await wait(`${q(`${card} [data-preview-portal]`)} && !${q(dialog)}`);
    pass(`${library} Dialog: accessible modal, focus containment/restoration, dismissal, portal lifecycle and portaled dark styles`);
  }

  {
    const card = probe(base, "radio-group");
    const option = label => `${card} [role="radio"][aria-label="${label}"]`;
    const first = option("Standard"), second = option("Express"), disabled = option("Unavailable delivery");
    const group = `${card} [role=radiogroup]`, form = `${card} form`;
    await expect(attr(group, "aria-label"), "Delivery speed");
    await expect(attr(first, "aria-checked"), "true");
    await expect(value(form, "speed"), "standard");
    await expect(computed(group, "gap"), "8px");
    await tabInto(card, first);
    await expect(computed(first, "outline-style"), "solid");
    await key("ArrowRight");
    await wait(focus(second));
    await expect(attr(second, "aria-checked"), "true");
    await wait(`${has(second, "data-checked")} && ${has(first, "data-unchecked")}`);
    await expect(computed(second, "background-color"), colors.light);
    await expect(computed(`${second} .bui-base-ui_radio-group_indicator`, "background-color"), "rgb(41, 27, 21)");
    await expect(value(form, "speed"), "express");
    await click(disabled);
    await expect(attr(disabled, "aria-checked"), "false");
    await expect(value(form, "speed"), "express");
    pass("Base UI Radio Group: multi-import native anatomy, keyboard, focus, selection, indicator styles and form data");
  }

  {
    const card = probe(base, "tabs");
    const first = `${card} [role=tab]:nth-of-type(1)`, second = `${card} [role=tab]:nth-of-type(2)`;
    const disabled = `${card} [role=tab]:nth-of-type(3)`;
    await expect(attr(disabled, "aria-disabled"), "true");
    await expect(computed(disabled, "opacity"), "0.55");
    await expect(attr(first, "aria-selected"), "true");
    await tabInto(card, first);
    await expect(computed(first, "outline-style"), "solid");
    await key("ArrowRight");
    await wait(focus(second));
    await expect(attr(second, "aria-selected"), "false");
    await key("Enter");
    await expect(attr(second, "aria-selected"), "true");
    await expect(computed(second, "background-color"), colors.light);
    await expect(`${q(`${card} [role=tabpanel]`)}?.textContent`, "See recent project changes.");
    pass("Base UI Tabs: manual activation, native keyboard focus, active/disabled appearance and associated panel");
  }

  {
    const bound = name => `[data-fixture="${name}"] > [data-preview-instance] > form [aria-label="Notifications"]`;
    const outer = bound("outer"), inner = bound("inner"), neighbor = bound("other-library");
    for (const item of [outer, inner, neighbor]) await click(item);
    assert.equal(new Set(await Promise.all([outer, inner, neighbor].map(item => evaluate(attr(item, "data-bui-scope"))))).size, 3);
    await expect(attr(inner, "data-bui-mode"), "dark");
    const looks = async (outerColor, otherColor) => {
      await expect(computed(outer, "background-color"), outerColor);
      await expect(computed(inner, "background-color"), colors.nested);
      await expect(computed(neighbor, "background-color"), otherColor);
      for (const item of [outer, inner, neighbor]) await expect(attr(item, "aria-checked"), "true");
    };
    await looks(colors.light, colors.light);
    await click("[data-fixture-foundation]");
    await looks(colors.changed, colors.changed);
    await click("[data-fixture-override]");
    await looks(colors.override, colors.changed);
    const outerHost = '[data-fixture="outer"] > [data-preview-instance]';
    const selection = { library: base, component: "switch", scope: await evaluate(attr(outerHost, "data-preview-instance")) };
    const updated = resolveFoundation(editFoundation(foundation, { kind: "set-color-override", mode: "light", token: "primary", value: "#146c43" }));
    const overrides = setStyleOverride(metadata, noOverrides, {
      target: { library: base, component: "switch", part: "root", state: "checked", field: "background-color", mode: "all" },
      value: { kind: "literal", value: "#742460" },
    });
    const css = () => evaluate(`${q(`${outerHost} > style`)}.textContent`);
    assert.equal(await css(), emitScopedCss(createStyleEngine(metadata, overrides, updated), selection));
    await click("[data-fixture-reset]");
    await looks(colors.changed, colors.changed);
    assert.equal(await css(), emitScopedCss(createStyleEngine(metadata, noOverrides, updated), selection));
    assert.equal(await evaluate("window.previewStorageWrites"), 0, "native preview does not persist local or session state");
    pass("Coexisting libraries, duplicate and nested scopes, independent foundations, explicit overrides/reset and preserved native state");
  }
});
console.log(`Native preview smoke: ${checks} checks passed.`);
