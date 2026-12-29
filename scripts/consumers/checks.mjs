/*
 * What run.mjs asks of the pages in app/families, by family. The rows are those of scripts/keyboard.mjs: a key, then what it has to lead to. Besides
 * keys there are "click …", "right …" and "over …" with a selector in the case, for the mouse. `noted` holds what the handlers of the page were given.
 */

/** What a family's value reads as, and how a person changes it: the keys, the expression that reads it, before, after, and what the handler gets. `Own` starts with it and keeps it itself; in `Held` the app holds it, refuses the first change and takes the second; `Given` starts with what comes after the change, as its default. */
const open = (popup, ...keys) => ({ keys: keys.length ? keys : ["Tab", "focus()", "Enter"], read: `popup("${popup}")`, from: false, to: true, gives: true });
const typed = (from, to, control = "input") => ({ keys: ["Tab", "focus()", "a"], read: `at.querySelector("${control}").value`, from, to, gives: to });
const names = selector => `[...at.querySelectorAll("${selector}")].map(words).join()`;
export const values = {
  toggle: { keys: ["Tab", "focus()", " "], read: `has("[aria-pressed=true]")`, from: false, to: true, gives: true },
  "toggle-group": { keys: ["Tab", "focus()", "ArrowRight", `focus("Grid")`, " "], read: names("[aria-pressed=true]"), from: "List", to: "Grid", gives: ["grid"], again: ["Tab", `focus("Grid")`, " "] },
  toolbar: { keys: ["Tab", "focus()", "ArrowRight", `focus("Right")`, " "], read: names("[aria-pressed=true]"), from: "Left", to: "Right", gives: ["right"], again: ["Tab", `focus("Right")`, " "] },
  input: typed("Forest", "a"),
  field: typed("Izmir", "a"),
  "input-group": typed("10", "a"),
  textarea: { keys: ["Tab", "focus()", "End", "focus()", "a"], read: `at.querySelector("textarea").value`, from: "Dear", to: "Deara", gives: "Deara" },
  checkbox: { keys: ["Tab", "focus()", " "], read: `has("[aria-checked=true]")`, from: false, to: true, gives: true },
  switch: { keys: ["Tab", "focus()", " "], read: `has("[aria-checked=true]")`, from: false, to: true, gives: true },
  "number-field": { keys: ["Tab", "focus()", "ArrowUp"], read: `at.querySelector("input").value`, from: "4", to: "5", gives: 5 },
  "otp-field": { keys: ["Tab", "focus()", "1"], read: `[...at.querySelectorAll(".bui-otp-field-input")].map(e => e.value).join("")`, from: "", to: "1", gives: "1" },
  "checkbox-group": { keys: ["Tab", `focus("Saturday")`, "Tab", `focus("Sunday")`, " "], read: `at.querySelectorAll("[aria-checked=true]").length`, from: 1, to: 2, gives: ["sat", "sun"] },
  "radio-group": { keys: ["Tab", `focus("Monthly")`, "ArrowDown"], read: `[...at.querySelectorAll("[aria-checked=true]")].map(e => words(e.closest("label"))).join()`, from: "Monthly", to: "Yearly", gives: "yearly", again: ["Tab", "focus()", " "] },
  slider: { keys: ["Tab", "focus()", "ArrowRight"], read: `at.querySelector("input").value`, from: "64", to: "65", gives: 65 },
  select: { keys: ["Tab", "focus()", "Enter", `active("Istanbul")`, "ArrowDown", `active("Ankara")`, "Enter"], read: `words(at.querySelector(".bui-select-trigger"))`, from: "Istanbul", to: "Ankara", gives: "ank" },
  combobox: { keys: ["Tab", "focus()", "c", `active("Cherry")`, "Enter"], read: `popup("*") ? "still open" : at.querySelector("input").value`, from: "", to: "Cherry", gives: "Cherry" },
  autocomplete: { keys: ["Tab", "focus()", "b"], read: `at.querySelector("input").value`, from: "", to: "b", gives: "b" },
  menu: open("[role=menu]"),
  "context-menu": open("[role=menu]", "right :first-child"),
  menubar: open("[role=menu]"),
  dialog: open("[role=dialog]"),
  "alert-dialog": open("[role=alertdialog]"),
  drawer: open("[role=dialog]"),
  popover: open("[role=dialog]"),
  "preview-card": open(".bui-preview-card-popup", "Tab"),
  tooltip: open(".bui-tooltip-popup", "Tab"),
  "navigation-menu": { ...open(".bui-navigation-menu-popup"), gives: "product" },
  tabs: { keys: ["Tab", `focus("General")`, "ArrowRight", `focus("Team")`, "Enter"], read: names("[aria-selected=true]"), from: "General", to: "Team", gives: "team", again: ["Tab", `focus("Team")`, "Enter"] },
  accordion: { keys: ["Tab", "focus()", "Tab", `focus("Will my code change?")`, "Enter"], read: names("[aria-expanded=true]"), from: "What is Base UI?", to: "Will my code change?", gives: ["code"] },
  collapsible: { keys: ["Tab", "focus()", "Enter"], read: `has("[aria-expanded=true]")`, from: false, to: true, gives: true },
  "native-select": { keys: ["Tab", "focus()", "c"], read: `at.querySelector("select").value`, from: "Open", to: "Closed", gives: "Closed" },
};
/** Families whose value and events in the matrix are not a value that they keep, and what stands for them in `rows`. */
export const valueless = {
  button: "a click", form: "what is sent, and errors of the server", fieldset: "the values of its fields", toast: "the app adds and closes them", avatar: "the state of the image", badge: "a click", alert: "a click",
  progress: "the app sets it, a person cannot", meter: "the app sets it, a person cannot", pagination: "a click; the page is the app's", table: "a click; order and selection are the app's",
};

