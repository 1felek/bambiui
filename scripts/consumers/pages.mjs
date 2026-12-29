/* Drives the pages of a consumer project in Chromium: what checks.mjs asks of each family, and the look of the examples beside the studio's. */
import { readFileSync } from "node:fs";
import { helpers, keyboard, typist, walk } from "../keyboard.mjs";
import { placed, quiet, roots, rows, states, texts, valueless, values } from "./checks.mjs";

const read = path => readFileSync(new URL(`../../${path}`, import.meta.url), "utf8");
const json = JSON.stringify;

/** The states in the CSS of each family, by docs/mvp/component-api-matrix.md. */
const matrix = Object.fromEntries([...read("docs/mvp/component-api-matrix.md").matchAll(/^### ([\w-]+)\n[\s\S]*?\*\*State in the CSS:\*\* (.*)$/gm)].map(([, id, text]) =>
  [id, Object.entries({ Disabled: /disabled/, ReadOnly: /readonly/, Invalid: /invalid/ }).filter(([, name]) => name.test(text)).map(([name]) => name)]));
const page = id => read(`scripts/consumers/app/families/${id}.tsx`), has = (id, name) => page(id).includes(`name="${name}"`) || page(id).includes(`<${name}>`);
/** What a family is asked: the states of the matrix, and those that its page has more, whose look is that of another family. */
const asked = id => ["Disabled", "ReadOnly", "Invalid"].filter(state => matrix[id]?.includes(state) || has(id, state) && !rows[id]?.some(([name]) => name === state));
/** What the tables leave out. A family, a value, a state, a popup, a row or a case of a page that nothing asks about is a failure of its own. */
export function missing(ids) {
  return ids.flatMap(id => [
    !matrix[id] && `${id}: the matrix has no states for it`, !roots[id] && `${id}: no root`,
    !(id in values) && !(id in valueless) && !/^(scroll-area|separator|button-group|card|item|kbd|empty|skeleton|spinner|breadcrumb)$/.test(id) && `${id}: no value`,
    id in values && !["Own", "Held", "Given"].every(name => has(id, name)) && `${id}: a value without the case Own, Held or Given`,
    id in valueless && !rows[id] && `${id}: no row for its handlers`,
    ...asked(id).filter(state => !states[id] || !has(id, state) && !states[id].opens).map(state => `${id}: no case ${state}`),
    /\bportal\b/.test(read(`app/token-studio/components/${id}.tsx`)) && !(placed[id] && has(id, "Placed")) && `${id}: its popup is not put anywhere`,
    ...[...keyboard[id] ?? [], ...rows[id] ?? []].filter(([name]) => !has(id, name)).map(([name]) => `${id}: a row without the case ${name}`),
    ...[...page(id).matchAll(/<Case name="(\w+)"/g)].map(([, name]) => name).filter(name => !["Own", "Held", ...asked(id), ...[...keyboard[id] ?? [], ...rows[id] ?? []].map(([name]) => name), states[id]?.opens?.[0], ...typeof states[id]?.free === "object" ? Object.values(states[id].free) : [states[id]?.free]].includes(name)).map(name => `${id}: nothing asks about the case ${name}`),
  ]).filter(Boolean);
}

/** In the page, after the helpers of keyboard.mjs. */
const probe = `(() => {
  window.noted ??= {};
  /** How an element and what is in it look: what a person sees, so no color of a line that is not there, and nothing of an input that only screen readers have. */
  window.look = e => JSON.stringify([e, ...e.querySelectorAll("*")].filter(e => e.getBoundingClientRect().width > 1 && !(e.matches("input") && getComputedStyle(e).clipPath !== "none")).map(e => {
    const { color, backgroundColor, backgroundImage, backgroundSize, opacity, borderTopWidth, border, outlineStyle, outline, boxShadow, textDecorationLine } = getComputedStyle(e);
    return [color, backgroundColor, backgroundImage, backgroundSize, opacity, borderTopWidth === "0px" ? "" : border, outlineStyle === "none" ? "" : outline, boxShadow, textDecorationLine];
  }));
  window.background = e => getComputedStyle(e).backgroundColor;
  window.frame = () => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(() => done(true))));
  /** Until nothing moves that comes to an end. */
  window.settle = async () => { await frame(); await Promise.all(document.getAnimations().filter(a => a.effect?.getComputedTiming().endTime !== Infinity).map(a => a.finished.catch(() => {}))); return frame(); };
  /** From here on a change of style shows at once, and what has no color of the design keeps its color in dark. */
  window.still = () => { document.adoptedStyleSheets = [...document.adoptedStyleSheets, new CSSStyleSheet()]; document.adoptedStyleSheets.at(-1).replaceSync("*, *::before, *::after { transition: none !important; animation: none !important; } :root { color-scheme: light !important; } body { color: teal; }"); };
  /** The page does not hear the mouse, so that a press only looks like one. */
  window.deaf = () => { for (const type of ["pointerdown", "mousedown", "pointerup", "mouseup", "click"]) addEventListener(type, event => event.stopImmediatePropagation(), true); };
  /** A point of the element that nothing covers. */
  window.spot = e => {
    e.scrollIntoView({ block: "center", behavior: "instant" });
    const r = e.getBoundingClientRect();
    for (const down of [.5, .2, .8, .05, .95]) for (const over of [.5, .1, .9, .02, .98]) { const x = r.x + r.width * over, y = r.y + r.height * down, hit = document.elementFromPoint(x, y); if (hit && e.contains(hit)) return { x, y }; }
    throw Error("Covered: " + e.outerHTML.slice(0, 120));
  };
})(), 0`;

export const tools = ({ send, evaluate, wait, origin, errors }) => {
  const mouse = (type, point, button = "none") => send("Input.dispatchMouseEvent", { type, ...point, button, buttons: { none: 0, left: 1, right: 2 }[type === "mouseReleased" ? "none" : button], clickCount: button === "none" ? 0 : 1 });
  const strike = typist(send), frame = () => evaluate("frame()");
  /** The element in the middle of this one, by a selector in the case, or anywhere with `all`. */
  const point = expression => evaluate(`spot(${expression})`);
  const tap = async key => {
    const [what, ...rest] = key.split(" "), selector = rest.join(" ");
    if (selector) {
      if (what === "press") await evaluate("settle()");
      const to = await point(what === "press" ? `shown(${json(selector)})[0]` : `at.querySelector(${json(selector)})`);
      await evaluate(`window.mouse = ${json(to)}, 0`);
      await mouse("mouseMoved", to);
      if (what !== "over") for (const type of ["mousePressed", "mouseReleased"]) await mouse(type, to, what === "right" ? "right" : "left");
    } else if (key) await strike(key);
    await frame();
  };
  const until = (expected, ms = 2000) => evaluate(`until(() => ${expected}, ${ms})`);
  const open = async path => {
    await evaluate("window.ready = false");
    await mouse("mouseMoved", { x: 1, y: 1 });
    await send("Page.navigate", { url: origin + path });
    await wait(`location.pathname === ${json(path)} && document.readyState === "complete" && window.ready`);
    await evaluate(helpers);
    await evaluate(probe);
    await evaluate("settle()");
  };
  const mode = name => evaluate(`document.documentElement.dataset.buiMode = ${json(name)}, frame()`);
  return { send, evaluate, errors, mouse, point, tap, until, open, mode, frame, drive: { evaluate, tap, until } };
};

/** Asks everything of one family. Gives what went wrong. */
export async function family(session, id, { only } = {}) {
  const { evaluate, errors, mouse, point, tap, until, open, mode, frame, drive } = tools(session), wrong = [], path = `/families/${id}`;
  /** Each part starts on a new page, so none finds what another left behind. */
  let parts = 0;
  const part = async (name, task) => {
    if (only && !name.includes(only)) return;
    parts++;
    try { await open(path); const said = await task(); if (said) wrong.push(`${id}, ${name}: ${said}`); await frame(); } catch (error) { if (!errors.length) wrong.push(`${id}, ${name}: ${error.message.split("\n")[0]}`); }
    if (errors.length) wrong.push(`${id}, ${name}: the console says ${errors.splice(0).map(text => text.split(/\n\s+at /)[0]).join(" | ").slice(0, 3000)}`);
  };
  const go = (variant, steps) => walk(drive, id, variant, steps), at = variant => evaluate(`window.at = document.querySelector('[data-variant-name="${variant}"]'), 0`);
  const same = (expression, value) => evaluate(`JSON.stringify(${expression}) === ${json(json(value))}`);

  await part("root", async () => {
    const [text, ...keys] = roots[id];
    if (keys.length) { const said = await go("Own", [...keys, ...keys.length % 2 ? ["window.given?.isConnected"] : []]); if (said) return said; }
    await evaluate("settle()");
    const said = await evaluate(`(() => {
      const root = window.given;
      if (!root?.isConnected) return "the ref got no element";
      if (!root.classList.contains("own") || getComputedStyle(root).scrollMarginTop !== "7px") return "the page's class does nothing";
      if (!words(root).replaceAll(" ", "").includes(${json(text)}.replaceAll(" ", ""))) return "it does not show the page's content, but " + words(root);
    })()`);
    if (said) return said;
    // Light and dark. Only the line of the design used here has one color for both.
    await evaluate("still()");
    const paint = "look(given)", light = await evaluate(paint);
    await mode("dark");
    if (await evaluate(paint) === light && id !== "separator") return "it looks the same in light and dark";
    await mode("light");
    if (await evaluate(paint) !== light) return "it does not look the same again in light";
    const to = await point("given");
    for (const type of ["mousePressed", "mouseReleased"]) await mouse(type, to, "left");
    if (!await until("noted.root?.length")) return "the page's handler was not called";
  });

  const value = values[id];
  if (value) {
    const { keys, read, from, to, gives } = value, done = name => `JSON.stringify(noted.${name}?.at(-1)) === ${json(json(gives))}`;
    const settled = expected => `JSON.stringify(${read}) === ${json(json(expected))}`;
    await part("own value", async () => {
      await at("Own");
      if (!await same(read, from)) return `starts with ${await evaluate(`JSON.stringify(${read})`)}`;
      return await go("Own", [...keys, `${settled(to)} && ${done("own")}`]);
    });
    await part("given value", () => go("Given", ["click .show", settled(to)]));
    await part("held value", async () => {
      await at("Held");
      if (!await same(read, from)) return `starts with ${await evaluate(`JSON.stringify(${read})`)}`;
      const first = await go("Held", [...keys, `noted.held?.length === 1 && ${done("held")}`]);
      if (first) return first;
      await evaluate("settle()");
      if (!await same(read, from)) return `the app refused the change, and it reads ${await evaluate(`JSON.stringify(${read})`)}`;
      const again = await go("Held", [...value.again ?? keys, `noted.held.length >= 2 && ${done("held")} && ${settled(to)}`]);
      return again && `the second time, ${again}`;
    });
  }
  for (const [variant, ...steps] of rows[id] ?? []) await part(`row ${variant}`, () => go(variant, steps));
  for (const [variant, ...steps] of keyboard[id] ?? []) await part(`keys ${variant}`, () => go(variant, steps));

  for (const state of asked(id)) await part(state, async () => {
    const spec = states[id], pick = by => typeof by === "string" ? by : by[state];
    if (spec.opens) { const [variant, ...keys] = spec.opens, said = await go(variant, [...keys, `popup(${json(spec.on)})`]); if (said) return said; await evaluate("settle()"); }
    const element = (name, text) => spec.opens ? `shown(${json(spec.on)}).find(e => words(e) === ${json(text)})` : `document.querySelector(${json(`[data-variant-name="${name}"] ${pick(spec.on)}`)})`;
    const name = spec.opens?.[0] ?? state;
    await evaluate(`still(), deaf(), window.locked = ${element(state, texts[state])}, window.free = ${element(spec.free && pick(spec.free), texts.free)}, 0`);
    if (!await evaluate("Boolean(locked && free)")) return "the control is not there";
    const said = { Disabled: ":disabled, [aria-disabled=true], [data-disabled]", ReadOnly: "[readonly], [aria-readonly=true], [data-readonly]", Invalid: "[aria-invalid=true], [data-invalid]" }[state];
    if (!await evaluate(`[locked, ...locked.querySelectorAll("*")].some(e => e.matches(${json(said)}))`)) return `nothing says so: ${await evaluate("locked.outerHTML.slice(0, 200)")}`;
    // It looks different as it is, or, for the quiet ones, while the mouse is down.
    const look = async (which, down) => { const to = await point(which); await mouse("mouseMoved", to); if (down) await mouse("mousePressed", to, "left"); await frame(); const seen = await evaluate(`look(${which})`); if (down) { await mouse("mouseMoved", { x: 1, y: 1 }, "left"); await mouse("mouseReleased", { x: 1, y: 1 }, "left"); await frame(); } return seen; };
    await mouse("mouseMoved", { x: 1, y: 1 });
    await frame();
    const differs = await evaluate("look(locked) !== look(free)");
    if (!differs && !quiet[state]?.includes(id)) return "it looks like one without the state";
    if (!differs && await look("locked") !== await look("free")) return "it only looks different under the mouse";
    if (!differs && await look("locked", true) === await look("free", true)) return "it looks like one without the state when pressed";
    if (state === "Invalid" || spec.opens && state === "ReadOnly") return;
    // A click and the keys that change it do nothing.
    await open(path);
    if (spec.opens) { await go(name, [...spec.opens.slice(1), `popup(${json(spec.on)})`]); await evaluate("settle()"); }
    await at(name);
    const before = value && !spec.opens && await evaluate(`JSON.stringify(${value.read})`);
    const to = await point(element(state, texts[state]));
    if (state === "Disabled" || value) for (const type of ["mousePressed", "mouseReleased"]) await mouse(type, to, "left");
    await frame();
    const keys = value?.keys ?? spec.keys;
    if (keys && !spec.opens) {
      await evaluate("at.tabIndex = -1, at.focus(), 0");
      for (const key of keys.filter((_, i) => i % 2 === 0)) { await tap(key); if (key === "Tab" && !await evaluate("at.contains(document.activeElement) || Boolean(document.activeElement.closest('[data-base-ui-portal]'))")) break; }
      await evaluate("settle()");
      await tap("Escape");
    }
    if (await evaluate(`Boolean(noted.${state}?.length)`)) return `it still changes: ${await evaluate(`JSON.stringify(noted.${state})`)}`;
    // One that only looks read-only is the app's to lock.
    if (value && !spec.opens && !(state === "ReadOnly" && await evaluate(`!at.querySelector("[readonly], [aria-readonly=true]")`)) && await evaluate(`JSON.stringify(${value.read})`) !== before) return `it went from ${before} to ${await evaluate(`JSON.stringify(${value.read})`)}`;
  });

  if (placed[id]) await part("placed", async () => {
    const { keys, popup, beside } = placed[id], said = await go("Placed", [...keys, ...keys.length % 2 ? [`popup(${json(popup)})`] : []]);
    if (said) return said;
    await evaluate(`settle().then(() => { still(); window.shownPopup = shown(${json(popup)})[0]; })`);
    if (!await evaluate(`Boolean(shownPopup?.closest(".placed[data-bui-mode=dark]"))`)) return "the popup is not in the container";
    if (beside) {
      const [gap, across] = await evaluate(`(() => { const to = shownPopup.getBoundingClientRect(), from = ${beside === "mouse" ? "{ right: mouse.x, top: mouse.y, bottom: mouse.y }" : `at.querySelector(${json(beside)}).getBoundingClientRect()`}; return [to.left - from.right, to.top < from.bottom + 1 && to.bottom > from.top - 1]; })()`);
      if (Math.abs(gap - 14) > 1.01 || !across) return `it is ${gap}px to the right${across ? "" : ", and not beside it"}`;
    }
    const inside = await evaluate("background(shownPopup)");
    await mode("dark");
    if (await evaluate("background(shownPopup)") !== inside) return "it follows the page's mode, not that of its container";
    // The same popup in the light page has another color.
    await open(path);
    const [, ...ways] = roots[id], own = id === "menubar" || id === "navigation-menu" ? keys : ways, fail = await go("Own", [...own, ...own.length % 2 ? [`popup(${json(popup)})`] : []]);
    if (fail) return fail;
    await evaluate(`still(), window.shownPopup = shown(${json(popup)})[0], 0`);
    if (await evaluate("background(shownPopup)") === inside) return "its container is dark, and it has the color of a light page";
  });
  if (!parts) wrong.push(`${id}: it has no part "${only}"`);
  return wrong;
}

/** The pages of Next.js that are not a client component: written by the server, then working. */
export async function serverPage(session) {
  const { evaluate, errors, open, drive } = tools(session), html = await (await fetch(session.origin + "/")).text(), wrong = [];
  for (const text of ["Walks from the server", "Take water", ">Hills<", "On Sunday."]) if (!html.includes(text)) wrong.push(`server page: the HTML does not have "${text}"`);
  // The page has no part of the kit, so its own scripts say when they run.
  await session.send("Page.navigate", { url: session.origin + "/" });
  await session.wait(`location.pathname === "/" && document.readyState === "complete" && Object.keys(document.querySelector("main button") ?? {}).some(key => key.startsWith("__reactProps"))`);
  await evaluate(helpers);
  await evaluate(probe);
  await evaluate(`document.querySelector("main").dataset.variantName = "Page", 0`);
  const said = await walk(drive, "server page", "Page", ["Tab", `focus("Cards")`, "Tab", `focus("All items")`, "Tab", "focus()", "Tab", `focus("Join")`, "Enter", `focus("Neither")`, "Enter", `!popup("*") && focus("Join")`, "Tab", `focus("Walk")`, "Enter", `active("Lake")`, "ArrowDown", `active("Hills")`, "Enter", `!popup("*") && text() === "Hills"`, "Tab", `focus("When")`, "ArrowRight", `focus("Where")`, "Enter", `at.textContent.includes("At the station.")`]);
  if (said) wrong.push(said);
  if (errors.length) wrong.push(`server page: the console says ${errors.splice(0).join(" | ")}`);
  await open("/families/card");
  return wrong;
}

const sides = ["TopLeft", "TopRight", "BottomRight", "BottomLeft"].map(corner => `border${corner}Radius`), measured = ["height", "backgroundColor", "color", ...sides, ...["Top", "Right", "Bottom", "Left"].map(side => `padding${side}`)];
/** In the examples of a family: its elements with a class of ours, in the page and in the popup that it opens. */
const parts = { button: [".bui-button"], input: [".bui-input"], select: [".bui-select-trigger"], dialog: [".bui-button"], tabs: [".bui-tabs", ".bui-tabs-list", ".bui-tabs-tab", ".bui-tabs-panel"] };
const popups = { select: [".bui-select-popup", ".bui-select-item"], dialog: [".bui-dialog-popup", ".bui-dialog-popup h2", ".bui-dialog-popup button"] };
/**
 * The background, text color, height, radius and padding of the five components of the acceptance, by family, example, mode and element. `show(id, mode)` brings the
 * examples up and gives the selector of the box around them; `widths` are those of the box of each example, which the other side has to have too. The height is the one on the screen: only the studio's page counts borders and padding in for all that it has.
 */
export async function look(session, show) {
  const { evaluate, tap, until, frame } = tools(session), found = {}, widths = {};
  const take = async (key, scope, selectors) => {
    for (const selector of selectors) for (const [i, values] of (await evaluate(`[...document.querySelectorAll(${json(`${scope} ${selector}`)})].filter(e => e.checkVisibility()).map(e => { const style = getComputedStyle(e); return [Math.round(e.getBoundingClientRect().height * 100) / 100 + "px", ...${json(measured.slice(1))}.map(name => style[name])]; })`)).entries()) found[`${key} ${selector} ${i}`] = values;
  };
  for (const id of Object.keys(parts)) for (const mode of ["light", "dark"]) {
    const box = await show(id, mode);
    await evaluate(helpers); await evaluate(probe); await evaluate("still()");
    const names = await evaluate(`[...document.querySelectorAll(${json(`${box} [data-variant-name]`)})].map(e => e.dataset.variantName)`);
    for (const name of names) {
      const at = `${box} [data-variant-name="${name}"] > :last-child`, key = `${id} ${name} ${mode}`;
      widths[`${id} ${name}`] = await evaluate(`document.querySelector(${json(at)}).getBoundingClientRect().width`);
      await take(key, at, parts[id]);
      if (!popups[id] || await evaluate(`document.querySelector(${json(`${at} button`)}).matches(":disabled, [data-disabled], [aria-readonly=true]")`)) continue;
      await evaluate(`document.querySelector(${json(`${at} button`)}).focus(), 0`);
      await tap("Enter");
      if (!await until(`popup(${json(popups[id][0])})`)) throw new Error(`${key}: no popup`);
      await evaluate("settle()");
      await evaluate(`document.activeElement.blur(), frame()`);
      await take(key, "[data-base-ui-portal]", popups[id]);
      await evaluate(`shown(${json(popups[id][0])})[0].focus(), 0`);
      await tap("Escape");
      if (!await until(`!popup("*")`)) throw new Error(`${key}: the popup stays`);
      await evaluate("settle()");
    }
    await frame();
  }
  return { found, widths };
}
/** Where two looks differ, in words. */
export function compare(studio, project) {
  const keys = [...new Set([...Object.keys(studio), ...Object.keys(project)])];
  return keys.flatMap(key => !studio[key] || !project[key] ? [`${key}: only in the ${studio[key] ? "studio" : "project"}`] : measured.flatMap((name, i) => studio[key][i] === project[key][i] ? [] : [`${key}: ${name} is ${project[key][i]}, in the studio ${studio[key][i]}`]));
}
