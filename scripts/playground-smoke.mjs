import assert from "node:assert/strict";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { withSourceBrowser } from "./source-browser-session.mjs";
import { recoveryFixture } from "./studio-system-only-fixtures.mjs";
import { createWorkspace } from "../app/studio/workspace/document.ts";
import { workspaceStorageKey } from "../app/studio/workspace/session.ts";

const outDir = fileURLToPath(new URL("../out", import.meta.url));
const downloads = await mkdtemp(join(tmpdir(), "bambiui-playground-download-"));
const q = selector => `document.querySelector(${JSON.stringify(selector)})`;
const instance = q('[data-preview-instance]');
const switchRoot = q('[role="switch"][aria-label="Notifications"]');
const dialog = q('.bui-base-ui_dialog_popup');
const trigger = q('.bui-base-ui_dialog_trigger');
const legacy = recoveryFixture();
const initial = createWorkspace();
const authoredStyle = { target: { library: "base-ui", component: "switch", part: "root", state: "base", mode: "all", field: "width" }, value: { kind: "literal", value: 50, unit: "px" } };

try {
  await withSourceBrowser({ outDir, downloads }, async ({ send, evaluate, wait, origin, waitForDownload }) => {
    const finder = (selector, label) => `[...document.querySelectorAll(${JSON.stringify(selector)})].find(e=>(e.getAttribute('aria-label') ?? e.textContent.trim())===${JSON.stringify(label)})`;
    const button = label => finder("button", label);
    const field = (label, selector = "input") => `${finder('label', label)}?.querySelector(${JSON.stringify(selector)})`;
    const press = async (key, windowsVirtualKeyCode) => {
      const params = { key, windowsVirtualKeyCode, ...(key === "Enter" ? { text: "\r" } : {}) };
      await send("Input.dispatchKeyEvent", { type: "keyDown", ...params });
      await send("Input.dispatchKeyEvent", { type: "keyUp", ...params });
    };
    const activate = async (expression, key = "Enter", code = 13) => {
      await wait(`Boolean(${expression}) && !(${expression}).disabled`);
      await evaluate(`(${expression}).focus()`);
      await press(key, code);
    };
    const toggle = label => activate(field(label), " ", 32);
    const choose = async value => {
      const select = q('select:has(option[value="switch"])');
      await evaluate(`(()=>{const e=${select};e.value=${JSON.stringify(value)};e.dispatchEvent(new Event('change',{bubbles:true}));})()`);
      await wait(`${select}?.value===${JSON.stringify(value)}`);
    };
    const saved = `audit.get(${JSON.stringify(workspaceStorageKey)})`;
    const textInput = async (expression, value) => evaluate(`(()=>{const e=${expression};e.focus();Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(e,${JSON.stringify(value)});e.dispatchEvent(new Event('input',{bubbles:true}));})()`);
    const keyboardSelect = name => q(`[role="radio"][aria-label="${name}"]`);
    const outsideClick = async () => {
      await send("Input.dispatchMouseEvent", { type: "mousePressed", x: 10, y: 10, button: "left", buttons: 1, clickCount: 1 });
      await send("Input.dispatchMouseEvent", { type: "mouseReleased", x: 10, y: 10, button: "left", buttons: 0, clickCount: 1 });
    };
    await send("Page.addScriptToEvaluateOnNewDocument", { source: `(() => {
      if (location.pathname !== '/workspace') return;
      const {getItem,setItem} = Storage.prototype;
      for (const [name, raw] of Object.entries(${JSON.stringify(legacy)})) setItem.call(localStorage, name, raw);
      setItem.call(localStorage, ${JSON.stringify(workspaceStorageKey)}, ${JSON.stringify(JSON.stringify({ ...initial, styles: { ...initial.styles, overrides: [authoredStyle] } }))});
      window.audit = { calls: [], get: key => getItem.call(localStorage, key) };
      for (const name of ['getItem','setItem','removeItem','clear','key']) {
        const native = Storage.prototype[name];
        Storage.prototype[name] = function (...args) {
          if (this === localStorage) audit.calls.push([name, args[0]]);
          return native.apply(this, args);
        };
      }
    })()` });
    await send("Page.navigate", { url: origin + "/workspace" });
    await wait("location.pathname === '/workspace' && document.body?.innerText.includes('Design saved in this browser.')");

    // Establish both undo and redo entries before exercising any temporary controls.
    const palette = field("Palette source");
    await textInput(palette, "#115577");
    await press("Enter", 13);
    await wait(`JSON.parse(${saved})?.foundation.color.source === '#115577'`);
    await textInput(palette, "#116688");
    await press("Enter", 13);
    await wait(`JSON.parse(${saved})?.foundation.color.source === '#116688'`);
    await activate(button("Undo"));
    await wait(`JSON.parse(${saved})?.foundation.color.source === '#115577' && !${button('Redo')}.disabled`);
    const authored = await evaluate(saved);
    assert.deepEqual(JSON.parse(authored).styles.overrides, [authoredStyle]);
    const storageAudit = await evaluate("audit.calls");

    await choose("switch");
    await activate(switchRoot, " ", 32);
    await wait(`${switchRoot}?.getAttribute('aria-checked')==='true'`);
    const scope = await evaluate(`${instance}.dataset.previewInstance`);
    await toggle("Read-only notifications switch");
    await wait(`${switchRoot}?.hasAttribute('data-readonly')`);
    await activate(switchRoot, " ", 32);
    assert.equal(await evaluate(`${switchRoot}.getAttribute('aria-checked')`), "true");
    const name = field("Notifications form field name");
    await textInput(name, "alerts here");
    await activate(button("Apply value"));
    await wait(`${q('[role="alert"]')}?.textContent.includes('letters')`);
    assert.equal(await evaluate(`new FormData(${switchRoot}.closest('form')).get('notifications')`), "enabled");
    await textInput(name, "alerts_1");
    await activate(button("Apply value"));
    await wait(`new FormData(${switchRoot}.closest('form')).get('alerts_1')==='enabled'`);
    await toggle("Disable notifications switch");
    await wait(`${switchRoot}?.hasAttribute('data-disabled')`);
    await activate(button("Reset playground"));
    await wait(`${switchRoot}?.getAttribute('aria-checked')==='false' && ${name}?.value==='notifications' && !${switchRoot}.hasAttribute('data-disabled')`);
    assert.equal(await evaluate(`${instance}.dataset.previewInstance`), scope);
    assert.equal(await evaluate(`getComputedStyle(${switchRoot}).width`), "50px");
    assert.equal(await evaluate(`document.activeElement===${button('Reset playground')}`), true);

    await choose("accordion");
    await activate(button("Shipping"));
    await activate(button("Returns"));
    await wait(`${button('Shipping')}?.getAttribute('aria-expanded')==='false' && ${button('Returns')}?.getAttribute('aria-expanded')==='true'`);
    await toggle("Allow multiple panels");
    await activate(button("Shipping"));
    await wait(`${button('Shipping')}?.getAttribute('aria-expanded')==='true' && ${button('Returns')}?.getAttribute('aria-expanded')==='true'`);
    await toggle("Disable accordion");
    await wait(`${button('Shipping')}?.hasAttribute('data-disabled')`);
    await activate(button("Reset playground"));
    await wait(`${button('Shipping')}?.getAttribute('aria-expanded')==='false' && ${button('Returns')}?.getAttribute('aria-expanded')==='false'`);

    await choose("radio-group");
    const standard = keyboardSelect("Standard"), express = keyboardSelect("Express");
    await wait(`${standard}?.getAttribute('aria-checked')==='true'`);
    await evaluate(`${standard}.focus()`);
    await press("ArrowRight", 39);
    await wait(`${express}?.getAttribute('aria-checked')==='true'`);
    await toggle("Read-only radio group");
    await wait(`${express}?.hasAttribute('data-readonly')`);
    await activate(standard, " ", 32);
    assert.equal(await evaluate(`${express}.getAttribute('aria-checked')`), "true");
    await toggle("Disable radio group");
    await wait(`${standard}?.hasAttribute('data-disabled')`);
    await activate(button("Reset playground"));
    await wait(`${standard}?.getAttribute('aria-checked')==='true' && !${standard}.hasAttribute('data-disabled')`);
    console.log("PASS generated controls drive real Switch form data, Accordion panels and Radio Group keyboard state");

    await choose("dialog");
    await toggle("Prevent outside-click dismissal");
    await activate(trigger);
    await wait(`${dialog}?.closest('[data-preview-portal]')?.dataset.previewPortal===${instance}?.dataset.previewInstance && ${dialog}?.contains(document.activeElement)`);
    await outsideClick();
    assert.ok(await evaluate(`Boolean(${dialog}?.hasAttribute('data-open'))`));
    await evaluate(`${q('[aria-label="Dialog note"]')}.focus()`);
    await press("Escape", 27);
    await wait(`!${dialog} && document.activeElement===${trigger}`);
    await activate(button("Reset playground"));
    await activate(trigger);
    await wait(`${dialog}?.contains(document.activeElement)`);
    await outsideClick();
    await wait(`!${dialog}`);
    console.log("PASS native Dialog dismissal, scope and focus remain intact across temporary reset");

    await choose("switch");
    await wait(`!${field('Read-only notifications switch')}?.checked && ${name}?.value==='notifications'`);
    await evaluate(`${finder('summary', 'Design JSON')}.click()`);
    await activate(button("Download design JSON"));
    const file = await waitForDownload();
    assert.equal(await readFile(join(downloads, file.suggestedFilename), "utf8"), authored);
    assert.equal(await evaluate(saved), authored);
    assert.deepEqual(await evaluate("audit.calls"), storageAudit);
    assert.deepEqual(await evaluate(`Object.fromEntries(${JSON.stringify(Object.keys(legacy))}.map(key=>[key,audit.get(key)]))`), legacy);
    await toggle("Read-only notifications switch");
    await wait(`${switchRoot}?.hasAttribute('data-readonly')`);
    await activate(button("Redo"));
    await wait(`JSON.parse(${saved})?.foundation.color.source === '#116688'`);
    assert.equal(await evaluate(`${switchRoot}.hasAttribute('data-readonly')`), true);
    await activate(button("Undo"));
    await wait(`${saved}===${JSON.stringify(authored)}`);
    console.log("PASS playground leaves workspace history, export and all storage bytes untouched");
  });
} finally { await rm(downloads, { recursive: true, force: true }); }