const items = start => ["Items", ...start, " ", `noted.grid?.length === 1 && noted.grid[0] === true && popup("[role=menuitemcheckbox][aria-checked=false]")`, " ", `noted.grid.length === 2 && popup("[role=menuitemcheckbox][aria-checked=true]")`,
  "ArrowDown", `active("By name")`, "ArrowDown", `active("By date")`, " ", `noted.sort?.length === 1 && noted.sort[0] === "date" && words(shown("[role=menuitemradio][aria-checked=true]")[0]) === "By name"`, " ", `words(shown("[role=menuitemradio][aria-checked=true]")[0]) === "By date"`];
/** More that a person does in the pages: handlers other than that of the value, and what the app does with them. */
export const rows = {
  button: [["Own", "Tab", "focus()", "Enter", "noted.own?.length === 1", " ", "noted.own.length === 2", "click button", "noted.own.length === 3"]],
  form: [["Own", "Tab", `focus("Address")`, "x", `value() === "x"`, "Enter", `noted.own?.[0].address === "x" && has("[aria-invalid=true]") && words(at.querySelector(".bui-field-error")) === "x is taken."`]],
  field: [["Options", "Tab", `focus("Small")`, "ArrowDown", `focus("Large") && has("[aria-checked=true]:focus")`], ["Own", "Tab", `focus("City")`, "a", `value() === "a"`, "Tab", `words(at.querySelector(".bui-field-error")) === "Too short."`]],
  fieldset: [["Own", "Tab", `focus("Street")`, "a", `noted.own?.[0] === "a"`]],
  "otp-field": [["Own", "Tab", "focus()", "1", `focus("Row")`, "2", `noted.complete?.[0] === "12"`]],
  slider: [["Own", "Tab", "focus()", "ArrowRight", `noted.committed?.[0] === 65 && at.textContent.includes("65 lux")`], ["Range", "Tab", "focus()", "ArrowRight", "noted.range?.[0] === 49"]],
  select: [["Several", "Tab", "focus()", "Enter", `active("Istanbul")`, "ArrowDown", `active("Ankara")`, "Enter", `noted.several?.[0].join() === "ist,ank" && popup("[role=listbox]")`]],
  combobox: [["Multiple", "Tab", "focus()", "c", `popup("[role=option]")`, "ArrowDown", `active("Cherry")`, "Enter", `noted.several?.[0].join() === "Fig,Cherry" && at.querySelectorAll(".bui-combobox-chip").length === 2`, "click [aria-label='Take out Fig']", `noted.several[1].join() === "Cherry"`]],
  menu: [["Own", "Tab", "focus()", "Enter", `active("Print P")`, "ArrowDown", `active("Move to ›")`, "ArrowRight", `active("Archive")`, "ArrowLeft", `active("Move to ›")`, "ArrowUp", `active("Print P")`, "Enter", `noted.print?.length === 1 && !popup("*")`], items(["Tab", "focus()", "Enter", `active("Lines")`]),
    ["CheckboxItems", "Tab", "focus()", "Enter", `shown("[aria-checked=true]").map(words).join() === "Rulers,By date"`]],
  "context-menu": [items(["right .bui-context-menu-area", `popup("[role=menu]")`, "ArrowDown", `active("Lines")`]), ["Disabled", "right .bui-context-menu-area", `!noted.Disabled && !popup("*")`]],
  menubar: [items(["Tab", "focus()", "Enter", `active("Lines")`]), ["Default", "Tab", `focus("File")`, "Enter", `active("New")`, "Enter", `noted.item?.[0] === "New"`]],
  dialog: [["Default", "Tab", "focus()", "Enter", `focus("Cancel")`, "Tab", `focus("Save")`, "Enter", `noted.saved?.length === 1 && !popup("*")`]],
  "alert-dialog": [["Default", "Tab", "focus()", "Enter", `focus("Keep it")`, "Tab", `focus("Delete")`, "Enter", `noted.deleted?.length === 1 && !popup("*")`]],
  toast: [["Own", "Tab", "focus()", "Enter", `popup(".bui-toast")`, "press .bui-toast-action", `noted.undo?.length === 1`, "press .bui-toast-close", `noted.closed?.[0] === "Archived" && !popup(".bui-toast")`]],
  avatar: [["Own", "", `noted.own?.at(-1) === "loaded" && has("img[alt=Deniz]")`], ["Fallback", "", `at.textContent === "EK" && !has("img")`]],
  progress: [["Own", "", `has("[role=progressbar][aria-valuenow='40'][aria-valuemax='80']") && at.textContent.includes("40 of 80")`, "click button", `has("[aria-valuenow='70']") && at.textContent.includes("70 of 80")`, "click button + button", `has("[role=progressbar][data-indeterminate]:not([aria-valuenow])") && at.textContent.includes("some of 80")`]],
  meter: [["Own", "", `has("[role=meter][aria-valuenow='6'][aria-valuemax='8']")`, "click button", `has("[aria-valuenow='7']") && at.textContent.includes("7 taken")`]],
  "button-group": [["Own", "Tab", `focus("Fewer")`, "Enter", "noted.own?.[0] === -1"]],
  card: [["WithForm", "Tab", "focus()", "Enter", "noted.own?.length === 1"]],
  item: [["Plain", "Tab", "focus()", "Enter", "noted.own?.length === 1"]],
  badge: [["Plain", "Tab", "focus()", "Enter", "noted.own?.length === 1"]],
  alert: [["Plain", "Tab", "focus()", "Enter", "noted.own?.length === 1"]],
  empty: [["Default", "Tab", "focus()", "Enter", "noted.own?.length === 1"]],
  breadcrumb: [["Plain", "Tab", "focus()", "Enter", "noted.own?.length === 1"]],
  pagination: [["Own", "Tab", `focus("Back")`, "Tab", `focus("Next")`, "Enter", `noted.own?.[0] === 2 && words(at.querySelector("[role=status]")) === "2 of 3"`, "Enter", `words(at.querySelector("[role=status]")) === "3 of 3" && at.querySelector("li:last-child button").matches("[aria-disabled=true], :disabled")`]],
  table: [
    ["Sortable", "click .bui-table-sort", `noted.own?.[0] === "asc" && words(at.querySelector("tbody th")) === "Hills"`, "click .bui-table-sort", `noted.own[1] === "desc" && words(at.querySelector("tbody th")) === "Lake"`],
    ["SelectableRows", "click tbody [role=checkbox]", `has("thead [aria-checked=mixed]") && has("tbody tr[data-selected]") && words(at.querySelector("[role=status]")) === "1 picked"`],
  ],
};

