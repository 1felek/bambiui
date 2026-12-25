#!/usr/bin/env node
// Drives the production build in Chromium: pnpm build and pnpm build:cli, then CHROME_PATH=… pnpm test:browser [--screenshots]
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createInterface } from "node:readline";
import { fileURLToPath } from "node:url";
import { productTitle } from "../app/product-copy.ts";
import { list } from "../app/token-studio/core.ts";
import { withSourceBrowser } from "./source-browser-session.mjs";

const root = fileURLToPath(new URL("../", import.meta.url)), shots = join(root, ".next/browser-review");
const screenshots = process.argv.includes("--screenshots");
if (screenshots) await mkdir(shots, { recursive: true });
const downloads = await mkdtemp(join(tmpdir(), "bambiui-downloads-"));
const q = selector => `document.querySelector(${JSON.stringify(selector)})`;

try {
  await withSourceBrowser({ outDir: join(root, "out"), downloads }, async ({ send, evaluate, wait, click, origin, waitForDownload }) => {
    const frame = () => evaluate("new Promise(done => requestAnimationFrame(() => requestAnimationFrame(() => done(true))))");
    const check = async (name, task) => { await task(); console.log(`PASS ${name}`); };
    const size = async (width, height = 900) => { await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: false }); await frame(); };
    const open = async (path, ready) => { await send("Page.navigate", { url: origin + path }); await wait(`location.pathname === ${JSON.stringify(path)} && document.readyState === "complete" && ${ready}`); await evaluate("document.fonts.ready.then(() => true)"); await frame(); };
    const shot = async name => { if (screenshots) { await frame(); await writeFile(join(shots, `${name}.png`), Buffer.from((await send("Page.captureScreenshot", { format: "png" })).data, "base64")); } };
    /** Clicks the visible control with this exact text or accessible label. */
    const press = async (text, scope = "body") => {
      await evaluate(`(() => { document.querySelector("[data-smoke]")?.removeAttribute("data-smoke");
        const e = [...document.querySelectorAll(${JSON.stringify(`${scope} button, ${scope} a, ${scope} [role=combobox]`)})].find(e => (e.textContent.trim() === ${JSON.stringify(text)} || e.getAttribute("aria-label") === ${JSON.stringify(text)}) && e.checkVisibility());
        if (!e) throw Error("No control: " + ${JSON.stringify(text)}); e.setAttribute("data-smoke", ""); })()`);
      await click("[data-smoke]");
      await frame();
    };
    const noSideScroll = async label => assert.ok(await evaluate("document.documentElement.scrollWidth <= innerWidth"), `${label}: no sideways scroll`);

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
      await wait(`location.pathname === "/studio" && ${q("#brand")}?.value === "#2563eb"`);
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
      await wait(`${q("pre")}?.textContent.includes("--bui-button-height: 52px")`);
      await shot("export");
      await press("Download");
      const { suggestedFilename, guid } = await waitForDownload();
      assert.equal(suggestedFilename, "bambiui.css");
      assert.ok(guid);
      assert.match(await readFile(join(downloads, "bambiui.css"), "utf8"), /--bui-button-height: 52px/);
    });

    await check("agent: the corner button opens the guide, inside the screen, and Escape closes it", async () => {
      await open("/studio", q("nav"));
      await press("Navigation menu", "nav"); // the longest name, and wider when selected
      const isOpen = `${q("#agent-help")}.matches(":popover-open")`;
      for (const [width, height] of [[1440, 900], [390, 844]]) {
        await size(width, height);
        if (width > 1000) assert.ok(await evaluate(`(() => { const x = ${q('[popovertarget="agent-help"]')}.getBoundingClientRect().left, range = document.createRange(); return [...document.querySelectorAll('nav[aria-label="Foundations and components"] button')].every(e => { range.selectNodeContents(e); return range.getBoundingClientRect().right < x; }); })()`), "the button is clear of every name in the list");
        await press("Use your AI agent");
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
        await wait(`${q('[aria-label="AI agent"]')}.textContent.includes("Agent connected")`);
        await call("update_design", { target: "studio", changes: { components: { button: { height: 60, radius: "full" } } } });
        await wait(`${q('[data-variant-name="Default"] .bui-button')}?.getBoundingClientRect().height === 60`);
        assert.ok(await evaluate("document.documentElement.scrollHeight <= innerHeight"), "the bar keeps the page on one screen");
        await shot("agent-connected");
        await size(390, 844);
        await noSideScroll("agent bar");
        await shot("agent-phone");
        await size(1440);
        await press("Disconnect");
      } finally { agent.kill(); }
    });

    await check("recovery: downloads the records of earlier versions and changes none", async () => {
      await evaluate(`localStorage.setItem("bambiui.systems.v1", "raw system"); localStorage.setItem("bambiui.studio.workspace.v1", "raw workspace")`);
      const stored = "JSON.stringify(Object.entries({ ...localStorage }).sort())", before = await evaluate(stored);
      await open("/examples/page-editor", `${q("h1")}?.textContent === "Recover saved browser data"`);
      await shot("recovery");
      await press("Download saved data");
      assert.equal((await waitForDownload()).suggestedFilename, "bambiui-local-recovery.json");
      const { records } = JSON.parse(await readFile(join(downloads, "bambiui-local-recovery.json"), "utf8"));
      assert.deepEqual(records.map(({ raw }) => raw), ["raw workspace", "raw system"]);
      assert.equal(await evaluate(stored), before);
    });
  });
} finally { await rm(downloads, { recursive: true, force: true }); }
