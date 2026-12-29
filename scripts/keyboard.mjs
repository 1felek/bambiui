/* The keys of every interactive family. The browser smoke drives the examples in the studio with them, and scripts/consumers the pages of apps that installed the components. */

/*
 * The keyboard pattern of every interactive family: the variant, then a key and what it has to lead to, in turn. The keys are real, and the
 * first Tab enters the variant from its start. A family with a Tab stop and no row fails, and so does a row whose family has none.
 *
 * What to expect: `focus("Bold")` is on the control with this name, `active("Fig")` is the highlighted option while focus may be elsewhere,
 * `has(".x")` finds something in the variant, `popup(".x")` finds it in an open popup, and `value()` is what the focused control holds.
 * An arrow key that moves focus or the highlight also has to move it the way it points.
 */
export const keyboard = {
  button: [["Default", "Tab", `focus("Save changes")`], ["FocusableWhenDisabled", "Tab", `focus("Saving") && has("[aria-disabled=true]")`], ["RenderedAsDiv", "Tab", `focus("Custom element") && has("[role=button]")`]],
  toggle: [["Default", "Tab", `focus("Pin") && !has("[data-pressed]")`, " ", `has("[aria-pressed=true]")`, "Enter", `has("[aria-pressed=false]")`]],
  "toggle-group": [
    ["Default", "Tab", `focus("List")`, "ArrowRight", `focus("Grid") && !has("[data-pressed]:focus")`, " ", `has("[aria-pressed=true]:focus")`, "End", `focus("Map")`, "Home", `focus("List")`],
    ["Vertical", "Tab", `focus("List")`, "ArrowDown", `focus("Grid")`, "ArrowUp", `focus("List")`],
  ],
  toolbar: [
    ["Default", "Tab", `focus("Bold")`, "ArrowRight", `focus("Italic")`, "ArrowRight", `focus("Quote")`, "ArrowLeft", `focus("Italic")`],
    ["Vertical", "Tab", `focus("Bold")`, "ArrowDown", `focus("Italic")`, "ArrowDown", `focus("Quote")`],
    ["WithLink", "Tab", `focus("Share")`, "ArrowRight", `focus("Edited today")`],
    ["WithInput", "Tab", `focus("Go to")`, "ArrowRight", `focus("Page number")`],
    ["WithToggleGroup", "Tab", `focus("Left")`, "ArrowRight", `focus("Center")`, " ", `has("[aria-pressed=true]:focus")`],
  ],
  input: [["Default", "Tab", `focus("Search projects")`, "a", `value() === "a"`], ["ReadOnly", "Tab", `focus("Invoice")`, "a", `value() === "INV-0042"`]],
  field: [["Required", "Tab", `focus("Company") && !has(".bui-field-error")`, "a", `value() === "a"`, "Backspace", `value() === ""`, "Tab", `has("[aria-invalid=true]") && has(".bui-field-error")`]],
  fieldset: [["Default", "Tab", `focus("Company")`, "Tab", `focus("Tax ID")`]],
  form: [["Default", "Tab", `focus("Website")`, "Enter", `has(".bui-field-error") && has("[aria-invalid=true]:focus")`, "Tab", `focus("Submit")`]],
  "number-field": [
    ["Default", "Tab", `focus("Quantity")`, "ArrowUp", `value() === "5"`, "ArrowDown", `value() === "4"`],
    ["MinAndMax", "Tab", `focus("Quantity")`, "End", `value() === "5"`, "ArrowUp", `value() === "5"`, "Home", `value() === "0"`],
  ],
  "otp-field": [["FourDigits", "Tab", `focus("Verification code")`, "1", `focus("Character 2 of 4")`, "2", `focus("Character 3 of 4")`, "ArrowLeft", `focus("Character 2 of 4") && value() === "2"`, "Backspace", `!has(".bui-otp-field-input:nth-of-type(3)[value='2']")`]],
  checkbox: [["Unchecked", "Tab", `focus()`, " ", `has("[aria-checked=true]:focus")`, " ", `has("[aria-checked=false]:focus")`], ["ReadOnly", "Tab", `focus()`, " ", `has("[aria-checked=true]:focus")`]],
  "checkbox-group": [["Default", "Tab", `focus("All permissions") && has("[aria-checked=mixed]:focus")`, " ", `has("[aria-checked=true]:focus") && !has("[aria-checked=false]")`, "Tab", `focus("read")`, " ", `has("[aria-checked=mixed]")`]],
  "radio-group": [
    ["Default", "Tab", `focus("Monthly")`, "ArrowDown", `focus("Yearly") && has("[aria-checked=true]:focus")`, "ArrowUp", `focus("Monthly") && has("[aria-checked=true]:focus")`],
    ["Horizontal", "Tab", `focus("Monthly")`, "ArrowRight", `focus("Yearly") && has("[aria-checked=true]:focus")`],
    ["NothingSelected", "Tab", `focus("Monthly") && !has("[aria-checked=true]")`, " ", `has("[aria-checked=true]:focus")`],
  ],
  switch: [["Off", "Tab", `focus()`, " ", `has("[aria-checked=true]:focus")`, "Enter", `has("[aria-checked=false]:focus")`]],
  slider: [
    ["Default", "Tab", `focus("Volume") && value() === "64"`, "ArrowRight", `value() === "65"`, "ArrowLeft", `value() === "64"`, "Home", `value() === "0"`, "End", `value() === "100"`],
    ["Range", "Tab", `focus("Lowest price")`, "Tab", `focus("Highest price")`, "ArrowLeft", `value() === "69"`],
    ["Vertical", "Tab", `focus("Volume")`, "ArrowUp", `value() === "61"`],
  ],
  select: [["Default", "Tab", `focus("City")`, "Enter", `active("Istanbul")`, "ArrowDown", `active("Ankara")`, "Enter", `!popup("*") && focus("City") && text() === "Ankara"`, "ArrowDown", `active("Ankara")`, "Escape", `!popup("*") && focus("City")`]],
  combobox: [
    ["Default", "Tab", `focus("Fruit") && value() === "Fig"`, "ArrowDown", `popup("[role=listbox]")`, "ArrowDown", `active()`, "Escape", `!popup("*") && focus("Fruit")`],
    ["Grouped", "Tab", `focus("Fruit")`, "z", `popup(".bui-combobox-empty")`],
    ["AutoHighlight", "Tab", `focus("Fruit")`, "c", `active("Cherry")`, "Enter", `!popup("*") && value() === "Cherry"`],
    ["Multiple", "Tab", `focus("Fruits")`, "ArrowLeft", `focus("Fig")`, "Backspace", `!has(".bui-combobox-chip") && focus("Fruits")`],
    ["SearchInsidePopup", "Tab", `focus("Fruit")`, "Enter", `focus("Search fruit")`, "Escape", `!popup("*") && focus("Fruit")`],
  ],
  autocomplete: [["Default", "Tab", `focus("Search tags")`, "b", `popup("[role=listbox]")`, "ArrowDown", `active("accessibility")`, "Enter", `!popup("*") && value() === "accessibility"`], ["InlineCompletion", "Tab", `focus("Search tags")`, "d", `popup("[role=listbox]")`, "ArrowDown", `active("design") && value() === "design"`, "Escape", `!popup("*")`], ["Default", "Tab", `focus("Search tags")`, "z", `popup(".bui-autocomplete-empty")`]],
  menu: [
    ["Default", "Tab", `focus("Actions")`, "Enter", `active("Rename")`, "ArrowDown", `active("Duplicate")`, "End", `active("Delete")`, "Home", `active("Rename")`, "Escape", `!popup("*") && focus("Actions")`, "ArrowDown", `active("Rename")`, "Enter", `!popup("*") && focus("Actions")`],
    ["CheckboxItems", "Tab", `focus("Actions")`, "Enter", `active("Rulers")`, "ArrowDown", `active("Grid")`, " ", `popup("[aria-checked=true][data-highlighted]")`, "Escape", `!popup("*")`],
  ],
  "context-menu": [["Default", "Tab", `focus("Actions")`, "Enter", `active("Copy")`, "ArrowDown", `active("Paste")`, "Escape", `!popup("*") && focus("Actions")`]],
  menubar: [
    ["Default", "Tab", `focus("File")`, "ArrowRight", `focus("Edit")`, "Enter", `active("Undo")`, "ArrowDown", `active("Redo")`, "ArrowRight", `popup("[role=menu]") && shown("[role=menuitem]").some(e => words(e) === "Zoom in")`, "Escape", `!popup("*") && focus("View")`],
    ["Vertical", "Tab", `focus("File")`, "ArrowDown", `focus("Edit")`],
  ],
  dialog: [["Default", "Tab", `focus("Open dialog")`, "Enter", `focus("Cancel")`, "Tab", `focus("Save")`, "Tab", `focus("Cancel")`, "Shift+Tab", `focus("Save")`, "Escape", `!popup("*") && focus("Open dialog")`]],
  "alert-dialog": [["Default", "Tab", `focus("Delete project")`, "Enter", `focus("Keep it")`, "Tab", `focus("Delete")`, "Tab", `focus("Keep it")`, "Enter", `!popup("*") && focus("Delete project")`]],
  drawer: [["Default", "Tab", `focus("From the right")`, "Enter", `document.activeElement.matches("[role=dialog]")`, "Tab", `focus("Done")`, "Tab", `focus("Done")`, "Escape", `!popup("*") && focus("From the right")`]],
  popover: [["WithCloseButton", "Tab", `focus("Close button")`, "Enter", `focus("Got it")`, "Enter", `!popup("*") && focus("Close button")`, " ", `focus("Got it")`, "Escape", `!popup("*") && focus("Close button")`]],
  "preview-card": [["Default", "Tab", `focus("Base UI") && popup(".bui-preview-card-popup")`, "Escape", `!popup("*") && focus("Base UI")`]],
  tooltip: [["Default", "Tab", `focus("Hover me") && popup(".bui-tooltip-popup")`, "Escape", `!popup("*") && focus("Hover me")`]],
  toast: [["StaysUntilClosed", "Tab", `focus()`, "Enter", `popup(".bui-toast")`, "F6", `document.activeElement.closest(".bui-toast-viewport")`, "Tab", `document.activeElement.closest(".bui-toast")`, "Escape", `!popup(".bui-toast") && at.contains(document.activeElement)`]],
  tabs: [
    ["Default", "Tab", `focus("General")`, "ArrowRight", `focus("Team") && !has("[aria-selected=true]:focus")`, "Enter", `has("[aria-selected=true]:focus")`, "End", `focus("Billing")`, "Tab", `focus("Members and their roles.")`],
    ["Vertical", "Tab", `focus("General")`, "ArrowDown", `focus("Team")`], ["ActivateOnFocus", "Tab", `focus("General")`, "ArrowRight", `focus("Team") && has("[aria-selected=true]:focus")`],
  ],
  "navigation-menu": [
    ["Default", "Tab", `focus("Product")`, "ArrowRight", `focus("Pricing")`, "ArrowLeft", `focus("Product")`, "Enter", `popup(".bui-navigation-menu-popup")`, "Tab", `document.activeElement.matches("[href='#tokens']")`, "Escape", `!popup("*") && focus("Product")`],
    ["Vertical", "Tab", `focus("Product")`, "ArrowDown", `focus("Pricing")`, "ArrowUp", `focus("Product")`],
  ],
  accordion: [["Default", "Tab", `focus("What is Base UI?") && has("[aria-expanded=true]:focus")`, "Tab", `focus("Will my code change?")`, "Enter", `has("[aria-expanded=true]:focus")`, " ", `has("[aria-expanded=false]:focus")`]],
  collapsible: [["Closed", "Tab", `focus("Recovery keys") && has("[aria-expanded=false]")`, "Enter", `has("[aria-expanded=true]:focus") && has(".bui-collapsible-content")`, " ", `has("[aria-expanded=false]:focus")`]],
  "scroll-area": [["Default", "Tab", `focus() && document.activeElement.scrollTop === 0`, "ArrowDown", `document.activeElement.scrollTop > 0`]],
  card: [["LinkCard", "Tab", `document.activeElement.matches("a.bui-card-link")`], ["WithForm", "Tab", `document.activeElement.matches("input")`, "Tab", `document.activeElement.matches("button")`]],
  item: [["LinkItem", "Tab", `document.activeElement.matches("a.bui-item")`], ["WithMenu", "Tab", `focus()`, "Enter", `active()`, "Escape", `!popup("*") && at.contains(document.activeElement)`]],
  table: [
    ["Sortable", "Tab", `document.activeElement.matches("[role=region]")`, "Tab", `document.activeElement.matches(".bui-table-sort")`, "Enter", `document.activeElement.closest("[aria-sort=ascending]")`, "Enter", `document.activeElement.closest("[aria-sort=descending]")`],
    ["SelectableRows", "Tab", `focus()`, "Tab", `focus()`, " ", `document.activeElement.matches("[aria-checked=true]") && !has("[aria-checked=false]")`],
    ["ExpandableRows", "Tab", `focus()`, "Tab", `has("[aria-expanded=false]:focus")`, "Enter", `has("[aria-expanded=true]:focus")`],
  ],
  badge: [["Removable", "Tab", `document.activeElement.matches(".bui-badge-remove")`, "Enter", `document.querySelectorAll('[data-variant-name="Removable"] .bui-badge-remove').length === 2 && document.activeElement !== document.body`]],
  kbd: [["InTooltip", "Tab", `focus() && popup(".bui-tooltip-popup .bui-kbd")`, "Escape", `!popup("*")`]],
  alert: [["Dismissible", "Tab", `focus("Dismiss")`, "Enter", `!has(".bui-alert") && document.activeElement !== document.body`]],
  empty: [["Default", "Tab", `focus()`, "Tab", `focus()`]],
  spinner: [["InButton", "Tab", `focus()`]],
  breadcrumb: [["Default", "Tab", `focus("Projects")`, "Tab", `focus("Forest house")`], ["Collapsed", "Tab", `focus("Home")`, "Tab", `focus("Show hidden pages")`, "Enter", `active("Clients")`, "ArrowDown", `active("Forest Ltd")`, "Escape", `!popup("*") && focus("Show hidden pages")`]],
  pagination: [["Default", "Tab", `focus("Previous page")`, "Tab", `focus("Page 1")`]],
  "button-group": [["Default", "Tab", `focus("Reply")`, "Tab", `focus("Forward")`], ["SplitButton", "Tab", `focus("Save")`, "Tab", `focus()`, "Enter", `active()`, "Escape", `!popup("*") && at.contains(document.activeElement)`]],
  "input-group": [["Clearable", "Tab", `focus("Filter projects")`, "Tab", `focus("Clear")`, "Enter", `focus("Filter projects") && value() === ""`], ["ShowPassword", "Tab", `document.activeElement.matches("[type=password]")`, "Tab", `focus()`, " ", `has("input[type=text]")`]],
  textarea: [["Default", "Tab", `focus("Note")`, "a", `value() === "a"`, "Enter", `value() === "a\\n"`]],
  "native-select": [["Multiple", "Tab", `focus("Topics")`, "End", `document.activeElement.selectedOptions.length === 1 && document.activeElement.options[document.activeElement.options.length - 1].selected`]],
};