/** The part that gets the page's ref, class and `onPointerDown`: `[its text, …the keys that open it]`. Without text it has no children of the page. */
export const roots = {
  button: ["Send it"], toggle: ["Mute"], input: [""], checkbox: [""], switch: [""], "scroll-area": ["Log line 30"], separator: [""], form: ["AddressCheck"], "toggle-group": ["ListGridMap"], toolbar: ["LeftRight"], field: ["CityWhere you live."],
  fieldset: ["DeliveryStreet"], "number-field": ["Seats"], "otp-field": ["/"], "checkbox-group": ["Saturday Sunday"], "radio-group": ["Monthly Yearly"], slider: ["Light64 lux"], tabs: ["GeneralTeamBilling"], accordion: ["Parts without a look."], collapsible: ["More"],
  avatar: [""], progress: ["Copying40 of 80"], meter: ["Seats6 taken"], "button-group": ["2 copies"], "input-group": ["€"], textarea: [""], "native-select": ["OpenClosed"], card: ["Evening walk"], item: ["Three unread"], badge: ["Paid"], kbd: ["⇧Shift"],
  alert: ["We try again."], empty: ["Drop one here."], skeleton: [""], spinner: [""], breadcrumb: ["All walks"], pagination: ["1 of 3"], table: ["Walks near you"], menubar: ["Play"], "navigation-menu": ["ProductPricing"],
  select: ["TurkeyIstanbulAnkaraIzmir", ...values.select.keys.slice(0, 3)], combobox: ["AppleFigCherry", "Tab", "focus()", "ArrowDown"], autocomplete: ["bug", "Tab", "focus()", "b"], "context-menu": ["Open O", ...values["context-menu"].keys], toast: ["ArchivedJust now", "Tab", "focus()", "Enter"],
  menu: ["Print P", "Tab", "focus()", "Enter"], dialog: ["New name", "Tab", "focus()", "Enter"], "alert-dialog": ["Leave the team?", "Tab", "focus()", "Enter"], drawer: ["All pages", "Tab", "focus()", "Enter"], popover: ["All day.", "Tab", "focus()", "Enter"], "preview-card": ["14 km of paths.", "Tab"], tooltip: ["Print now", "Tab"],
};

