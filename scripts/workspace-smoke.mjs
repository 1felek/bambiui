import assert from "node:assert/strict";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { workspaceStorageKey as storageKey } from "../app/studio/workspace/session.ts";
import { recoveryFixture } from "./studio-system-only-fixtures.mjs";
import { withSourceBrowser } from "./source-browser-session.mjs";

const outDir = fileURLToPath(new URL("../out", import.meta.url));
const downloads = await mkdtemp(join(tmpdir(), "bambiui-workspace-download-"));
const key = JSON.stringify(storageKey);
const q = selector => `document.querySelector(${JSON.stringify(selector)})`;
const specimen = '[data-preview-instance]';
const control = '[role="switch"][aria-label="Notifications"]';
const trigger = '.bui-base-ui_dialog_trigger';
const popup = '.bui-base-ui_dialog_popup';
const select = 'select:has(option[value="switch"])';
const readinessPath = "/__workspace_readiness_fixture__";
const emptyStatus = "No saved workspace yet";
let readinessResponse;

try {
  await withSourceBrowser({ outDir, downloads, beforeRequest(path, response) {
    if (path !== readinessPath) return;
    readinessResponse = response;
    response.writeHead(200, { "Content-Type": "text/html" });
    response.write("<!doctype html><html><head><title>Workspace readiness fixture</title>");
    return false;
  } }, async ({ send, evaluate, wait, origin, waitForDownload }) => {
    const button = name => `[...document.querySelectorAll('button')].find(b=>b.textContent.trim()===${JSON.stringify(name)})`;
    const press = async (name, keyCode) => {
      await send("Input.dispatchKeyEvent", { type: "keyDown", key: name, windowsVirtualKeyCode: keyCode, ...(name === "Enter" ? { text: "\r" } : {}) });
      await send("Input.dispatchKeyEvent", { type: "keyUp", key: name, windowsVirtualKeyCode: keyCode });
    };
    const activate = async name => {
      await wait(`${button(name)} && !${button(name)}.disabled`);
      await evaluate(`${button(name)}.focus()`);
      await press("Enter", 13);
    };
    const input = label => `document.getElementById([...document.querySelectorAll('label[for]')].find(e=>e.textContent===${JSON.stringify(label)})?.htmlFor) ?? [...document.querySelectorAll('label')].find(e=>e.firstChild?.textContent.trim()===${JSON.stringify(label)})?.querySelector('input,textarea')`;
    const changeText = async (label, text, element = "HTMLInputElement") => {
      await evaluate(`(${input(label)}).focus()`);
      await evaluate(`(()=>{const e=${input(label)};Object.getOwnPropertyDescriptor(${element}.prototype,'value').set.call(e,${JSON.stringify(text)});e.dispatchEvent(new Event('input',{bubbles:true}));})()`);
    };
    const choose = async value => {
      await evaluate(`(()=>{const s=${q(select)};s.value=${JSON.stringify(value)};s.dispatchEvent(new Event('change',{bubbles:true}));})()`);
      await wait(`${q(select)}.value===${JSON.stringify(value)}`);
    };
    const css = (selector, property) => `getComputedStyle(${q(selector)}).getPropertyValue(${JSON.stringify(property)})`;
    const status = message => `document.body?.innerText.includes(${JSON.stringify(message)})`;
    const reload = async predicate => {
      const previousDocument = await evaluate("performance.timeOrigin");
      await send("Page.reload");
      await wait(`performance.timeOrigin !== ${previousDocument} && (${predicate})`);
    };
    const saved = `audit.get(${key})`;
    const onlyWorkspaceStorage = "audit.calls.every(([op, name])=>['getItem','setItem'].includes(op) && name===" + key + ")";
    // Hold the body until after the first check so this cannot pass by parsing faster.
    await send("Page.navigate", { url: origin + readinessPath });
    await wait(`location.pathname === ${JSON.stringify(readinessPath)} && document.title === 'Workspace readiness fixture' && document.body === null`);
    assert.equal(await evaluate(`Boolean(${status(emptyStatus)})`), false, "Missing body is not ready and must not throw");
    readinessResponse.end(`</head><body>${emptyStatus}</body></html>`);
    await wait(status(emptyStatus));
    console.log("PASS status polling before and after the document body arrives");

    const legacy = recoveryFixture();
    await send("Page.addScriptToEvaluateOnNewDocument", { source: `(() => {
      if (location.pathname !== '/workspace') return;
      const { getItem, setItem } = Storage.prototype;
      const entries = ${JSON.stringify(legacy)};
      if (!sessionStorage.seeded) {
        for (const [key, raw] of Object.entries(entries)) setItem.call(localStorage, key, raw);
        sessionStorage.seeded = 'yes';
      }
      window.audit = { calls: [], get: key => getItem.call(localStorage, key), seed: (key, value) => setItem.call(localStorage, key, value) };
      for (const op of ['getItem','setItem','removeItem','clear','key']) {
        const native = Storage.prototype[op];
        Storage.prototype[op] = function (...args) {
          if (this === localStorage) audit.calls.push([op, args[0]]);
          return native.apply(this,args);
        };
      }
      const length = Object.getOwnPropertyDescriptor(Storage.prototype, 'length');
      Object.defineProperty(Storage.prototype,'length',{...length,get(){if(this===localStorage)audit.calls.push(['length']);return length.get.call(this);}});
    })()` });
    const html = await (await fetch(origin + "/workspace", { signal: AbortSignal.timeout(5000) })).text();
    const ssrScope = html.match(/ data-preview-instance="([^"]+)"/)?.[1];
    assert.ok(ssrScope);
    await send("Page.navigate", { url: origin + "/workspace" });
    await wait(`location.pathname === '/workspace' && ${status(emptyStatus)}`);
    assert.equal(await evaluate(`${q(specimen)}.dataset.previewInstance`), ssrScope);
    assert.deepEqual(await evaluate("audit.calls"), [["getItem", storageKey]]);
    assert.deepEqual(await evaluate(`[...${q(select)}.options].map(e=>e.value)`), ["accordion", "dialog", "radio-group", "switch"]);
    assert.match(await evaluate("document.body.innerText"), /37 eligible families · 4 available previews · 33 unavailable/);
    assert.doesNotMatch(await evaluate("document.body.innerText"), /radix/i);

    await choose("switch");
    await evaluate(`${q(control)}.focus()`);
    await press(" ", 32);
    await wait(`${q(control)}.getAttribute('aria-checked')==='true'`);
    await changeText("Palette source", "#336699");
    await changeText("Palette source", "#224466");
    assert.equal(await evaluate(saved), null, "staged picker/hex changes do not write or create history");
    await press("Enter", 13);
    await wait(`JSON.parse(${saved})?.foundation.color.source==='#224466'`);
    await activate("Undo");
    await wait(`JSON.parse(${saved}).foundation.color.source==='#e8673c' && ${q(control)}.getAttribute('aria-checked')==='true'`);
    assert.equal(await evaluate(`${button('Undo')}.disabled`), true, "one transaction for a staged color edit");
    await activate("Redo");
    await activate("Dark");
    await changeText("Semantic color value", "#146c43");
    await press("Enter", 13);
    await wait(`${css(control, 'background-color')}==='rgb(20, 108, 67)' && ${q(control)}.dataset.buiMode==='dark'`);
    await activate("Light");
    assert.notEqual(await evaluate(css(control, "background-color")), "rgb(20, 108, 67)");
    await activate("Dark");
    await choose("dialog");
    await activate("Spacing");
    await changeText("Large spacing", "23");
    await press("Enter", 13);
    await activate("Shape");
    await changeText("Medium radius", "17");
    await press("Enter", 13);
    await activate("Typography");
    await changeText("Base font size", "21");
    await press("Enter", 13);
    await wait(`${css(trigger, 'font-size')}==='21px'`);
    await activate("Open settings");
    await wait(`${q(popup)}?.closest('[data-preview-portal]')?.dataset.previewPortal===${q(specimen)}.dataset.previewInstance`);
    await wait(`${q(popup)}.dataset.buiMode==='dark' && ${css(popup, 'padding-inline-start')}==='23px' && ${css(popup, 'border-radius')}==='17px'`);
    await wait(`${q(popup)}.contains(document.activeElement)`);
    await press("Escape", 27);
    await wait(`!${q(popup)} && ${q(trigger)}===document.activeElement`);
    console.log("PASS shared foundation domains, staged history and dark native portal/keyboard styling");

    await evaluate("[...document.querySelectorAll('summary')].find(x=>x.textContent==='Design JSON').click()");
    const before = JSON.parse(await evaluate(saved));
    const override = { target: { library: 'base-ui', component: 'switch', part: 'root', state: 'checked', mode: 'dark', field: 'background-color' }, value: { kind: 'literal', value: '#742460' } };
    const importJson = async design => {
      await changeText("Workspace JSON", JSON.stringify(design), "HTMLTextAreaElement");
      await activate("Import design");
    };
    await importJson({ ...before, styles: { ...before.styles, overrides: [{ ...override, target: { ...override.target, library: 'radix-primitives' } }] } });
    await wait(`!!${q('[role="alert"]')}`);
    assert.deepEqual(JSON.parse(await evaluate(saved)), before);
    await importJson({ ...before, styles: { ...before.styles, overrides: [override] } });
    await wait(status("Design imported."));
    await choose("switch");
    await activate("Dark");
    await evaluate(`${q(control)}.focus()`);
    await press(" ", 32);
    await wait(`${css(control, 'background-color')}==='rgb(116, 36, 96)'`);
    await activate("Undo");
    await wait(`${css(control, 'background-color')}==='rgb(20, 108, 67)'`);
    await activate("Redo");
    await wait(`${css(control, 'background-color')}==='rgb(116, 36, 96)'`);
    await activate("Download design JSON");
    const exported = await waitForDownload();
    assert.equal(exported.suggestedFilename, "bambiui-workspace.json");
    const authored = await readFile(join(downloads, exported.suggestedFilename), 'utf8');
    assert.equal(authored, await evaluate(saved));
    assert.ok(await evaluate(onlyWorkspaceStorage));
    await reload(`${status('Design saved in this browser.')} && ${saved}===${JSON.stringify(authored)}`);
    assert.equal(await evaluate(`${q(select)}.value`), "accordion");
    assert.equal(await evaluate(`${q(specimen)}.dataset.previewMode`), "light");
    assert.equal(await evaluate(`${button('Undo')}.disabled`), true);
    await activate("Typography");
    await wait(`(${input('Base font size')}).value==='21'`);
    await activate("Reset foundation");
    await wait(`(${input('Base font size')}).value==='16'`);
    assert.deepEqual(JSON.parse(await evaluate(saved)).styles.overrides, [override]);
    await activate("Undo");
    await wait(`(${input('Base font size')}).value==='21'`);
    await activate("Reset Typography domain");
    await wait(`(${input('Base font size')}).value==='16'`);
    await activate("Undo");
    await wait(`(${input('Base font size')}).value==='21'`);
    console.log("PASS atomic JSON import, native override, exact export, reload, history and reset");

    await send("Emulation.setDeviceMetricsOverride", { width: 360, height: 800, deviceScaleFactor: 1, mobile: false });
    assert.ok(await evaluate("document.documentElement.scrollWidth <= innerWidth"), "responsive layout does not overflow horizontally");
    await activate("Shape");
    await changeText("Medium radius", "99");
    await press("Enter", 13);
    await wait(`(${input('Medium radius')}).getAttribute('aria-invalid')==='true'`);
    await press("Escape", 27);
    assert.equal(await evaluate(`(${input('Medium radius')}).value`), "17");
    await changeText("Medium radius", "99");
    await activate("Reset medium radius");
    await wait(`(${input('Medium radius')}).value==='12' && !(${input('Medium radius')}).hasAttribute('aria-invalid')`);
    assert.ok(await evaluate(onlyWorkspaceStorage));
    const raw = ' {broken\n';
    await evaluate(`audit.seed(${key}, ${JSON.stringify(raw)})`);
    await reload(status("The saved workspace is incompatible or damaged"));
    await changeText("Palette source", "#224466");
    await press("Enter", 13);
    assert.equal(await evaluate(saved), raw);
    await activate("Download stored record");
    const recovery = await waitForDownload();
    assert.equal(recovery.suggestedFilename, "bambiui-workspace-recovery.txt");
    assert.equal(await readFile(join(downloads, recovery.suggestedFilename), 'utf8'), raw);
    assert.deepEqual(await evaluate("audit.calls"), [["getItem", storageKey]]);
    assert.deepEqual(await evaluate(`Object.fromEntries(${JSON.stringify(Object.keys(legacy))}.map(key=>[key,audit.get(key)]))`), legacy);
    console.log("PASS responsive keyboard workflows, damaged-record recovery and zero legacy writes");
  });
} finally {
  await rm(downloads, { recursive: true, force: true });
}