/** Runs in the page: what the rows ask of it. */
export const helpers = `(() => {
  const words = e => (e?.textContent ?? "").replace(/\\s+/g, " ").trim(), live = e => e.closest("[data-variant-name], [data-base-ui-portal]") || e.matches(":root, [data-bui-mode]");
  /** Good enough to tell the controls of an example apart. The names themselves are read from Chrome's accessibility tree. */
  const name = e => { const by = e.getAttribute("aria-labelledby")?.split(" ").map(id => words(document.getElementById(id))).join(" "); return by || e.getAttribute("aria-label") || (e.labels?.length ? words(e.labels[0]) : e.closest("label") && !e.matches("button") ? words(e.closest("label")) : words(e)); };
  const shown = selector => [...document.querySelectorAll("[data-base-ui-portal] " + selector)].filter(e => e.checkVisibility() && !e.matches("[data-ending-style], [data-closed]") && !e.closest("[data-ending-style], [data-closed]"));
  Object.assign(window, { live, shown, words,
    focus: wanted => { const e = document.activeElement; return e !== document.body && live(e) && (wanted === undefined || name(e) === wanted || words(e) === wanted); },
    active: wanted => { const e = shown("[role][data-highlighted]").at(-1); return Boolean(e) && (wanted === undefined || words(e) === wanted); },
    has: selector => Boolean(at.querySelector(selector)),
    popup: selector => (selector === "*" ? shown("[class*='-popup']").length : shown(selector).length) > 0,
    value: () => document.activeElement.value, text: () => words(document.activeElement),
    /** Where the keyboard is: the highlighted option, or else the focus. */
    place: () => { const e = shown("[role][data-highlighted]").at(-1) ?? document.activeElement, r = e.getBoundingClientRect(); return { e, in: e.closest("[role=menu], [role=listbox], [data-variant-name]"), x: r.x + r.width / 2, y: r.y + r.height / 2, left: r.left, right: r.right, top: r.top, bottom: r.bottom }; },
  });
  window.until = (test, ms = 2000) => new Promise(done => { const end = performance.now() + ms, look = () => { let ok = false; try { ok = Boolean(test()); } catch {} if (ok || performance.now() > end) done(ok); else requestAnimationFrame(look); }; look(); });
})(), 0`;