/** Popups that the page puts into a part of it with the other mode, by `container`. Those with `beside` also ask for the right side at a distance of 14px, from this element, or from the mouse. */
const enter = ["Tab", "focus()", "Enter"];
export const placed = {
  select: { keys: enter, popup: ".bui-select-popup", beside: "button" }, combobox: { keys: ["Tab", "focus()", "ArrowDown"], popup: ".bui-combobox-popup", beside: ".bui-combobox-control" }, autocomplete: { keys: ["Tab", "focus()", "b"], popup: ".bui-autocomplete-popup", beside: "input" },
  menu: { keys: enter, popup: ".bui-menu-popup", beside: "button" }, "context-menu": { keys: ["right .bui-context-menu-area"], popup: ".bui-menu-popup", beside: "mouse" }, menubar: { keys: enter, popup: ".bui-menu-popup", beside: "button" },
  popover: { keys: enter, popup: ".bui-popover-popup", beside: "button" }, "preview-card": { keys: ["Tab"], popup: ".bui-preview-card-popup", beside: "a" }, tooltip: { keys: ["Tab"], popup: ".bui-tooltip-popup", beside: "button" }, "navigation-menu": { keys: enter, popup: ".bui-navigation-menu-popup", beside: "button" },
  dialog: { keys: enter, popup: ".bui-dialog-popup" }, "alert-dialog": { keys: enter, popup: ".bui-alert-dialog-popup" }, drawer: { keys: enter, popup: ".bui-drawer-popup" }, toast: { keys: enter, popup: ".bui-toast" },
};

