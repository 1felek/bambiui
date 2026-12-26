import assert from "node:assert/strict";
import test from "node:test";
import { JSDOM } from "jsdom";
import { included, kebab, list, create } from "./core.ts";

/*
 * In a file of its own, as it needs markup for every component and applies CSS itself.
 *
 * Finds what is drawn on what by applying the catalog's CSS to the markup below, in every combination of the states the CSS names,
 * and compares that with `pairs` in the catalog. Colors and values play no part, only which token each rule reads.
 *
 * `~` is the component's own class. An element with an x holds text, `icon` is an icon in the text color, `mark="background"` an icon
 * drawn with that property, and `none` says why an element is neither. `over` names
 * a neighbor that an element is laid over. <ph> stands for ::placeholder.
 */
const popup = `<div class="~-popup"><p class="~-group-label">x</p><p class="~-item">x</p><i class="~-separator" none="a line"/></div>`;
const ghost = `<button class="bui-button" data-variant="ghost">x</button>`;
const sheet = `<i class="~-backdrop" none="the shade over the page"/><div class="~-popup"><h2 class="~-title">x</h2><p class="~-description">x</p>${ghost}</div>`;
const bar = `<div class="~"><b>x</b><div class="~-track" none="a graphic with its value beside it"><i class="~-indicator"/></div></div>`;
const markup = {
  button: `<button class="~">x</button>`,
  toggle: `<button class="~">x</button>`,
  "toggle-group": `<div class="~"><button class="~-item">x</button></div>`,
  toolbar: `<div class="~"><button class="~-button">x</button><a class="~-link">x</a><input class="~-input">x</input><i class="~-separator" none="a line"/></div>`,
  input: `<input class="~">x<ph>x</ph></input>`,
  field: `<div class="~"><label>x</label><p class="~-description">x</p><p class="~-error">x</p></div>`,
  fieldset: `<fieldset class="~"><legend class="~-legend">x</legend></fieldset>`,
  form: `<form class="~"><div class="bui-field"><label>x</label><p class="bui-field-description">x</p><p class="bui-field-error">x</p></div></form>`,
  "number-field": `<div><label class="~-scrub">x</label><div class="~-group"><button class="~-button">x</button><input class="~-input">x</input></div></div>`,
  "otp-field": `<div><input class="~-input">x</input><i class="~-separator" none="a line"/></div>`,
  checkbox: `<label class="~-label">x<span class="~"><svg icon=""/></span></label>`,
  "checkbox-group": `<div class="~"><label class="bui-checkbox-label">x</label></div>`,
  "radio-group": `<label class="bui-radio-label">x<span class="bui-radio"><i class="bui-radio-indicator" mark="background"/></span></label>`,
  switch: `<label class="~-label">x<span class="~"><i class="~-thumb" mark="background"/></span></label>`,
  slider: `<div class="~"><p class="~-header">x</p><div class="~-control" none="a graphic with its value beside it"><div class="~-track"><i class="~-indicator"/><i class="~-thumb"/></div></div></div>`,
  select: `<div><button class="~-trigger">x</button>${popup}</div>`,
  combobox: `<div><div class="~-control"><span class="~-chip">x<button class="~-chip-remove"><svg icon=""/></button></span><input class="~-input">x<ph>x</ph></input><button class="~-button">x</button></div><button class="~-control">x</button>${popup.replace("</div>", `<input class="~-search">x<ph>x</ph></input><p class="~-empty">x</p></div>`)}</div>`,
  autocomplete: `<div><input class="~-input">x<ph>x</ph></input>${popup.replace("</div>", `<p class="~-empty">x</p></div>`)}</div>`,
  menu: popup.replace("</div>", `<i class="~-arrow" none="the tip of the popup"/></div>`),
  "context-menu": `<div class="~-area">x</div>`,
  menubar: `<div class="~"><button class="~-trigger">x</button></div>`,
  dialog: `<div>${sheet}</div>`,
  "alert-dialog": `<div>${sheet.replace("</div>", `<button class="bui-button ~-confirm">x</button></div>`)}</div>`,
  drawer: `<div>${sheet}</div>`,
  popover: `<div>${sheet.replace("</div>", `<i class="~-arrow" none="the tip of the popup"/></div>`)}</div>`,
  "preview-card": `<div><a class="~-trigger">x</a><div class="~-popup">x<p class="~-description">x</p><i class="~-arrow" none="the tip of the popup"/></div></div>`,
  tooltip: `<div class="~-popup">x<i class="~-arrow" none="the tip of the popup"/></div>`,
  toast: `<div class="~"><p class="~-title">x</p><p class="~-description">x</p><button class="~-action">x</button><button class="~-close">x</button></div>`,
  tabs: `<div class="~"><button class="~-tab">x</button><i class="~-indicator" none="a line under the active tab, whose text changes too"/><div class="~-panel">x</div></div>`,
  "navigation-menu": `<div class="~"><button class="~-trigger">x</button><div class="~-popup"><a class="~-link">x<span class="~-link-description">x</span></a></div></div>`,
  accordion: `<div class="~"><button class="~-trigger">x<span class="~-icon" icon=""/></button><div class="~-panel">x</div></div>`,
  collapsible: `<div class="~"><button class="~-trigger">x<span class="~-icon" icon=""/></button><div class="~-panel">x</div></div>`,
  avatar: `<span class="~">x</span>`,
  progress: bar, meter: bar,
  "scroll-area": `<div class="~">x<i class="~-thumb" none="a scrollbar"/></div>`,
  separator: `<i class="~" none="a line"/>`,
  card: `<div class="~"><div class="~-header"><h3 class="~-title">x</h3><p class="~-description">x</p></div><a class="~-link">x</a>${ghost}<div class="bui-field"><label>x</label></div><div class="~-footer"><p class="~-description">x</p>${ghost}</div></div>`,
  item: `<a class="~"><span class="~-media" data-variant="icon"><svg icon=""/></span><b>x</b><p class="~-description">x</p><p class="~-header">x</p><p class="~-footer">x</p><p class="~-actions">x${ghost}</p></a>`,
  table: `<div><p class="~-bar">x</p><div class="~-box"><table class="~"><caption class="~-caption">x</caption><thead><tr><th>x<button class="~-sort">x<svg class="~-sort-icon" icon=""/></button></th></tr></thead><tbody><tr><td>x</td><td class="~-empty">x</td></tr><tr><td>x<button class="~-icon"><svg icon=""/></button></td><td class="~-detail">x</td><td><i class="~-skeleton" none="a stand-in for text"/></td></tr></tbody><tfoot><tr><td>x</td></tr></tfoot></table></div></div>`,
  badge: `<div><span class="~">x<i class="~-dot" none="a dot in the color of the text beside it"/><button class="~-remove"><svg icon=""/></button></span><a class="~">x</a></div>`,
  kbd: `<div><kbd class="~">x</kbd><div class="bui-tooltip-popup"><kbd class="~" data-variant="plain">x</kbd></div></div>`,
  alert: `<div class="~"><span class="~-icon" icon=""/><b>x</b><p class="~-description">x</p><button class="~-action">x</button><button class="~-close">x</button></div>`,
  empty: `<div class="~"><span class="~-media" data-variant="icon"><svg icon=""/></span><b>x</b><p class="~-description">x</p>${ghost}</div>`,
  skeleton: `<i class="~" none="a stand-in for text"/>`,
  spinner: `<p class="~-status"><i class="~" mark="border-top-color"/>x</p>`,
  breadcrumb: `<nav class="~"><a class="~-link">x</a><button class="~-menu">x</button><span class="~-separator" icon=""/><b class="~-page">x</b></nav>`,
  pagination: `<nav class="~"><a class="~-link">x</a><span class="~-gap">x</span><p class="~-status">x</p><p class="~-size">x</p></nav>`,
  "button-group": `<div class="~"><span class="~-text">x</span><i class="~-divider" none="a line"/></div>`,
  "input-group": `<div class="~"><span class="~-addon">x</span><input class="bui-input">x<ph>x</ph></input>${ghost}</div>`,
  textarea: `<p class="~-count">x</p>`,
  "native-select": `<div class="~"><select class="bui-input">x<option>x</option></select><svg icon="" over="select"/></div>`,
};
/** What the CSS can give but no component shows, with the reason. */
const excluded = {
  checkbox: { "checkedIcon on bg": "the mark is there only when checked, on checkedBg" },
  "radio-group": {
    "checkedDot on bg": "the dot is there only when checked, on checkedBg",
    "color.foreground on checkedBg": "a read-only dot is in a read-only radio, on bg",
    "color.onPrimary on bg": "the pressed dot is there only when checked, on color.primaryActive",
  },
  switch: {
    "color.mutedForeground on track": "a read-only thumb is in a read-only switch, without a fill",
    "color.mutedForeground on trackChecked": "a read-only thumb is in a read-only switch, without a fill",
    "thumb on page": "only a read-only switch has no fill, and its thumb has another color",
  },
  menu: { "danger on itemHighlight over popupBg": "a danger item opens no submenu" },
  "alert-dialog": { "confirmText on button.plainHover over bg": "the confirm button is never a ghost or outline button" },
  table: { "mutedText on selectedBg over bg": "only rows of data are selected, not an empty one" },
};

