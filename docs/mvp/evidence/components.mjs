// The component examples as the built studio shows them, in headless Chrome.
import { browser, load, section, sleep } from "./lib.mjs";

const { contrastRatio, create, files, list } = await load("app/token-studio/core.ts");
const still = `document.head.append(Object.assign(document.createElement("style"), { textContent: "*, *::before, *::after { animation: none !important; transition: none !important; caret-color: transparent !important }" })), 0`;
const variant = name => `document.querySelector('[data-variant-name="${name}"]')`;
const named = async (tab, roles) => {
  const { nodes } = await tab.cdp("Accessibility.getFullAXTree");
  return nodes.filter(({ ignored, role }) => !ignored && roles.includes(role?.value)).map(({ role, name }) => ({ role: role.value, name: name?.value ?? "" }));
};
const toHex = color => `#${color.match(/\d+/g).slice(0, 3).map(part => Number(part).toString(16).padStart(2, "0")).join("")}`;

await browser(async ({ store }) => {
  const studio = async component => {
    const tab = await (await store())();
    await tab.run(still);
    if (component) await tab.show(component);
    return tab;
  };

  await section("BF-17 names in the Radio group, Invalid", async () => {
    const tab = await studio("Radio group");
    await tab.run(`[...document.querySelectorAll("[data-variant-name]")].forEach(e => { if (e.dataset.variantName !== "Invalid") e.remove(); })`);
    console.log(`radios: ${(await named(tab, ["radio"])).map(({ name }) => name).join(", ")}`);
    console.log(`repeated ids: ${await tab.run(`(() => { const ids = [...${variant("Invalid")}.querySelectorAll("[id]")].map(e => e.id); return ids.length - new Set(ids).size; })()`)}`);
  });

  await section("BF-18 vertical Navigation menu", async () => {
    const tab = await studio("Navigation menu");
    console.log(`flex-direction: ${await tab.run(`getComputedStyle(${variant("Vertical")}.querySelector(".bui-navigation-menu-list")).flexDirection`)}`);
  });

  await section("BF-19 highlighted Breadcrumb menu item", async () => {
    for (const starter of ["Fawn", "Moss", "Flint"]) for (const mode of ["Light", "Dark"]) {
      const tab = await studio();
      await tab.system(starter);
      await tab.show("Breadcrumb");
      await tab.pick(mode);
      await tab.focus(`${variant("WithMenu")}.querySelector(".bui-breadcrumb-menu")`);
      await tab.press("Enter");
      await tab.until(`document.querySelector(".bui-menu-item[data-highlighted]")`);
      const [text, background] = await tab.run(`(() => { const s = getComputedStyle(document.querySelector(".bui-menu-item[data-highlighted]")); return [s.color, s.backgroundColor]; })()`);
      console.log(`${starter} ${mode.toLowerCase()}: ${contrastRatio(toHex(text), toHex(background)).toFixed(2)}`);
    }
  });

  await section("BF-20 states in forced colors", async () => {
    const tab = await studio();
    const states = ["data-checked", "data-pressed", "data-highlighted", "data-active", "data-selected", "aria-current"];
    /** Takes a picture, applies a change, and says if more than 5% of the pixels changed. Fewer is only smoothing of text. */
    const differs = async (box, change) => {
      const before = await tab.picture(box);
      await tab.run(change);
      return tab.run(`(async () => {
        const [a, b] = await Promise.all(${JSON.stringify([before, await tab.picture(box)])}.map(async data => {
          const image = Object.assign(new Image(), { src: "data:image/png;base64," + data });
          await image.decode();
          const context = Object.assign(document.createElement("canvas"), { width: image.width, height: image.height }).getContext("2d");
          context.drawImage(image, 0, 0);
          return context.getImageData(0, 0, image.width, image.height).data;
        }));
        let changed = 0;
        for (let i = 0; i < a.length; i += 4) if ([0, 1, 2].some(c => Math.abs(a[i + c] - b[i + c]) > 2)) changed++;
        return changed / (a.length / 4) > 0.05;
      })()`);
    };
    const lost = { state: [], shape: [] };
    for (const { id, name } of list) {
      const seen = {};
      for (const forced of [false, true]) {
        await tab.cdp("Emulation.setEmulatedMedia", { features: forced ? [{ name: "forced-colors", value: "active" }] : [] });
        await tab.show("Button");
        await tab.show(name);
        // One element per class and state, and one per bar, track or placeholder that is only a background.
        const found = await tab.run(`(() => {
          const targets = new Map();
          for (const e of document.querySelectorAll("[class*=stage] [class*=bui-]")) {
            const own = [...e.classList].find(c => c.startsWith("bui-"));
            if (!own || e.closest("[data-disabled]") || !e.checkVisibility()) continue;
            for (const state of ${JSON.stringify(states)}) if (e.hasAttribute(state)) { const key = own + "[" + state + "]"; if (!targets.has(key)) targets.set(key, e); }
            if (/-(track|indicator)$|^bui-skeleton$/.test(own) && !targets.has(own)) targets.set(own, e);
          }
          window.targets = [...targets.values()];
          return [...targets.keys()];
        })()`);
        for (const [i, key] of found.entries()) {
          const box = await tab.run(`(() => { const e = targets[${i}]; e.scrollIntoView({ block: "center" }); const r = e.getBoundingClientRect(); return r.width >= 1 && r.height >= 1 ? { x: r.x, y: r.y, width: r.width, height: r.height } : null; })()`);
          if (!box) continue;
          const state = /\[(.+)\]/.exec(key)?.[1];
          const change = state
            ? `(() => { for (const e of [targets[${i}], ...targets[${i}].querySelectorAll("[${state}]")]) { e.removeAttribute("${state}"); ${state === "data-checked" ? `e.setAttribute("data-unchecked", "");` : ""} } })()`
            : `(() => { const e = targets[${i}]; e.style.visibility = "hidden"; for (const child of e.children) child.style.visibility = "visible"; })()`;
          (seen[key] ??= [])[Number(forced)] = await differs(box, change);
        }
      }
      for (const [key, [normal, forced]] of Object.entries(seen)) if (normal && forced === false) lost[key.includes("[") ? "state" : "shape"].push(`${id} ${key}`);
    }
    console.log(`states that look the same on and off:\n  ${lost.state.join("\n  ")}`);
    console.log(`parts that are invisible:\n  ${lost.shape.join("\n  ")}`);
  });

  await section("BF-22 invalid fields", async () => {
    const tab = await studio();
    const props = `["borderColor", "outlineColor", "boxShadow", "backgroundColor", "color"]`;
    for (const [name, selector] of [["Input", ".bui-input"], ["Select", ".bui-select-trigger"], ["Combobox", ".bui-combobox-control"], ["Autocomplete", ".bui-autocomplete-input"], ["Slider", ".bui-slider"]]) {
      await tab.show(name);
      console.log(`${name}: data-invalid changes the look: ${await tab.run(`(() => {
        const e = ${variant("Default")}.querySelector("${selector}"), parts = [e, ...e.querySelectorAll("*")];
        const look = () => JSON.stringify(parts.map(part => ${props}.map(prop => getComputedStyle(part)[prop])));
        const before = look();
        parts.forEach(part => part.setAttribute("data-invalid", ""));
        return look() !== before;
      })()`)}`);
    }
  });

  // Stand-ins for what Tailwind v4 generates: utilities in a layer, and the variant from tailwind.css.
  await section("BF-24 BF-53 utilities on components", async () => {
    const tab = await studio();
    const { css, tailwind } = files(create());
    const dark = /@custom-variant dark \((.*)\);/.exec(tailwind)[1].replace(/^&/, ".dark-danger");
    const page = (styles, body) => `(() => { document.head.innerHTML = ""; document.body.innerHTML = ${JSON.stringify(body)}; const s = document.createElement("style"); s.textContent = ${JSON.stringify(styles)}; document.head.append(s); const c = getComputedStyle(document.querySelector("[data-test]")); return [c.paddingLeft, c.backgroundColor]; })()`;
    const utilities = "@layer components, utilities; @layer utilities { .px-10 { padding-inline: 40px; } }";
    const button = '<button data-test class="bui-button px-10">x</button>';
    console.log(`padding with px-10 (40px): ${(await tab.run(page(utilities + css, button)))[0]}`);
    console.log(`the same with the CSS in layer(components): ${(await tab.run(page(`${utilities}@layer components { ${css} }`, button)))[0]}`);
    const nested = '<div data-bui-mode="dark"><div data-bui-mode="light"><i data-test class="dark-danger">x</i></div></div>';
    console.log(`dark: background inside a light part of a dark page: ${(await tab.run(page(`${dark} { background: rgb(1 2 3); }`, nested)))[1]}`);
  });

  await section("BF-49 avatar.lineHeight", async () => {
    const tab = await studio("Avatar");
    const measure = () => tab.run(`getComputedStyle(${variant("Default")}.querySelector(".bui-avatar")).lineHeight`);
    const before = await measure();
    await tab.run(`document.head.append(Object.assign(document.createElement("style"), { textContent: ":root, [data-bui-mode] { --bui-avatar-line-height: 3 !important }" })), 0`);
    console.log(`line-height ${before} -> ${await measure()} after setting the token to 3`);
  });

  await section("BF-50 names", async () => {
    let tab = await studio("Table");
    for (const [name, role] of [["Table", "table"], ["Tabs", "tablist"]]) {
      await tab.show(name);
      const all = await named(tab, [role]);
      console.log(`${name}: ${all.filter(entry => !entry.name).length} of ${all.length} have no name`);
    }
    tab = await studio("Combobox");
    await tab.focus(`${variant("Default")}.querySelector("input")`);
    await tab.press("ArrowDown");
    await tab.until(`document.querySelector(".bui-combobox-popup[aria-label]")`);
    console.log(`Combobox: the popup's aria-label is on an element with role ${await tab.run(`document.querySelector(".bui-combobox-popup[aria-label]").getAttribute("role")`)}`);
    tab = await studio("Toast");
    await tab.click(`${variant("Promise")}.querySelector("button")`);
    await sleep(300);
    console.log(`Toast, Promise: ${JSON.stringify(await named(tab, ["dialog", "alertdialog"]))}`);
  });

  await section("BF-51 focus after a button disappears", async () => {
    for (const [component, name, find] of [
      ["Badge", "removing a badge", `[...document.querySelectorAll("[class*=stage] button")].find(e => /remove/i.test(e.getAttribute("aria-label") ?? ""))`],
      ["Alert", "closing the alert", `[...document.querySelectorAll("[class*=stage] button")].find(e => /dismiss|close/i.test(e.getAttribute("aria-label") ?? ""))`],
      ["Input group", "sending", `[...${variant("WithTextarea")}.querySelectorAll("button")].at(-1)`],
    ]) {
      const tab = await studio(component);
      if (name === "sending") { await tab.focus(`${variant("WithTextarea")}.querySelector("textarea")`); await tab.type("abc"); }
      await tab.focus(find);
      await tab.press("Enter");
      await sleep(200);
      console.log(`${name}: ${await tab.focused()}`);
    }
  });

  await section("BF-52 Context menu area", async () => {
    const tab = await studio("Context menu");
    console.log(`the area can be focused: ${await tab.run(`${variant("Default")}.querySelector(".bui-context-menu-area").tabIndex >= 0`)}`);
  });
});
process.exit(0);
