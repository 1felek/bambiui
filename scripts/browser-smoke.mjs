#!/usr/bin/env node
// Drives the production build in Chromium: pnpm build and pnpm build:cli, then CHROME_PATH=… pnpm test:browser [--screenshots]
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdir, mkdtemp, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createInterface } from "node:readline";
import { fileURLToPath } from "node:url";
import { productTitle } from "../app/product-copy.ts";
import { contrastRatio, create, list } from "../app/token-studio/core.ts";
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

    // States you can see: marks, forced colors, invalid, read-only and reduced motion. Keys and clicks set a state where a control can take it.
    {
      const codes = { Tab: 9, Enter: 13, Escape: 27, ArrowLeft: 37, ArrowRight: 39, ArrowDown: 40, " ": 32 };
      /** One frame is enough here: a picture waits for the next one itself. */
      const soon = () => evaluate("new Promise(done => requestAnimationFrame(() => done(true)))");
      const tap = async key => { for (const type of ["keyDown", "keyUp"]) await send("Input.dispatchKeyEvent", { type, key, code: key === " " ? "Space" : key, windowsVirtualKeyCode: codes[key], ...(type === "keyDown" && { Enter: { text: "\r" }, " ": { text: " " } }[key]) }); await soon(); };
      const media = async features => { await send("Emulation.setEmulatedMedia", { features: Object.entries(features).map(([name, value]) => ({ name, value })) }); await soon(); };
      // Not the body, which takes the mode of the stage in use.
      const stage = (mode, variant, selector) => `div[data-bui-mode="${mode}"] [data-variant-name="${variant}"] ${selector}`;
      /** The element that shows in an open popup. A closed Select or Combobox can stay in the page, hidden. */
      const popup = selector => `[...document.querySelectorAll(${JSON.stringify(`body > [data-base-ui-portal] ${selector}`)})].find(e => e.checkVisibility())`;
      const show = async name => { await evaluate(`[...document.querySelectorAll("nav button")].find(e => e.textContent.trim() === ${JSON.stringify(name)}).click()`); await wait(`[...document.querySelectorAll("h2")].some(e => e.textContent === ${JSON.stringify(name)})`); };
      const system = async name => { await click("header button[aria-expanded]"); await click(`header ul button[title="${name}"]`); await wait(`${q("header button[aria-expanded]")}.title === "${name}"`); };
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
      const difference = (a, b) => evaluate(`Promise.all(${JSON.stringify([a, b])}.map(pixels)).then(([a, b]) => {
        let changed = 0;
        for (let i = 0; i < a.data.length; i += 4) if ([0, 1, 2].some(c => Math.abs(a.data[i + c] - b.data[i + c]) > 24)) changed++;
        return changed / (a.data.length / 4);
      })`);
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
        // A node test shows that Base UI sets this on every part inside an invalid field.
        await evaluate(`for (const e of document.querySelectorAll('[data-variant-name="Default"] [class^="bui-slider"]')) e.setAttribute("data-invalid", "")`);
        for (const [part, prop] of [["thumb", "borderTopColor"], ["indicator", "backgroundColor"]]) if ((await styles(stage("light", "Default", `.bui-slider-${part}`), [prop]))[0] !== danger) wrong.push(`Slider ${part}: no danger color`);
        for (const [name, selector] of [["Select", ".bui-select-trigger"], ["Combobox", ".bui-combobox-control"], ["Autocomplete", ".bui-autocomplete-input"], ["Number field", ".bui-number-field-group"], ["OTP field", ".bui-otp-field-input"], ["Checkbox", ".bui-checkbox"], ["Radio group", ".bui-radio"], ["Switch", ".bui-switch"]]) {
          await show(name);
          const control = stage("light", "ReadOnly", selector), locked = await styles(control, look);
          assert.ok(await evaluate(`${q(control)}.hasAttribute("data-readonly")`), `${name}: Base UI marks it`);
          await evaluate(`for (const e of [${q(control)}, ...${q(control)}.querySelectorAll("*")]) e.removeAttribute("data-readonly")`);
          if (JSON.stringify(locked) === JSON.stringify(await styles(control, look))) wrong.push(`${name}: read-only looks editable`);
          await show("Button");
        }
        assert.deepEqual(wrong, []);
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
      const { records } = JSON.parse(await readFile(join(downloads, "bambiui-local-recovery.json"), "utf8"));
      assert.deepEqual(records.map(({ raw }) => raw), ["raw workspace", "raw system"]);
      assert.equal(await evaluate(stored), before);
    });

    // One agent and one tab for the last three checks. The tab that was frozen stays hidden and draws no more frames, so nothing follows.
    const project = join(downloads, "project"), server = spawn(process.execPath, [join(root, "cli/dist/bambiui.mjs"), "mcp", "--no-open", "--studio", origin, "--cwd", project], { stdio: ["pipe", "pipe", "inherit"] });
    try {
      const waiting = new Map(), bar = q('[aria-label="AI agent"]'), connected = `Boolean(!${bar} && ${q('header [aria-label="Agent connected"]')})`;
      createInterface({ input: server.stdout }).on("line", line => { const { id, result } = JSON.parse(line); waiting.get(id)({ failed: result.isError, text: result.content[0].text }); });
      const call = (name, args) => new Promise(done => { const id = waiting.size; waiting.set(id, done); server.stdin.write(JSON.stringify({ jsonrpc: "2.0", id, method: "tools/call", params: { name, arguments: args } }) + "\n"); });
      const read = () => call("get_design", { target: "studio" }), set = (id, n) => call("update_design", { target: "studio", changes: { components: { [id]: { height: n } } } });
      /** Every stored system, by name, with the height of its button. */
      const systems = () => evaluate(`Object.fromEntries(Object.entries({ ...localStorage }).filter(([key]) => key.startsWith("bambiui.token-studio.system.v1.")).map(([, text]) => JSON.parse(text)).map(({ name, design }) => [name, design.components.button?.height ?? null]))`);
      const choose = async name => { await click("header button[aria-expanded]"); await press(name, "header"); await wait(`${q("header button[aria-expanded]")}.textContent === ${JSON.stringify(name)}`); };

      await check("agent: a change and a copy to the project reach only the system the agent read", async () => {
        await mkdir(project);
        await writeFile(join(project, "package.json"), "{}");
        const [link] = /http\S+#agent=\S+/.exec((await call("connect_studio", {})).text);
        for (const name of ["Alpha", "Beta"]) await evaluate(`localStorage.setItem("bambiui.token-studio.system.v1.smoke-${name}", ${JSON.stringify(JSON.stringify({ name, created: 1, design: create(), catalog: list.length }))})`);
        await open("/studio", q("nav"));
        await choose("Beta");
        await evaluate(`location.href = ${JSON.stringify(link)}`);
        await wait(bar);
        await press("Connect", '[aria-label="AI agent"]');
        await wait(connected);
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
    } finally { server.kill(); }
  });
} finally { await rm(downloads, { recursive: true, force: true }); }