/** The control that shows a state, in the cases `Disabled`, `ReadOnly` and `Invalid`, and the same control without it: `free`, by the name of the case. In families where all are in one popup, `opens` it, and the controls are told apart by their text. */
export const states = {
  button: { on: "button", free: "Own" }, toggle: { on: "button", free: "Own" }, input: { on: "input", free: "Own" }, checkbox: { on: "[role=checkbox]", free: { Disabled: "Held", ReadOnly: "Checked", Invalid: "Held" } }, switch: { on: "[role=switch]", free: { Disabled: "Held", ReadOnly: "Held", Invalid: "InField" } }, "number-field": { on: { Disabled: ".bui-number-field-group", ReadOnly: ".bui-number-field-button", Invalid: ".bui-number-field-group" }, free: "Plain" },
  "otp-field": { on: ".bui-otp-field-input", free: "Plain" }, "toggle-group": { on: "button:nth-child(2)", free: "Own" }, toolbar: { on: { Disabled: "button", ReadOnly: "input" }, free: { Disabled: "Default", ReadOnly: "Plain" } }, "radio-group": { on: "[role=radio]", free: "Own" }, slider: { on: { Disabled: ".bui-slider-control", Invalid: ".bui-slider-thumb" }, free: { Disabled: "Plain", Invalid: "InField" } },
  select: { on: ".bui-select-trigger", free: "Default" }, combobox: { on: ".bui-combobox-control", free: "Plain" }, autocomplete: { on: "input", free: "Plain" }, menubar: { on: "button", free: "Own" }, "preview-card": { on: "a", free: "Own" }, "navigation-menu": { on: "button", free: "Own" },
  tabs: { on: "[role=tab]:nth-of-type(2)", free: "Own" }, accordion: { on: "[data-index='1'] button", free: "Own" }, collapsible: { on: "button", free: "Own" }, "input-group": { on: ".bui-input-group", free: "Plain" }, textarea: { on: "textarea", free: "Plain" }, "native-select": { on: "select", free: "Plain" },
  item: { on: "button", free: "Plain" }, badge: { on: "button", free: "Plain" }, alert: { on: "button", free: "Plain" }, breadcrumb: { on: "button", free: "Plain" }, pagination: { on: "a", free: "Plain" }, table: { on: "button", free: "Plain" },
  field: { on: "input", free: "Own" }, fieldset: { on: "input", free: "Own", keys: ["Tab", "focus()", "a"] }, "checkbox-group": { on: "[role=checkbox]", free: "Own" },
  menu: { opens: ["Locked", ...enter], on: ".bui-menu-item" }, "alert-dialog": { opens: ["Locked", ...enter], on: ".bui-alert-dialog-confirm" }, toast: { opens: ["Locked", ...enter], on: ".bui-toast-action" },
};
/** Where the CSS has the state only to keep a locked control from looking pressed. Any other state shows without the mouse. */
export const quiet = {
  Disabled: ["toast", "navigation-menu", "preview-card", "badge", "item", "table", "alert", "breadcrumb"],
  ReadOnly: ["button", "toggle", "toggle-group", "menu", "menubar", "toast", "tabs", "navigation-menu", "accordion", "collapsible", "badge", "item", "table", "alert", "pagination", "breadcrumb", "preview-card", "alert-dialog"],
};
/** Popup families have their states in one popup: these texts. */
export const texts = { Disabled: "Off", ReadOnly: "Fixed", free: "Free" };
