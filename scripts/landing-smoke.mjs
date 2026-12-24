#!/usr/bin/env node
// Run after the production build. Uses a disposable Chromium profile and never builds/publishes.
import assert from "node:assert/strict";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { withSourceBrowser } from "./source-browser-session.mjs";
import { productDescription, productTitle } from "../app/product-copy.ts";

assert.ok(process.argv.slice(2).every(arg => arg === "--screenshots"), "Use --screenshots for visual review captures");
const root = fileURLToPath(new URL("../", import.meta.url));
const captures = join(root, ".next/landing-review");
const outDir = join(root, "out");
if (process.argv.includes("--screenshots")) await mkdir(captures, { recursive: true });
const q = selector => `document.querySelector(${JSON.stringify(selector)})`;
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
    async function viewport(width, mobile = width < 500, height = 900) {
      await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile });
      await frame();
    }
    async function ready() {
      await wait(`${q('main')} && document.readyState==='complete'`);
      await evaluate("document.fonts.ready");
      await frame();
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

    await send("Page.navigate", { url: `${origin}/` });
    await ready();
    await evaluate(`localStorage.setItem(${JSON.stringify(legacyKey)},${JSON.stringify(legacyRaw)})`);
    await check("landing copy, navigation and local resources", async () => {
      assert.equal(await evaluate(`${q('h1')}.textContent`), productTitle);
      assert.equal(await evaluate(`${q('main p')}.textContent`), productDescription);
      const links = selector => evaluate(`[...document.querySelectorAll('${selector}')].map(e=>e.textContent)`);
      assert.deepEqual(await links("header a"), ["bambiui", "Docs", "GitHub", "npm", "Studio"]);
      assert.deepEqual(await links("footer a"), ["Docs", "GitHub", "npm"]);
      assert.deepEqual(await evaluate("performance.getEntriesByType('resource').filter(e=>new URL(e.name).origin!==location.origin).map(e=>e.name)"), []);
    });

    await check("static metadata, branding assets and root 404 are present in the export", async () => {
      const meta = (selector) => evaluate(`${q(selector)}?.content`);
      for (const selector of ['meta[name="description"]', 'meta[property="og:description"]', 'meta[name="twitter:description"]']) assert.equal(await meta(selector), productDescription);
      const pngSize = async (url, width, height) => {
        const image = await readFile(join(outDir, new URL(url, origin).pathname));
        assert.equal(image.subarray(0, 8).toString("hex"), "89504e470d0a1a0a");
        assert.deepEqual([image.readUInt32BE(16), image.readUInt32BE(20)], [width, height]);
      };
      for (const [attribute, name] of [["property", "og"], ["name", "twitter"]]) {
        const url = await meta(`meta[${attribute}="${name}:image"]`);
        assert.match(url, /^https?:/);
        assert.match(await meta(`meta[${attribute}="${name}:image:alt"]`), /Design systems for Base UI/);
        await pngSize(url, 1200, 630);
      }
      const manifestPath = await evaluate(`${q('link[rel="manifest"]')}.href`);
      const manifest = JSON.parse(await readFile(join(outDir, new URL(manifestPath).pathname), "utf8"));
      assert.equal(manifest.description, productDescription);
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

    await check("brand presets have a visible keyboard focus outline", async () => {
      const preset = q('[aria-label="Use #e8673c"]');
      await evaluate(`${q('[aria-label="Brand color hex"]')}.focus()`);
      await key("Tab");
      await wait(`document.activeElement===${preset} && ${preset}.matches(':focus-visible')`);
      assert.deepEqual(await evaluate(`(()=>{const {outlineStyle,outlineWidth}=getComputedStyle(${preset});return [outlineStyle,outlineWidth]})()`), ["solid", "2px"]);
    });

    for (const width of [320, 360, 375, 390, 430, 640, 641, 700, 768, 800, 900, 1000, 1040, 1280, 1440, 1920]) {
      await check(`${width}px: no document overflow`, async () => {
        await viewport(width);
        await assertWidth(`${width}px`);
        if ([390, 900, 1440].includes(width)) await capture(`landing-${width}`);
      });
    }
    await check("the logo stays clear of the hero text, up to very wide screens", async () => {
      for (const width of [700, 1000, 1440, 1920, 2560, 3840]) {
        await viewport(width);
        const gap = await evaluate(`(()=>{
          const range=document.createRange(),right=e=>{range.selectNodeContents(e);return Math.max(range.getBoundingClientRect().right,e.matches('button,input')?e.getBoundingClientRect().right:0)};
          const hero=${q('h1')}.parentElement;
          return hero.querySelector('svg').getBoundingClientRect().left-Math.max(...[...hero.querySelectorAll('h1,p,button,input')].map(right));
        })()`);
        assert.ok(gap > 0, `${width}px: the logo covers ${-gap}px of the text`);
      }
    });
    await check("picking a system restyles the page; the brand color then edits it and an invalid hex is dropped", async () => {
      const height = () => evaluate("getComputedStyle(document.querySelector('.bui-button')).height");
      const source = () => evaluate(`${q('#brand')}.value`);
      const before = await height();
      await click('[aria-labelledby="systems"] button[title="Flint"]');
      await wait(`${q('[aria-labelledby="systems"] button[title="Flint"]')}.getAttribute('aria-pressed')==='true'`);
      assert.notEqual(await height(), before);
      await click('[aria-label="Use #2563eb"]');
      await wait(`${q('#brand')}.value==='#2563eb'`);
      await setValue('[aria-label="Brand color hex"]', "#bad!");
      assert.equal(await evaluate(`${q('[aria-label="Brand color hex"]')}.getAttribute('aria-invalid')`), "true");
      assert.equal(await source(), "#2563eb");
    });
    await check("landing activity leaves legacy browser bytes unchanged", async () => {
      assert.equal(await evaluate(`localStorage.getItem(${JSON.stringify(legacyKey)})`), legacyRaw);
    });
    await check("Open the studio enters the token studio on the picked system", async () => {
      await viewport(390);
      await click('main a[href="/studio"]');
      await wait(`location.pathname==='/studio' && ${q('header button[aria-expanded]')}?.textContent==='Flint'`);
    });
  });
  console.log(`Landing smoke: ${passes}/${passes} checks passed. Native VoiceOver, browser zoom and real touch remain manual acceptance.`);
} catch (error) {
  console.error(`FAIL: landing smoke after ${passes} passed checks`, error);
  process.exitCode = 1;
}