const codes = { Tab: 9, Enter: 13, Escape: 27, End: 35, Home: 36, ArrowLeft: 37, ArrowUp: 38, ArrowRight: 39, ArrowDown: 40, Backspace: 8, Shift: 16, F6: 117, F10: 121, " ": 32 };
/** Presses real keys. "Shift+Tab" holds Shift down. */
export const typist = send => async name => {
  const shift = name.startsWith("Shift+"), key = shift ? name.slice(6) : name, text = key === "Enter" ? "\r" : key.length === 1 ? key : undefined;
  for (const type of ["keyDown", "keyUp"]) await send("Input.dispatchKeyEvent", { type, key, code: key === " " ? "Space" : /^[a-z]$/i.test(key) ? `Key${key.toUpperCase()}` : key, windowsVirtualKeyCode: codes[key] ?? key.toUpperCase().charCodeAt(0), modifiers: shift ? 8 : 0, ...(type === "keyDown" && text && { text }) });
};

/** Presses the keys of one row, from before the variant's first control. Gives what went wrong, or nothing. */
export async function walk({ evaluate, tap, until }, id, variant, steps) {
  // The box around the variant takes the focus first, so Tab goes to its first control.
  await evaluate(`window.at = document.querySelector('[data-variant-name="${variant}"]'); at.scrollIntoView({ block: "center", behavior: "instant" }); at.tabIndex = -1; at.focus({ preventScroll: true })`);
  for (let i = 0; i < steps.length; i += 2) {
    const [key, expected] = [steps[i], steps[i + 1]], label = `${id} ${variant}: ${steps.filter((_, n) => n % 2 === 0 && n <= i).map(key => key === " " ? "Space" : key).join(", ")}`;
    await evaluate("window.from = place(), 0");
    await tap(key);
    if (!await until(expected)) return `${label}: expected ${expected}, focus is on ${await evaluate(`document.activeElement.outerHTML.slice(0, 160)`)}, shown ${await evaluate(`JSON.stringify([shown("[data-highlighted]").map(words), words(at)])`)}`;
    const wrong = /^Arrow/.test(key) && await evaluate(`(() => { const to = place(); if (to.e === from.e || from.e.contains(to.e) || !to.in || to.in !== from.in) return ""; const ok = { ArrowDown: to.top >= from.bottom - 1, ArrowUp: to.bottom <= from.top + 1, ArrowRight: to.left >= from.right - 1, ArrowLeft: to.right <= from.left + 1 }.${key}; return ok ? "" : words(from.e) + " to " + words(to.e) + ", which is " + Math.round(to.x - from.x) + "px across and " + Math.round(to.y - from.y) + "px down"; })()`);
    if (wrong) return `${label}: goes from ${wrong}`;
  }
}
