// The built studio in headless Chrome, with real mouse and key events. BF-02, BF-10 and BF-12 also use the real MCP server.
import { join } from "node:path";
import { agent, browser, load, oneLine, readJson, section, setHeight, sleep } from "./lib.mjs";

const { list } = await load("app/token-studio/core.ts");
const field = id => `document.getElementById(${JSON.stringify(id)})`;
const cmd = 4; // the modifier for "select all" on macOS

/** Replaces the text of a field with real keys. */
async function enter(tab, id, text) {
  await tab.click(field(id));
  await tab.run(`${field(id)}.select()`);
  await tab.type(String(text));
}
const heights = async tab => (await tab.systems()).map(({ name, components }) => `${name}: ${components.button?.height ?? "default"}`).join(", ");
const failWrites = `Storage.prototype.setItem = function () { throw new DOMException("full", "QuotaExceededError"); }, 0`;
const warned = tab => tab.run(`[...document.querySelectorAll("body *")].some(e => !e.children.length && /not saved|isn.t saved/i.test(e.textContent) && e.checkVisibility())`);

await browser(async ({ origin, store }) => {
  await section("BF-01 first edit on a starter", async () => {
    for (const kind of ["starter", "copy"]) {
      const begin = async () => {
        const tab = await (await store())();
        if (kind === "copy") await tab.system("Duplicate");
        await tab.show("Spacing");
        return tab;
      };
      let tab = await begin();
      await enter(tab, "f-md", 16);
      console.log(`${kind}, type 16 in md: ${await tab.value("f-md")}, focus on ${await tab.focused()}`);

      tab = await begin();
      await tab.focus(`document.querySelector('[aria-label="sm slider"]')`);
      for (let i = 0; i < 5; i++) await tab.press("ArrowRight");
      console.log(`${kind}, five Right arrows on sm from 4: ${await tab.value("f-sm")}, focus on ${await tab.focused()}`);

      tab = await begin();
      const { x, y } = await tab.run(`(() => { const e = document.querySelector('[aria-label="lg slider"]'), r = e.getBoundingClientRect(); return { x: r.x + 8 + (e.value - e.min) / (e.max - e.min) * (r.width - 16), y: r.y + r.height / 2 }; })()`);
      await tab.mouse("mousePressed", x, y, { button: "left", buttons: 1, clickCount: 1 });
      for (let moved = 10; moved <= 140; moved += 10) { await tab.mouse("mouseMoved", x + moved, y, { button: "left", buttons: 1 }); await sleep(20); }
      await tab.mouse("mouseReleased", x + 140, y, { button: "left" });
      await sleep(150);
      console.log(`${kind}, drag lg by 140 px from 16: ${await tab.value("f-lg")}`);
    }
  });

  await section("BF-02 a command after the user switched systems", async () => {
    const tab = await (await store())(), server = agent(origin);
    for (const name of ["Alpha", "Beta"]) {
      await tab.click(tab.menu);
      await tab.pick("New", "header");
      await tab.run(`${field("system-name")}.select()`);
      await tab.type(name);
      await tab.press("Enter");
    }
    await tab.connect((await server.link())[0]);
    await server.call("update_design", setHeight(50)); // on Beta, the last one made
    const read = async () => oneLine((await server.call("get_design", { target: "studio" })).text.split("\n")[0]);
    console.log(`agent reads: ${await read()}`);
    await tab.system("Alpha");
    console.log(`user opens Alpha, agent patches: ${oneLine((await server.call("update_design", setHeight(60))).text)}`);
    console.log(`stored: ${await heights(tab)}`);

    await tab.system("Beta");
    console.log(`agent reads: ${await read()}`);
    await tab.system("Alpha");
    console.log(`user opens Alpha, agent copies to the project: ${oneLine((await server.call("create_design", { target: "project", from: "studio" })).text).slice(0, 53)}`);
    console.log(`bambiui.json: height ${readJson(join(server.dir, "bambiui.json")).components.button.height} (Alpha has 60, Beta 50)`);

    await tab.system("Fawn");
    const before = (await tab.systems()).length;
    const answers = await Promise.all([21, 22, 23].map((height, i) => server.call("update_design", { target: "studio", changes: { components: { [["badge", "kbd", "card"][i]]: { [i === 2 ? "padding" : "height"]: height } } } })));
    console.log(`three parallel patches on a starter: ${answers.filter(({ failed }) => !failed).length} ok, new systems: ${(await tab.systems()).length - before}`);
    server.stop();
  });

  await section("BF-10 a frozen tab", async () => {
    const tab = await (await store())(), server = agent(origin);
    await tab.connect((await server.link())[0]);
    await tab.cdp("Emulation.setFocusEmulationEnabled", { enabled: false }); // a focused tab does not freeze
    await tab.cdp("Page.setWebLifecycleState", { state: "frozen" });
    const begun = Date.now(), { failed, text } = await server.call("create_design", { target: "studio", from: "defaults", name: "Gamma" });
    console.log(`create_design: ${failed ? "error" : "ok"} after ${Math.round((Date.now() - begun) / 1000)} s, ${text.split(".")[0]}`);
    await tab.cdp("Page.setWebLifecycleState", { state: "active" });
    await sleep(1500);
    console.log(`systems after the thaw: ${(await tab.systems()).map(({ name }) => name)}`);
    server.stop();
  });

  await section("BF-12 two agents, two tabs, one system", async () => {
    const open = await store(), tabs = [await open(), await open()], servers = [agent(origin), agent(origin)];
    for (const i of [0, 1]) await tabs[i].connect((await servers[i].link())[0]);
    const tokens = list.map(({ id, tokens }) => [id, tokens.find(({ type }) => type === "size")]).filter(([, token]) => token).slice(0, 24);
    const change = async (server, own) => {
      let ok = 0;
      for (const [id, { key, def, min, max }] of own) if (!(await server.call("update_design", { target: "studio", changes: { components: { [id]: { [key]: def === max ? min : max } } } })).failed) ok++;
      return ok;
    };
    for (const [name, run] of [
      ["one agent", async () => change(servers[0], tokens)],
      ["both at once", async () => (await Promise.all([change(servers[0], tokens.slice(0, 12)), change(servers[1], tokens.slice(12))])).reduce((a, b) => a + b)],
    ]) {
      await servers[0].call("create_design", { target: "studio", from: "defaults", name });
      await sleep(300);
      await tabs[1].system(name);
      const ok = await run();
      await sleep(400);
      console.log(`${name}: ${ok} of 24 reported ok, ${Object.keys((await tabs[0].systems()).find(system => system.name === name).components).length} stored`);
    }
    for (const server of servers) server.stop();
  });

  await section("BF-25 storage that refuses writes", async () => {
    const tab = await (await store())();
    await tab.system("Duplicate");
    await tab.show("Button");
    await tab.run(failWrites);
    await enter(tab, "t-height", 51);
    console.log(`shown: ${await tab.value("t-height")} | warning with the menu closed: ${await warned(tab)}`);
    await tab.click(tab.menu);
    console.log(`warning with the menu open: ${await warned(tab)}`);
    await tab.go("/studio");
    await tab.show("Button");
    console.log(`after a reload: ${await tab.value("t-height")}`);
  });

  await section("BF-26 small windows", async () => {
    const open = await store();
    await (await open()).system("Duplicate");
    for (const [width, height] of [[320, 640], [320, 256], [844, 390]]) {
      const tab = await open();
      await tab.size(width, height);
      await tab.go("/studio");
      const cut = await tab.run(`[...document.querySelectorAll("header button, header a")].filter(e => e.checkVisibility() && e.getBoundingClientRect().right > innerWidth).map(e => e.textContent)`);
      const preview = await tab.run(`Math.round(document.querySelector("[class*=canvas]").getBoundingClientRect().height)`);
      await tab.click(tab.menu);
      const menu = await tab.run(`[...document.querySelectorAll("header button")].filter(e => /^(New|Duplicate|Delete)$/.test(e.getAttribute("aria-label") ?? e.textContent) && e.getBoundingClientRect().bottom > innerHeight).map(e => e.getAttribute("aria-label") ?? e.textContent)`);
      console.log(`${width}x${height}: cut off in the header: ${cut.join(", ") || "nothing"} | preview ${preview} px high | menu entries below the window: ${menu.join(", ") || "none"}`);
    }
  });

  await section("BF-27 focus after a button disappears", async () => {
    const tab = await (await store())();
    await tab.system("Duplicate");
    await tab.show("Button");
    const use = async (name, scope) => { await tab.focus(tab.control(name, scope)); await tab.press("Enter"); await sleep(150); return tab.focused(); };
    await enter(tab, "t-height", 50);
    console.log(`"×" (height: Back to default): ${await use("height: Back to default")}`);
    await enter(tab, "t-height", 50);
    console.log(`"Reset Button": ${await use("Reset Button")}`);
    for (const name of ["Not now", "Connect"]) {
      await tab.run(`location.hash = "#agent=9.abcdefghijklmnopqrst"`);
      await tab.until(`document.querySelector('[aria-label="AI agent"]')`);
      console.log(`"${name}": ${await use(name, '[aria-label="AI agent"]')}`);
    }
  });

  await section("BF-28 an agent's edit while the user types", async () => {
    const tab = await (await store())(), server = agent(origin);
    await tab.system("Duplicate");
    await tab.connect((await server.link())[0]);
    await tab.show("Color");
    await enter(tab, "brand-hex", "#256");
    const place = async () => `shown: ${await tab.run(`document.querySelector("nav [aria-current]").textContent`)}, focus on ${await tab.focused()}`;
    console.log(`before: ${await place()}`);
    await server.call("update_design", { target: "studio", changes: { components: { tabs: { height: 50 } } } });
    await sleep(200);
    console.log(`after: ${await place()}`);
    server.stop();
  });

  await section("BF-29 a value out of range", async () => {
    const tab = await (await store())();
    await tab.system("Duplicate");
    await sleep(2500); // until the note about the copy is gone
    await tab.show("Button");
    const look = () => tab.run(`(() => { const s = getComputedStyle(${field("t-height")}); return [s.borderColor, s.outlineColor, s.color, s.backgroundColor].join(); })()`);
    await enter(tab, "t-height", 50);
    const valid = await look();
    await enter(tab, "t-height", 999);
    console.log(`999 typed: look differs from a valid value: ${await look() !== valid}`);
    await tab.press("Tab");
    console.log(`after Tab: ${await tab.value("t-height")} | notes: ${(await tab.notes()).join(" ") || "none"}`);
  });

  await section("BF-30 changes from another tab", async () => {
    const open = await store(), first = await open();
    await first.system("Duplicate");
    await first.show("Spacing");
    await enter(first, "f-md", 16);
    const second = await open(), undo = () => first.run(`!${first.control("Undo")}.disabled`);
    await sleep(2500);
    console.log(`undo in the first tab: ${await undo()}`);
    await second.show("Spacing");
    await enter(second, "f-lg", 40);
    await sleep(200);
    console.log(`after an edit in the second: undo ${await undo()}, notes: ${(await first.notes()).join(" ") || "none"}`);
    await second.system("Delete").catch(() => {}); // the menu closes with the system
    await sleep(200);
    console.log(`after the second deleted it: open is ${await first.open()}, notes: ${(await first.notes()).join(" ") || "none"}`);
  });

  await section("BF-31 a clipboard that fails", async () => {
    for (const [name, clipboard] of [["rejected", `{ writeText: () => Promise.reject(new DOMException("no", "NotAllowedError")) }`], ["missing", "undefined"]]) {
      const tab = await (await store())();
      await tab.pick("Export", "header");
      await tab.run(`Object.defineProperty(navigator, "clipboard", { configurable: true, value: ${clipboard} }), 0`);
      await tab.pick("Copy design code");
      console.log(`${name}: notes: ${(await tab.notes()).join(" ") || "none"} | code on screen: ${await tab.run(`/bui1_/.test(document.querySelector("main").innerText)`)} | uncaught: ${tab.errors[0] ?? "none"}`);
    }
  });

  await section("BF-47 a tab opened from the studio", async () => {
    const tab = await (await store())(), server = agent(origin);
    await tab.connect((await server.link())[0]);
    await tab.run(`window.open("/studio"), 0`);
    await sleep(2000);
    console.log(`the first tab now says: ${await tab.run(`document.querySelector('[aria-label="AI agent"] p')?.textContent ?? "nothing"`)}`);
    server.stop();
  });

  await section("BF-58 undo in an email example", async () => {
    const tab = await (await store())();
    await tab.system("Duplicate");
    await tab.show("Spacing");
    await enter(tab, "f-md", 16);
    await tab.show("Input group");
    await tab.click(`document.querySelector("input[type=email]")`);
    await tab.type("abc");
    await tab.press("z", cmd);
    console.log(`spacing after typing in the example and Cmd+Z: ${(await tab.systems())[0].spacing.md} (was 16)`);
  });
});
process.exit(0);
