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
      assert.match(await readFile(join(downloads, "bambiui.css"), "utf8"), /--bui-button-height: 52px/);
    });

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
      const { records } = JSON.parse(await readFile(join(downloads, "bambiui-local-recovery.json"), "utf8"));
      assert.deepEqual(records.map(({ raw }) => raw), ["raw workspace", "raw system"]);
      assert.equal(await evaluate(stored), before);
    });
  });
} finally { await rm(downloads, { recursive: true, force: true }); }
