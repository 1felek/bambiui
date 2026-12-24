import assert from "node:assert/strict";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { workspaceStorageKey } from "../app/studio/workspace/session.ts";
import { recoveryFixture } from "./studio-system-only-fixtures.mjs";
import { withSourceBrowser } from "./source-browser-session.mjs";

const outDir = fileURLToPath(new URL("../out", import.meta.url));
const downloads = await mkdtemp(join(tmpdir(), "bambiui-inspector-download-"));
const q = selector => `document.querySelector(${JSON.stringify(selector)})`;
const control = '[role="switch"][aria-label="Notifications"]';
const popup = '.bui-base-ui_dialog_popup';
const accordionTrigger = '.bui-base-ui_accordion_trigger';
const dialogTrigger = '.bui-base-ui_dialog_trigger';
const inspector = '[aria-label="Component style inspector"]';
const key = JSON.stringify(workspaceStorageKey);
const legacy = recoveryFixture();

try {
  await withSourceBrowser({ outDir, downloads }, async ({ send, evaluate, wait, origin, waitForDownload }) => {
    const press = async (key, windowsVirtualKeyCode) => {
      await send("Input.dispatchKeyEvent", { type: "keyDown", key, windowsVirtualKeyCode, ...(key === "Enter" ? { text: "\r" } : {}) });
      await send("Input.dispatchKeyEvent", { type: "keyUp", key, windowsVirtualKeyCode });
    };
    const button = name => `[...document.querySelectorAll('button')].find(b=>(b.getAttribute('aria-label') ?? b.textContent.trim())===${JSON.stringify(name)})`;
    const activate = async expression => {
      await wait(`${expression} && !${expression}.disabled`);
      await evaluate(`${expression}.focus()`);
      await press("Enter", 13);
    };
    const click = name => activate(button(name));
    const field = (name, type) => `[...document.querySelectorAll('label')].find(e=>e.firstChild?.textContent.trim()===${JSON.stringify(name)})?.querySelector(${JSON.stringify(type)})`;
    const change = async (name, value, type = "select") => {
      const constructor = { select: "HTMLSelectElement", input: "HTMLInputElement", textarea: "HTMLTextAreaElement" }[type];
      const control = field(name, type);
      await wait(`Boolean(${control})`);
      await evaluate(`(()=>{const e=${control}; e.focus(); Object.getOwnPropertyDescriptor(${constructor}.prototype,'value').set.call(e,${JSON.stringify(value)}); e.dispatchEvent(new Event(${JSON.stringify(type === "select" ? "change" : "input")},{bubbles:true}));})()`);
      await wait(`${control}?.value===${JSON.stringify(value)}`);
    };
    const css = (selector, property) => `(${q(selector)} && getComputedStyle(${q(selector)}).getPropertyValue(${JSON.stringify(property)}))`;
    const text = (selector, value) => `${q(selector)}?.textContent.includes(${JSON.stringify(value)})`;
    const saved = `audit.get(${key})`;
    const appearance = (mode, value) => text(`[data-effective="${mode}"]`, value);
    const options = name => `[...(${field(name, "select")}).options].map(x=>x.value)`;
    const setLiteral = async value => { await change("Literal value", value, "input"); await click("Apply override"); };
    await send("Page.addScriptToEvaluateOnNewDocument", { source: `(() => {
      if (location.pathname !== '/workspace') return;
      const {getItem, setItem} = Storage.prototype;
      const legacy = ${JSON.stringify(legacy)};
      if (!sessionStorage.seeded) {
        for (const [name, raw] of Object.entries(legacy)) setItem.call(localStorage, name, raw);
        sessionStorage.seeded = 'yes';
      }
      window.audit = { calls: [], get: name => getItem.call(localStorage, name) };
      for (const name of ['getItem','setItem','removeItem','clear','key']) {
        const original = Storage.prototype[name];
        Storage.prototype[name] = function (...args) {
          if (this === localStorage) audit.calls.push([name, args[0]]);
          return original.apply(this,args);
        };
      }
    })()` });
    await send("Page.navigate", { url: origin + "/workspace" });
    await wait("location.pathname==='/workspace' && document.body?.innerText.includes('No saved workspace yet')");
    assert.deepEqual(await evaluate(options("Native specimen")), ["accordion", "dialog", "radio-group", "switch"]);
    assert.equal(await evaluate(`${q(inspector)}.querySelectorAll('tbody tr').length`), 5);
    await click("Accordion.Panel: open");
    assert.deepEqual(await evaluate(options("Style property")), ["padding-block"]);
    await setLiteral("13");
    await activate(q(accordionTrigger));
    await wait(`${css('.bui-base-ui_accordion_panel[data-open]', 'padding-block-start')}==='13px'`);

    await change("Native specimen", "switch");
    await click("Switch.Root: checked");
    assert.deepEqual(await evaluate(options("Style property")), ["background-color"]);
    await wait(appearance("light", "Metadata default"));
    const beforeInvalid = await evaluate(saved);
    await setLiteral("url(thing)");
    await wait(text(`${inspector} [role="alert"]`, "hex color"));
    assert.equal(await evaluate(saved), beforeInvalid);
    await change("Value type", "token");
    const refs = await evaluate(options("Foundation token"));
    assert.ok(refs.includes("color.success") && refs.includes("colorScale.primary.500") && !refs.includes("shape.sm"));
    await change("Foundation token", "color.success");
    await click("Apply override");
    await wait(appearance("light", "All-mode override"));
    const lightCss = await evaluate(`${q('[data-effective="light"] code')}.textContent`);
    await evaluate(`${q(control)}.focus()`);
    await press(" ", 32);
    await wait(`${q(control)}?.getAttribute('aria-checked')==='true'`);
    const toRgb = color => `rgb(${color.slice(1).match(/../g).map(hex => parseInt(hex, 16)).join(", ")})`;
    await wait(`${css(control, 'background-color')}===${JSON.stringify(toRgb(lightCss))}`);
    await change("Override scope", "dark");
    await setLiteral("#123456");
    await wait(appearance("dark", "Mode-specific override"));
    assert.equal(await evaluate(css(control, "background-color")), toRgb(lightCss));
    await click("Dark");
    await wait(`${css(control, 'background-color')}==='rgb(18, 52, 86)'`);
    await click("Reset exact override");
    await wait(appearance("dark", "All-mode override"));
    await click("Undo");
    await wait(`${css(control, 'background-color')}==='rgb(18, 52, 86)'`);
    await click("Redo");
    await wait(appearance("dark", "All-mode override"));
    assert.equal(await evaluate(`${q(control)}.getAttribute('aria-checked')`), "true");
    const darkCss = await evaluate(`${q('[data-effective="dark"] code')}.textContent`);
    await change("Override scope", "light");
    await setLiteral("#654321");
    await wait(appearance("light", "Mode-specific override"));
    await wait(`${css(control, 'background-color')}===${JSON.stringify(toRgb(darkCss))}`);
    await click("Light");
    await wait(`${css(control, 'background-color')}==='rgb(101, 67, 33)'`);
    await click("Reset exact override");
    await wait(`${css(control, 'background-color')}===${JSON.stringify(toRgb(lightCss))}`);
    await click("Switch.Root: focus-visible");
    assert.deepEqual(await evaluate(options("Style property")), ["outline-color", "outline-offset", "outline-width"]);
    await click("Switch.Root: unchecked");
    await wait(text(inspector, "No appearance controls"));
    console.log("PASS native accordion and switch styles, capability filtering, invalid drafts, precedence and exact reset");

    await change("Native specimen", "radio-group");
    await click("Radio.Root: Base");
    await change("Style property", "border-style");
    assert.deepEqual(await evaluate(options("Literal value")), ["", "none", "solid", "dashed", "dotted", "double"]);
    await change("Literal value", "dashed");
    await click("Apply override");
    await wait(`${css('.bui-base-ui_radio-group_item', 'border-top-style')}==='dashed'`);
    await change("Native specimen", "dialog");
    await wait(text('[data-part="root"]', "Context"));
    await wait(text('[data-part="portal"]', "Portal"));
    await click("Dialog.Portal: Base");
    await wait(text(inspector, "No appearance controls"));
    await click("Dialog.Popup: Base");
    await change("Style property", "border-radius");
    await setLiteral("31");
    await activate(q(dialogTrigger));
    await wait(`${q(popup)}?.closest('[data-preview-portal]')?.dataset.previewPortal===${q('[data-preview-instance]')}?.dataset.previewInstance && ${css(popup, 'border-radius')}==='31px'`);
    await wait(`${q(popup)}?.contains(document.activeElement)`);
    await press("Escape", 27);
    await wait(`!${q(popup)} && document.activeElement===${q(dialogTrigger)}`);
    console.log("PASS Radio Group enum controls and Dialog anatomy, scoped portal styles and focus restoration");

    await send("Emulation.setDeviceMetricsOverride", { width: 360, height: 800, deviceScaleFactor: 1, mobile: false });
    assert.ok(await evaluate("document.documentElement.scrollWidth <= innerWidth"));
    await evaluate("[...document.querySelectorAll('summary')].find(x=>x.textContent==='Design JSON').click()");
    await click("Download design JSON");
    const download = await waitForDownload();
    const exported = await readFile(join(downloads, download.suggestedFilename), "utf8");
    assert.equal(exported, await evaluate(saved));
    assert.equal(JSON.parse(exported).styles.overrides.length, 4);
    await click("Clear style overrides");
    await change("Workspace JSON", exported, "textarea");
    await click("Import design");
    await wait(`${saved}===${JSON.stringify(exported)}`);
    assert.ok(await evaluate(`audit.calls.every(([op,name])=>['getItem','setItem'].includes(op) && name===${key})`));
    const beforeReload = await evaluate("performance.timeOrigin");
    await send("Page.reload");
    await wait(`performance.timeOrigin!==${beforeReload} && document.body?.innerText.includes('Design saved in this browser.') && ${saved}===${JSON.stringify(exported)}`);
    assert.equal(await evaluate(`${field('Native specimen', 'select')}.value`), "accordion");
    await activate(q(accordionTrigger));
    await wait(`${css('.bui-base-ui_accordion_panel[data-open]', 'padding-block-start')}==='13px'`);
    assert.deepEqual(await evaluate(`Object.fromEntries(${JSON.stringify(Object.keys(legacy))}.map(name=>[name,audit.get(name)]))`), legacy);
    console.log("PASS responsive keyboard editing, JSON round-trip, reload and isolated storage");
  });
} finally { await rm(downloads, { recursive: true, force: true }); }
