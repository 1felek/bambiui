#!/usr/bin/env node
// Run after the production build. Uses a disposable Chromium profile and never builds/publishes.
import assert from "node:assert/strict";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { withSourceBrowser } from "./source-browser-session.mjs";
import { SUBMISSIONS_KEY } from "../app/(landing)/_landing/roadmap-data.ts";

assert.ok(process.argv.slice(2).every(arg => arg === "--screenshots"), "Use --screenshots for visual review captures");
const root = fileURLToPath(new URL("../", import.meta.url));
const captures = join(root, ".next/landing-review");
const outDir = join(root, "out");
if (process.argv.includes("--screenshots")) await mkdir(captures, { recursive: true });
const q = selector => `document.querySelector(${JSON.stringify(selector)})`;
const palette = '[aria-label="Generated palette"]';
const dialog = "[data-roadmap-dialog]";
const typeSelector = `${dialog} [role="group"][aria-label="Type"]`;
const legacyKey = "bambiui.design-system.v1";
const legacyRaw = "untouched legacy bytes";
let passes = 0;

try {
  await withSourceBrowser({ outDir }, async ({ send, evaluate, wait, click, origin }) => {
    const frame = () => evaluate("new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))");
    async function check(name, task) { await task(); console.log(`PASS: ${name}`); passes++; }
    async function key(key, modifiers = 0) {
      const windowsVirtualKeyCode = { Tab: 9, Escape: 27, ArrowRight: 39, Enter: 13 }[key];
      await send("Input.dispatchKeyEvent", { type: "keyDown", key, code: key, windowsVirtualKeyCode, modifiers, ...(key === "Enter" ? { text: "\r" } : {}) });
      await send("Input.dispatchKeyEvent", { type: "keyUp", key, code: key, windowsVirtualKeyCode, modifiers });
    }
    async function setValue(selector, value) {
      await evaluate(`(()=>{const e=${q(selector)},prototype=e instanceof HTMLTextAreaElement?HTMLTextAreaElement.prototype:HTMLInputElement.prototype;Object.getOwnPropertyDescriptor(prototype,'value').set.call(e,${JSON.stringify(String(value))});e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}));})()`);
      await frame();
    }
    async function clickText(selector, text) {
      const target = await evaluate(`(()=>{const e=[...document.querySelectorAll(${JSON.stringify(selector)})].find(e=>e.textContent.trim()===${JSON.stringify(text)});if(!e)throw Error('Missing control');e.dataset.landingSmokeTarget='';return '[data-landing-smoke-target]'})()`);
      try { await click(target); } finally { await evaluate(`${q(target)}?.removeAttribute('data-landing-smoke-target')`); }
    }
    async function viewport(width, mobile = width < 500, height = 900) {
      await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile });
      await frame();
    }
    async function ready() {
      await wait(`${q('#roadmap')} && document.readyState==='complete'`);
      await evaluate("document.fonts.ready");
      await frame();
    }
    async function reload() {
      const time = await evaluate("performance.timeOrigin");
      await send("Page.reload");
      await wait(`performance.timeOrigin!==${time}`);
      await ready();
    }
    async function assertWidth(label) {
      // Mobile innerWidth can inflate to the overflowing content width. It is NOT the viewport oracle.
      const dimensions = await evaluate(`(()=>{const d=document.documentElement,b=document.body,p=${q('main')}.parentElement;return {client:d.clientWidth,scroll:d.scrollWidth,body:b.scrollWidth,inner:innerWidth,visual:visualViewport.width,masked:[d,b,${q('.root')},p].some(e=>['hidden','clip'].includes(getComputedStyle(e).overflowX))}})()`);
      assert.ok(dimensions.scroll <= dimensions.client && dimensions.body <= dimensions.client, `${label}: ${JSON.stringify(dimensions)}`);
      assert.equal(dimensions.masked, false, `${label}: document overflow must not be hidden`);
      assert.ok(Math.abs(dimensions.visual - dimensions.client) <= 1, `${label}: visual viewport must match layout width at 1×`);
    }
    async function capture(name, selector) {
      if (!process.argv.includes("--screenshots")) return;
      if (selector) await evaluate(`${q(selector)}.scrollIntoView({block:'start',behavior:'instant'})`);
      else await evaluate("window.scrollTo(0,0)");
      await frame();
      const { data } = await send("Page.captureScreenshot", { format: "png" });
      await writeFile(join(captures, `${name}.png`), Buffer.from(data, "base64"));
    }
    async function openDialog(label = "Suggest a feature", keyboard = false) {
      if (keyboard) {
        await evaluate(`${q('[data-roadmap-suggest]')}.focus()`);
        await key("Enter");
      } else await clickText("#roadmap button", label);
      await wait(`${q(dialog)}?.hasAttribute('data-open') && document.activeElement===${q(dialog+' input')}`);
      await wait(`getComputedStyle(${q(dialog)}).opacity==='1'`);
    }
    async function closeDialog(method, label) {
      if (method === "Escape") await key("Escape");
      else await clickText(`${dialog} button`, method);
      await wait(`!${q(dialog)}`);
      await wait(`document.activeElement?.textContent===${JSON.stringify(label)}`);
    }

    await send("Page.navigate", { url: `${origin}/roadmap` });
    await ready();
    await evaluate(`localStorage.setItem(${JSON.stringify(legacyKey)},${JSON.stringify(legacyRaw)})`);
    const storageBefore = await evaluate("JSON.stringify({...localStorage})");
    await check("landing routes, local fonts, palette semantics and no hidden Studio", async () => {
      assert.equal(await evaluate(`${q('h1')}.textContent`), "Design foundations for headless UI.");
      assert.equal(await evaluate("document.querySelectorAll('.studio-shell').length"), 0);
      const status = await evaluate(`${q('main p')}.textContent`);
      assert.match(status, /local Base UI-only workspace/);
      assert.match(status, /Four native previews are available; full catalog support is planned/);
      assert.doesNotMatch(await evaluate("document.body.innerText"), /Radix Primitives/i);
      assert.ok(await evaluate(`!${q('a[href="/architecture-preview"]')}`), "internal specimens do not appear in public navigation");
      assert.ok(await evaluate(`!${q('[data-ds-component], [data-ds-theme], #tokens, #export')}`));
      assert.equal(await evaluate(`${q('main a[href="/pages"]')}?.textContent`), "Recover saved browser data");
      for (const id of ["color", "roadmap"]) assert.ok(await evaluate(`!!${q('#'+id+' h2')}`));
      assert.equal(await evaluate(`${q('header a[href="/workspace"]')}.textContent`), "Open Studio");
      assert.ok(await evaluate(`!${q('#cli, a[href="#cli"]')}`), "retired install section is not rendered or linked");
      assert.ok(await evaluate("!document.body.textContent.includes('npx bambiui')"), "no CLI install command remains");
      assert.equal(await evaluate("document.querySelectorAll('#color tbody tr').length"), 7);
      assert.equal(await evaluate("document.querySelectorAll('#color tbody td').length"), 77);
      assert.ok(await evaluate(`[...document.querySelectorAll('#color tbody td')].every(e=>/^#[a-f0-9]{6}$/i.test(e.textContent))`));
      assert.deepEqual(await evaluate("performance.getEntriesByType('resource').filter(e=>new URL(e.name).origin!==location.origin).map(e=>e.name)"), []);
    });

    await check("static metadata, branding assets and root 404 are present in the export", async () => {
      const meta = (selector) => evaluate(`${q(selector)}?.content`);
      for (const selector of ['meta[name="description"]', 'meta[property="og:description"]', 'meta[name="twitter:description"]']) {
        const description = await meta(selector);
        assert.match(description, /local Base UI-only workspace/);
        assert.match(description, /Four native previews are available; full catalog support is planned/);
        assert.doesNotMatch(description, /Radix/i);
      }
      const pngSize = async (url, width, height) => {
        const image = await readFile(join(outDir, new URL(url, origin).pathname));
        assert.equal(image.subarray(0, 8).toString("hex"), "89504e470d0a1a0a");
        assert.deepEqual([image.readUInt32BE(16), image.readUInt32BE(20)], [width, height]);
      };
      for (const [attribute, name] of [["property", "og"], ["name", "twitter"]]) {
        const url = await meta(`meta[${attribute}="${name}:image"]`);
        assert.match(url, /^https?:/);
        assert.match(await meta(`meta[${attribute}="${name}:image:alt"]`), /Base UI foundation workspace with four native previews/);
        await pngSize(url, 1200, 630);
      }
      const manifestPath = await evaluate(`${q('link[rel="manifest"]')}.href`);
      const manifest = JSON.parse(await readFile(join(outDir, new URL(manifestPath).pathname), "utf8"));
      assert.match(manifest.description, /local Base UI-only workspace/);
      assert.doesNotMatch(manifest.description, /Radix/i);
      assert.equal(manifest.name, "bambiui");
      assert.equal(manifest.icons.find(icon => icon.purpose === "maskable")?.src, "/icon-maskable-512.png");
      for (const icon of manifest.icons) {
        if (icon.type === "image/png") await pngSize(icon.src, ...icon.sizes.split("x").map(Number));
        else assert.match(await readFile(join(outDir, icon.src), "utf8"), /<svg\b/);
      }
      assert.ok(await evaluate(`!!${q('link[rel="icon"][href^="/favicon.ico"]')} && !!${q('link[rel="apple-touch-icon"]')}`));
      assert.ok((await readFile(join(outDir, "favicon.ico"))).length > 0);
      const apple = await evaluate(`${q('link[rel="apple-touch-icon"]')}.href`);
      await pngSize(apple, 180, 180);
      assert.match(await readFile(join(outDir, "404.html"), "utf8"), /This page could not be found/);
      assert.equal((await fetch(`${origin}/__landing-smoke-missing__`, { redirect: "manual" })).status, 404);
    });

    await check("keyboard skip link moves focus to main content", async () => {
      await key("Tab");
      await wait(`document.activeElement===${q('a[href="#main"]')}`);
      await key("Enter");
      await wait(`document.activeElement===${q('main')}`);
    });

    await check("selected brand preset has a distinct keyboard focus outline", async () => {
      const preset = q('#color [aria-label="Use #e8673c"]');
      const outline = () => evaluate(`(()=>{const {outlineStyle,outlineWidth,outlineOffset}=getComputedStyle(${preset});return [outlineStyle,outlineWidth,outlineOffset]})()`);
      assert.equal(await evaluate(`${preset}.getAttribute('aria-pressed')`), "true");
      assert.deepEqual(await outline(), ["solid", "1px", "3px"], "unfocused selection outline");

      await evaluate(`${q('[aria-label="Brand color hex"]')}.focus()`);
      await key("Tab");
      await wait(`document.activeElement===${preset} && ${preset}.matches(':focus-visible')`);
      assert.deepEqual(await outline(), ["solid", "2px", "3px"], "keyboard focus outline");

      await key("Tab");
      await wait(`document.activeElement!==${preset}`);
      assert.equal(await evaluate(`${preset}.getAttribute('aria-pressed')`), "true");
      assert.deepEqual(await outline(), ["solid", "1px", "3px"], "selection outline returns when focus moves on");
    });

    for (const width of [320, 360, 375, 390, 430, 640, 641, 700, 768, 800, 900, 1040, 1041, 1280, 1440, 1920]) {
      await check(`${width}px: no document overflow`, async () => {
        await viewport(width);
        await assertWidth(`${width}px`);
        if (width > 1040) assert.ok(await evaluate(`Math.abs(${q('#color tbody td')}.getBoundingClientRect().left-${q('#color h2')}.getBoundingClientRect().left)<2`), "palette starts on the section heading column");
        if ([390, 900, 1440].includes(width)) {
          await capture(`landing-${width}-hero`);
          for (const section of ["color", "roadmap"]) await capture(`landing-${width}-${section}`, `#${section}`);
        }
      });
    }
    await check("390px palette scroll stays local, keeps row labels visible and reaches the last stop", async () => {
      await viewport(390);
      await evaluate(`${q(palette)}.scrollIntoView({block:'center'});${q(palette)}.focus()`);
      const left = await evaluate(`${q('#color tbody th')}.getBoundingClientRect().left`);
      await key("ArrowRight");
      await wait(`${q(palette)}.scrollLeft>0`);
      await evaluate(`${q(palette)}.scrollLeft=${q(palette)}.scrollWidth`);
      await frame();
      assert.ok(await evaluate(`Math.abs(${q('#color tbody th')}.getBoundingClientRect().left-${left})<1`));
      assert.ok(await evaluate(`${q('#color tbody tr td:last-child')}.getBoundingClientRect().right<=${q(palette)}.getBoundingClientRect().right+1`));
      await assertWidth("scrolled palette");
      await evaluate(`${q(palette)}.scrollLeft=0`);
    });
    await check("brand controls update both role previews; invalid hex keeps the last valid palette", async () => {
      const roleValues = () => evaluate("[...document.querySelectorAll('#color li code:first-of-type')].map(e=>e.textContent)");
      const before = await roleValues();
      await click('[aria-label="Use #2563eb"]');
      await wait(`${q('[aria-label="Use #2563eb"]')}.getAttribute('aria-pressed')==='true'`);
      const blue = await roleValues();
      assert.notEqual(blue[0], before[0], "Light primary updates");
      assert.notEqual(blue[6], before[6], "Dark primary updates");
      await setValue('[aria-label="Brand color hex"]', "#bad");
      assert.equal(await evaluate(`${q('[aria-label="Brand color hex"]')}.getAttribute('aria-invalid')`), "true");
      assert.deepEqual(await roleValues(), blue);
      assert.equal(await evaluate("JSON.stringify({...localStorage})"), storageBefore, "demo interactions must not persist anything");
    });
    await check("roadmap type selector separates choices and shows selection independently of keyboard focus", async () => {
      await openDialog("Suggest a feature", true);
      const feature = q(`${typeSelector} button:first-child`);
      const gap = q(`${typeSelector} button:last-child`);
      const choices = () => evaluate(`[${feature}, ${gap}].map(button => {
        const { color, borderBottomColor, borderBottomStyle, borderBottomWidth } = getComputedStyle(button);
        return { label: button.textContent, pressed: button.getAttribute('aria-pressed'), color, borderBottomColor, borderBottomStyle, borderBottomWidth };
      })`);
      const spacing = await evaluate(`(() => {
        const first = ${feature}.getBoundingClientRect(), second = ${gap}.getBoundingClientRect();
        return { distance: second.left - first.right, aligned: Math.abs(first.top - second.top) < 1 };
      })()`);
      assert.ok(spacing.aligned && spacing.distance >= 16, `Type choices need a visible horizontal gap: ${JSON.stringify(spacing)}`);
      const [selected, unselected] = await choices();
      assert.deepEqual([selected.label, unselected.label], ["Feature", "Gap or bug"]);
      assert.deepEqual([selected.pressed, unselected.pressed], ["true", "false"]);
      assert.notEqual(selected.color, unselected.color, "Selection changes the visible text color");
      assert.equal(selected.borderBottomColor, selected.color, "Selection has a visible underline");
      assert.equal(selected.borderBottomStyle, "solid");
      assert.ok(parseFloat(selected.borderBottomWidth) >= 1);
      assert.equal(unselected.borderBottomColor, "rgba(0, 0, 0, 0)", "Unselected option is not underlined");

      await key("Tab", 8); // Shift+Tab from the title input to the second option.
      await wait(`document.activeElement===${gap} && ${gap}.matches(':focus-visible')`);
      const focusOutline = () => evaluate(`(() => {
        const { outlineStyle, outlineWidth, outlineOffset } = getComputedStyle(${gap});
        return [outlineStyle, outlineWidth, outlineOffset];
      })()`);
      assert.deepEqual(await focusOutline(), ["solid", "2px", "3px"], "Unselected option has a visible focus outline");
      await key("Enter");
      await wait(`${gap}.getAttribute('aria-pressed')==='true' && getComputedStyle(${gap}).color===${JSON.stringify(selected.color)} && getComputedStyle(${feature}).color===${JSON.stringify(unselected.color)}`);
      const [afterFeature, afterGap] = await choices();
      assert.deepEqual(afterFeature, { ...unselected, label: "Feature" });
      assert.deepEqual(afterGap, { ...selected, label: "Gap or bug" });
      assert.deepEqual(await focusOutline(), ["solid", "2px", "3px"], "Selection leaves a distinct keyboard focus outline");
      await key("Tab");
      await wait(`document.activeElement===${q(dialog+' input')}`);
      assert.notDeepEqual(await focusOutline(), ["solid", "2px", "3px"], "Focus outline moves off, while selection stays");
      assert.deepEqual(await choices(), [afterFeature, afterGap]);
      await closeDialog("Escape", "Suggest a feature");
    });
    await check("mobile dialog: focus trap, Escape/Cancel return focus, validation and local-only save", async () => {
      await openDialog("Suggest a feature", true);
      await capture("landing-390-dialog", dialog);
      assert.match(await evaluate(`${q(dialog)}.textContent`), /saved in this browser only\. Nothing is sent to the team/);
      const bounds = await evaluate(`(()=>{const e=${q(dialog)},r=e.getBoundingClientRect();return {left:r.left,right:r.right,top:r.top,bottom:r.bottom,client:e.clientWidth,scroll:e.scrollWidth}})()`);
      assert.ok(bounds.left >= 0 && bounds.right <= 390 && bounds.top >= 0 && bounds.bottom <= 900);
      assert.ok(bounds.scroll <= bounds.client, "dialog itself must not overflow horizontally");
      // Base UI's focus guard briefly receives focus before redirecting on the next frame.
      for (let i = 0; i < 12; i++) {
        await key("Tab");
        assert.ok(await evaluate(`${q(dialog)}.contains(document.activeElement) || document.activeElement.hasAttribute('data-base-ui-focus-guard')`));
        await wait(`${q(dialog)}.contains(document.activeElement)`);
      }
      await key("Tab", 8);
      await wait(`${q(dialog)}.contains(document.activeElement)`);
      await closeDialog("Escape", "Suggest a feature");
      await openDialog("Report a gap");
      assert.equal(await evaluate(`${q(dialog+' h2')}.textContent`), "Report a gap");
      await closeDialog("Cancel", "Report a gap");
      await openDialog();
      await click(`${dialog} button[type="submit"]`);
      await wait(`${q(dialog+' [role="alert"]')}.textContent==='Add a short title.'`);
      assert.equal(await evaluate(`${q(dialog+' input')}.getAttribute('aria-invalid')`), "true");
      await clickText(`${typeSelector} button`, "Gap or bug");
      await setValue(`${dialog} input`, "x".repeat(120));
      await setValue(`${dialog} textarea`, "https://example.test/" + "long-path".repeat(90));
      await click(`${dialog} button[type="submit"]`);
      await wait(`!${q(dialog)} && !!${q('[data-roadmap-item][data-local]')}`);
      await assertWidth("long local suggestion");
      const saved = await evaluate(`JSON.parse(localStorage.getItem(${JSON.stringify(SUBMISSIONS_KEY)}))`);
      assert.equal(saved[0].title, "x".repeat(120));
      assert.equal(saved[0].column, "new");
      assert.equal(saved[0].kind, "bug");
      assert.equal(saved[0].local, true);
      assert.deepEqual(await evaluate(`Object.keys(localStorage).sort()`), [SUBMISSIONS_KEY, legacyKey].sort());
      await reload();
      await wait(`!!${q('[data-roadmap-item][data-local]')}`);
      await assertWidth("reloaded long suggestion");
    });
    await check("storage failure keeps the local item and reports failure, never a false removal", async () => {
      const raw = await evaluate(`localStorage.getItem(${JSON.stringify(SUBMISSIONS_KEY)})`);
      await evaluate(`window.landingOriginalSet=Storage.prototype.setItem;Storage.prototype.setItem=function(key,value){if(key===${JSON.stringify(SUBMISSIONS_KEY)})throw new DOMException('Quota exceeded','QuotaExceededError');return window.landingOriginalSet.call(this,key,value)}`);
      await click("[data-roadmap-item][data-local] button");
      await wait(`${q('#roadmap [role="alert"]')}.textContent.includes('Nothing was added or removed')`);
      assert.ok(await evaluate(`!!${q('[data-roadmap-item][data-local]')}`));
      assert.equal(await evaluate(`${q('#roadmap [role="status"]')}.textContent`), "");
      assert.equal(await evaluate(`localStorage.getItem(${JSON.stringify(SUBMISSIONS_KEY)})`), raw);
      await evaluate("Storage.prototype.setItem=window.landingOriginalSet;delete window.landingOriginalSet");
      await click("[data-roadmap-item][data-local] button");
      await wait(`!${q('[data-roadmap-item][data-local]')}`);
    });
    await check("denied storage reads and malformed saved bytes do not crash or overwrite data", async () => {
      const { identifier } = await send("Page.addScriptToEvaluateOnNewDocument", { source: `const read=Storage.prototype.getItem;Storage.prototype.getItem=function(key){if(key===${JSON.stringify(SUBMISSIONS_KEY)})throw new DOMException('Denied','SecurityError');return read.call(this,key)}` });
      await reload();
      await wait(`${q('#roadmap [role="alert"]')}.textContent.includes('could not be read')`);
      await openDialog();
      await setValue(`${dialog} input`, "Must not replace data");
      await click(`${dialog} button[type="submit"]`);
      await wait(`${q(dialog+' [role="alert"]')}.textContent.includes('Reload before making changes')`);
      await closeDialog("Cancel", "Suggest a feature");
      await send("Page.removeScriptToEvaluateOnNewDocument", { identifier });
      await evaluate(`localStorage.setItem(${JSON.stringify(SUBMISSIONS_KEY)},'{broken')`);
      await reload();
      await wait(`${q('#roadmap [role="alert"]')}.textContent.includes('could not be read')`);
      await openDialog();
      await setValue(`${dialog} input`, "Must not replace malformed bytes");
      await click(`${dialog} button[type="submit"]`);
      await wait(`${q(dialog+' [role="alert"]')}.textContent.includes('Reload before making changes')`);
      assert.equal(await evaluate(`localStorage.getItem(${JSON.stringify(SUBMISSIONS_KEY)})`), "{broken");
      await closeDialog("Escape", "Suggest a feature");
      await evaluate(`localStorage.removeItem(${JSON.stringify(SUBMISSIONS_KEY)})`);
      await reload();
    });
    await check("short-screen/reduced-motion dialog remains scrollable and closes accessibly", async () => {
      await viewport(320, true, 480);
      await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
      await openDialog();
      assert.ok(await evaluate(`(()=>{const e=${q(dialog)},r=e.getBoundingClientRect();return r.top>=0&&r.bottom<=480&&r.left>=0&&r.right<=320&&e.scrollWidth<=e.clientWidth&&e.scrollHeight>e.clientHeight&&getComputedStyle(e).transitionDuration==='0s'})()`));
      assert.deepEqual(await evaluate(`[...document.querySelectorAll(${JSON.stringify(typeSelector + " button")})].map(button => getComputedStyle(button).transitionDuration)`), ["0s", "0s"]);
      await closeDialog("Cancel", "Suggest a feature");
      await assertWidth("short screen after dialog close");
    });
    await check("landing activity leaves legacy browser bytes unchanged", async () => {
      assert.equal(await evaluate(`localStorage.getItem(${JSON.stringify(legacyKey)})`), legacyRaw);
    });
    await check("Open Studio enters the Base UI workspace", async () => {
      await viewport(390);
      await click('header a[href="/workspace"]');
      await wait(`location.pathname==='/workspace' && ${q('h1')}?.textContent==='Base UI Studio'`);
      assert.equal(await evaluate(`!!${q('[aria-label="Page canvas"], #project-inspector')}`), false);
    });
  });
  console.log(`Landing smoke: ${passes}/${passes} checks passed. Native VoiceOver, browser zoom and real touch remain manual acceptance.`);
} catch (error) {
  console.error(`FAIL: landing smoke after ${passes} passed checks`, error);
  process.exitCode = 1;
}