/** Splits at a separator that is not inside brackets. */
const split = (text, at) => { let depth = 0; const out = [""]; for (const c of text) { if ("([".includes(c)) depth++; if (")]".includes(c)) depth--; if (!depth && at.test(c)) out.push(""); else out[out.length - 1] += c; } return out.map(part => part.trim()).filter(Boolean); };
function specificity(selector) {
  let rest = selector, sum = 0;
  for (let m; (m = /:(is|not|has|where)\(((?:[^()]|\([^()]*\))*)\)/.exec(rest)); rest = rest.replace(m[0], "")) if (m[1] !== "where") sum += Math.max(...split(m[2], /,/).map(specificity));
  return sum + 1000 * (rest.match(/\.[\w-]+|\[[^\]]*\]|:[\w-]+/g)?.length ?? 0) + (rest.replace(/\.[\w-]+|\[[^\]]*\]|:[\w-]+/g, " ").match(/[a-z][\w-]*/g)?.length ?? 0);
}
/** The rules that set a color, in the order of the CSS. States such as :hover become attributes, which markup can have. */
function rulesOf(part) {
  const css = part.css.replace(/\/\*[^]*?\*\//g, "").replace(/@keyframes [\w-]+ \{(?:[^{}]|\{[^{}]*\})*\}/g, "").replace(/@media[^{]*\{((?:[^{}]|\{[^{}]*\})*)\}/g, "$1");
  return [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].flatMap(([, selectors, body]) => {
    const set = {};
    for (const line of split(body, /;/)) {
      const [, name, value] = /^([\w-]+)\s*:\s*([^]+)$/.exec(line);
      if (name === "background" || name === "background-color") set.background = value;
      else if (name === "border" || name === "border-color") set["border-top-color"] = value.split(" ").at(-1);
      else if (["color", "fill", "stroke", "border-top-color"].includes(name) || /^--bui-/.test(name) && !/inset|scale|stack/.test(name)) set[name] = value;
    }
    assert.ok(!set.fill && !set.stroke, `${selectors.trim()}: draw icons with currentColor, so this test sees them`);
    if (!Object.keys(set).length) return [];
    return split(selectors, /,/).map(text => {
      const selector = text.replace("::placeholder", " > ph").replace(/::(before|after)/, " > $1").replace(/:(hover|active|focus|focus-visible|focus-within|disabled|checked)(?![\w-])/g, "[is-$1]");
      return { part: part.id, text, selector, set, weight: specificity(selector) };
    });
  });
}
const none = value => value === undefined || ["none", "transparent", "inherit"].includes(value);
const names = new Map(list.flatMap(({ id, tokens }) => tokens.map(({ key }) => [`--bui-${id}-${kebab(key)}`, [id, key]])));

function derive(id) {
  const { document } = new JSDOM(`<html xmlns="http://www.w3.org/1999/xhtml"><body>${markup[id].replaceAll("~", `bui-${id}`)}</body></html>`, { contentType: "application/xhtml+xml" }).window, { body } = document;
  const rules = included({ ...create(), include: [id] }).flatMap(rulesOf), text = new Set(), icon = new Set(), reached = new Set();
  const name = (value, own = id) => {
    const variable = /^var\((--bui-[\w-]+)\)$/.exec(value)?.[1];
    assert.ok(variable, `${id}: cannot tell what color ${value} is`);
    if (variable.startsWith("--bui-color-")) return "color." + variable.slice(12).replace(/-(\w)/g, (_, c) => c.toUpperCase());
    const [owner, key] = names.get(variable) ?? assert.fail(`${id}: ${variable} is no token`);
    return owner === own ? key : `${owner}.${key}`;
  };
  /** Conditions the CSS puts on an element: a list of values per attribute, with null for its absence. */
  const statesOf = element => {
    const found = new Map();
    for (const { selector } of rules) for (const compound of split(selector, /[\s>+~]/)) {
      let base = compound.replace(/\[[^\]]*\]/g, "");
      for (let before; before !== base;) { before = base; base = base.replace(/:(is|not|where|has)\([\s,*]*\)/g, ""); }
      if (/^:nth|^$/.test(base)) base = `*${base}`;
      if (element.matches(base)) for (const [, attribute, value = ""] of compound.matchAll(/\[([\w-]+)(?:="([^"]*)")?\]/g)) found.set(attribute, (found.get(attribute) ?? new Set([element.getAttribute(attribute)])).add(value));
    }
    return [...found].map(([attribute, values]) => ({ element, attribute, values: element.hasAttribute(attribute) ? [element.getAttribute(attribute)] : [...values] }));
  };
  for (const element of body.querySelectorAll("*")) {
    const shows = element.hasAttribute("icon") || element.hasAttribute("mark") || [...element.childNodes].some(node => node.nodeType === 3 && node.data.trim());
    const chain = [];
    for (let at = element; at !== body; at = at.parentElement) chain.push(at);
    if (element.hasAttribute("over")) chain.splice(1, 0, body.querySelector(element.getAttribute("over")));
    if (!shows && !element.querySelector("*")) assert.ok(element.closest("[none]"), `${id}: <${element.className}> has no text and gives no reason`);
    const states = chain.flatMap(statesOf), count = states.reduce((n, { values }) => n * values.length, 1);
    assert.ok(count <= 25_000, `${id}: ${count} states of <${element.className}>`);
    for (let n = 0; n < count; n++) {
      let rest = n;
      for (const { element: on, attribute, values } of states) { const value = values[rest % values.length]; rest = Math.floor(rest / values.length); if (value === null) on.removeAttribute(attribute); else on.setAttribute(attribute, value); }
      const matched = chain.map(at => rules.filter(({ selector }) => at.matches(selector)).sort((a, b) => a.weight - b.weight));
      matched.flat().forEach(rule => reached.add(rule));
      if (!shows) continue;
      const own = (level, property) => matched[level].findLast(({ set }) => property in set)?.set[property];
      /** Follows what a component's variables stand for, which it sets per tone. */
      const real = (value, level) => {
        const variable = /^var\((--bui-[\w-]+)\)$/.exec(value ?? "")?.[1];
        if (!variable || names.has(variable) || variable.startsWith("--bui-color-")) return value;
        for (let at = level; at < chain.length; at++) if (own(at, variable)) return real(own(at, variable), at);
        assert.fail(`${id}: ${variable} has no value`);
      };
      const setter = (level, property) => matched[level].findLast(({ set }) => property in set)?.part;
      /** The text color, and the component whose rule asks for it. An "inherit" asks for the one further out. */
      const color = from => { let part; for (let at = from; at < chain.length; at++) { const value = own(at, "color"); if (!value) continue; part ??= setter(at, "color"); if (value !== "inherit") return { value: real(value, at), part }; } };
      const mark = element.getAttribute("mark"), { value: front, part: writer } = (mark ? { value: real(own(0, mark), 0), part: setter(0, mark) } : color(0)) ?? {};
      if (front !== undefined && none(front) || mark && !front) continue; // nothing drawn
      const fills = [];
      let behind; // the component whose rule draws the first fill
      for (let at = mark === "background" ? 1 : 0; at < chain.length; at++) {
        const value = real(own(at, "background"), at);
        if (none(value)) continue;
        const fill = name(value);
        behind ??= setter(at, "background");
        if (!fills.includes(fill)) fills.push(fill);
        if (fill.startsWith("color.")) break; // never transparent
      }
      if (!front && !fills.length) continue; // the page's own text on the page
      // Text without a color of its own takes the page's, which is the foreground. On a fill it has to be readable all the same.
      const fore = front ? name(front) : "color.foreground";
      // Another component's own pairs are in its list. Its text counts here only when a rule of this one gives the fill right behind it or the text its color.
      if (/^(?!color\.).+\./.test(fore) && behind !== id && writer !== id) continue;
      (mark || element.hasAttribute("icon") ? icon : text).add(`${fore} on ${fills.join(" over ") || "page"}`);
    }
    states.forEach(({ element: on, attribute, values }) => { if (values[0] === null) on.removeAttribute(attribute); else on.setAttribute(attribute, values[0]); });
  }
  const missed = rules.filter(rule => rule.part === id && !reached.has(rule) && Object.entries(rule.set).some(([property, value]) => property !== "border-top-color" && !none(value))).map(rule => rule.text);
  return { text: [...text], icon: [...icon].filter(pair => !text.has(pair)), missed };
}

for (const { id, pairs = [], icons = [] } of list) test(`contrast pairs: ${id} lists what its CSS draws`, () => {
  assert.ok(markup[id], `${id} needs markup in contrast.test.mjs`);
  const drawn = derive(id), skipped = Object.keys(excluded[id] ?? {});
  assert.deepEqual(drawn.missed, [], `${id}: rules that set a color but match nothing here. Add their part to the markup`);
  assert.deepEqual(skipped.filter(pair => ![...drawn.text, ...drawn.icon].includes(pair)), [], `${id}: excluded, but no longer in the CSS`);
  for (const [name, listed, found] of [["pairs", pairs, drawn.text], ["icons", icons, drawn.icon]]) {
    assert.equal(new Set(listed).size, listed.length, `${id}.${name} names one twice`);
    assert.deepEqual(found.filter(pair => !listed.includes(pair) && !skipped.includes(pair)), [], `${id}: in the CSS, but not in \`${name}\` in catalog.ts, nor excluded here with a reason`);
    assert.deepEqual(listed.filter(pair => !found.includes(pair) || skipped.includes(pair)), [], `${id}: in \`${name}\` in catalog.ts, but no longer in the CSS`);
  }
});

test("contrast pairs: a rule that recolors, or puts a fill behind, what had none is found", () => {
  for (const [id, rule, pair] of [
    ["card", ".bui-card .bui-button:hover { color: var(--bui-button-soft-text); }", "button.softText on button.plainHover over bg"],
    ["card", ".bui-card-footer.bui-card-footer { background: var(--bui-color-danger); }", "button.plainText on color.danger"],
    ["form", ".bui-form { background: var(--bui-color-danger); }", "field.label on color.danger"],
    ["kbd", '.bui-kbd.bui-kbd[data-variant="plain"] { background: var(--bui-kbd-bg); }', "color.foreground on bg"],
  ]) {
    const part = list.find(part => part.id === id), { css } = part;
    part.css += `\n${rule}`;
    try { assert.ok(derive(id).text.includes(pair), `${rule} gives ${pair}`); } finally { part.css = css; }
    assert.ok(!derive(id).text.includes(pair), `${pair} comes from that rule`);
  }
});
