/* The component files and what each has to be, for components.test.mjs and server-components.test.mjs. */
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

export const here = fileURLToPath(new URL("./", import.meta.url)), root = fileURLToPath(new URL("../../", import.meta.url));
export const stored = JSON.parse(readFileSync(join(here, "showcases.json"), "utf8"));
/** The whole folder, as sources.ts takes it. */
export const sources = Object.fromEntries(readdirSync(join(here, "components"), { recursive: true }).filter(path => /\.tsx?$/.test(path)).map(path => [path.replaceAll("\\", "/"), readFileSync(join(here, "components", path), "utf8")]));
export const ids = Object.keys(stored), converted = ids.filter(id => `${id}.tsx` in sources);

const open = { defaultOpen: true };
/**
 * The exports of docs/mvp/component-api-matrix.md. `parts` are wrapped: the class, the element, and where needed the part it has to be `inside`, or several, outermost first, each a name, of an element too, or [name, props],
 * the `props` it needs to show, and `native: true` for native markup, whose `className` is text and which has `render` only with `render: true`.
 * `looks` are the props that the part writes as `data-` attributes, each with a value, true for an empty one, or [value, attribute, what it writes] where the attribute has another name or text. A part with a portal says so with `popup`: "portal", or "positioner" when it has that as well, and with `keeps: false` that its portal cannot stay while it is closed.
 * `via` says that a part of a file without the directive is a sibling's client component, as "file#Export". `inside` may name parts of other families too. `bare` are exports of ours without an element, which only the family's own test looks at.
 * `at` finds a part whose element has no class of ours; its class is then "".
 * `state` is a field that a class function gets, "disabled" where it is not said, null for none. `client: false` is for a file that needs no "use client".
 * `same` are other modules' parts, unchanged: a sibling's file, or Base UI's. `alone` uses the family with only the files `add` will install.
 */
export const families = {
  button: { parts: { Button: ["bui-button", "button", { looks: { variant: "soft" } }] }, alone: `import { Button } from "./components/bui/button";\nexport const use = <Button variant="soft" onClick={() => {}}>Save</Button>;` },
  input: { parts: { Input: ["bui-input", "input"] }, alone: `import { Input } from "./components/bui/input";\nexport const use = <label>Name <Input defaultValue="Forest house" /></label>;` },
  field: {
    parts: { Field: ["bui-field", "div"], FieldLabel: ["bui-field-label", "label", { inside: ["Field"] }], FieldDescription: ["bui-field-description", "p", { inside: ["Field"] }], FieldError: ["bui-field-error", "div", { inside: ["Field"], props: { match: true } }] },
    same: { FieldControl: page => page.components.input.Input, FieldItem: page => page.Base.Field.Item },
    alone: `import { Field, FieldControl, FieldDescription, FieldError, FieldItem, FieldLabel } from "./components/bui/field";\nexport const use = <Field><FieldItem><FieldLabel>Name</FieldLabel></FieldItem><FieldControl required /><FieldDescription>Shown to all.</FieldDescription><FieldError match="valueMissing">Enter it.</FieldError></Field>;`,
  },
  checkbox: { parts: { Checkbox: ["bui-checkbox", "span"], CheckboxLabel: ["bui-checkbox-label", "label", { native: true }] }, alone: `import { Checkbox, CheckboxLabel } from "./components/bui/checkbox";\nexport const use = <CheckboxLabel><Checkbox name="digest" defaultChecked /> Weekly digest</CheckboxLabel>;` },
  "native-select": { parts: { NativeSelect: ["bui-input", "select", { render: false }] }, alone: `import { NativeSelect } from "./components/bui/native-select";\nexport const use = <NativeSelect aria-label="Plan" size="small"><option>Free</option></NativeSelect>;` },
  kbd: {
    client: false, parts: { Kbd: ["bui-kbd", "kbd", { native: true, looks: { size: "small", variant: "plain" } }], KbdGroup: ["bui-kbd-group", "kbd", { native: true, render: true }], KbdHidden: ["bui-kbd-hidden", "span", { native: true }] },
    alone: `import { Kbd, KbdGroup, KbdHidden } from "./components/bui/kbd";\nexport const use = <KbdGroup><Kbd><span aria-hidden="true">⌘</span><KbdHidden>Command</KbdHidden></Kbd><Kbd size="small" variant="plain">P</Kbd></KbdGroup>;`,
  },
  spinner: {
    client: false, parts: { Spinner: ["bui-spinner", "span", { native: true, looks: { size: "small", tone: "current" } }], SpinnerStatus: ["bui-spinner-status", "span", { native: true, looks: { orientation: "vertical" } }], SpinnerHidden: ["bui-spinner-hidden", "span", { native: true }] },
    alone: `import { Spinner, SpinnerHidden, SpinnerStatus } from "./components/bui/spinner";\nexport const use = <SpinnerStatus><Spinner size="small" /><SpinnerHidden>Loading</SpinnerHidden></SpinnerStatus>;`,
  },
  dialog: {
    parts: {
      DialogPopup: ["bui-dialog-popup", "div", { inside: [["Dialog", open]], state: "open", popup: "portal" }], DialogTitle: ["bui-dialog-title", "h2", { inside: [["Dialog", open], "DialogPopup"], state: null }],
      DialogDescription: ["bui-dialog-description", "p", { inside: [["Dialog", open], "DialogPopup"], state: null }], DialogActions: ["bui-dialog-actions", "div", { inside: [["Dialog", open], "DialogPopup"], native: true }],
    },
    same: { Dialog: page => page.Base.Dialog.Root, DialogTrigger: page => page.Base.Dialog.Trigger, DialogClose: page => page.Base.Dialog.Close, createDialogHandle: page => page.Base.Dialog.createHandle },
    alone: `import { Dialog, DialogActions, DialogClose, DialogDescription, DialogPopup, DialogTitle, DialogTrigger, createDialogHandle } from "./components/bui/dialog";\nconst handle = createDialogHandle();\nexport const use = <Dialog handle={handle}><DialogTrigger>Delete</DialogTrigger><DialogPopup><DialogTitle>Delete it?</DialogTitle><DialogDescription>For everyone.</DialogDescription><DialogActions><DialogClose>Keep it</DialogClose></DialogActions></DialogPopup></Dialog>;`,
  },
  menu: {
    parts: {
      MenuPopup: ["bui-menu-popup", "div", { inside: [["Menu", open]], state: "open", popup: "positioner" }], MenuSubmenuPopup: ["bui-menu-popup", "div", { inside: [["Menu", open]], state: "open", popup: "positioner" }],
      MenuItem: ["bui-menu-item", "div", { inside: [["Menu", open], "MenuPopup"], props: { closeOnClick: false }, looks: { tone: "danger" } }], MenuLinkItem: ["bui-menu-item", "a", { inside: [["Menu", open], "MenuPopup"], state: "highlighted", looks: { tone: "danger" } }],
      MenuCheckboxItem: ["bui-menu-item", "div", { inside: [["Menu", open], "MenuPopup"], state: "checked" }], MenuRadioItem: ["bui-menu-item", "div", { inside: [["Menu", open], "MenuPopup", "MenuRadioGroup"], props: { value: "a" }, state: "checked" }],
      MenuSubmenuTrigger: ["bui-menu-item", "div", { inside: [["Menu", open], "MenuPopup", "MenuSubmenu"], state: "open" }],
      MenuGroupLabel: ["bui-menu-group-label", "div", { inside: [["Menu", open], "MenuPopup", "MenuGroup"], state: null }], MenuSeparator: ["bui-menu-separator", "div", { inside: [["Menu", open], "MenuPopup"], state: null }],
    },
    same: { Menu: page => page.Base.Menu.Root, MenuTrigger: page => page.Base.Menu.Trigger, MenuGroup: page => page.Base.Menu.Group, MenuRadioGroup: page => page.Base.Menu.RadioGroup, MenuSubmenu: page => page.Base.Menu.SubmenuRoot, createMenuHandle: page => page.Base.Menu.createHandle },
    alone: `import { Menu, MenuCheckboxItem, MenuGroup, MenuGroupLabel, MenuItem, MenuLinkItem, MenuPopup, MenuRadioGroup, MenuRadioItem, MenuSeparator, MenuSubmenu, MenuSubmenuPopup, MenuSubmenuTrigger, MenuTrigger, createMenuHandle } from "./components/bui/menu";\nconst handle = createMenuHandle();\nexport const use = <Menu handle={handle}><MenuTrigger>Edit</MenuTrigger><MenuPopup><MenuGroup><MenuGroupLabel>Page</MenuGroupLabel><MenuItem tone="danger">Delete</MenuItem><MenuLinkItem href="/">Home</MenuLinkItem></MenuGroup><MenuSeparator /><MenuCheckboxItem>Grid</MenuCheckboxItem><MenuRadioGroup><MenuRadioItem value={1}>One</MenuRadioItem></MenuRadioGroup><MenuSubmenu><MenuSubmenuTrigger>More</MenuSubmenuTrigger><MenuSubmenuPopup><MenuItem>Move</MenuItem></MenuSubmenuPopup></MenuSubmenu></MenuPopup></Menu>;`,
  },
  tooltip: {
    parts: { TooltipPopup: ["bui-tooltip-popup", "div", { inside: [["Tooltip", open]], state: "open", popup: "positioner" }] },
    same: { Tooltip: page => page.Base.Tooltip.Root, TooltipProvider: page => page.Base.Tooltip.Provider, TooltipTrigger: page => page.Base.Tooltip.Trigger, createTooltipHandle: page => page.Base.Tooltip.createHandle },
    alone: `import { Tooltip, TooltipPopup, TooltipProvider, TooltipTrigger, createTooltipHandle } from "./components/bui/tooltip";\nconst handle = createTooltipHandle();\nexport const use = <TooltipProvider><Tooltip handle={handle}><TooltipTrigger aria-label="Save">S</TooltipTrigger><TooltipPopup arrow>Save</TooltipPopup></Tooltip></TooltipProvider>;`,
  },
  /* Package d: forms and actions. */
  "button-group": {
    client: false, parts: {
      ButtonGroup: ["bui-button-group", "div", { native: true, looks: { size: "small", orientation: "vertical" } }], ButtonGroupButton: ["bui-button", "button", { via: "button#Button", looks: { iconOnly: [true, "data-icon", ""] } }],
      ButtonGroupDivider: ["bui-button-group-divider", "span", { native: true }], ButtonGroupText: ["bui-button-group-text", "span", { native: true }],
    },
    alone: `import { ButtonGroup, ButtonGroupButton, ButtonGroupDivider, ButtonGroupText } from "./components/bui/button-group";\nexport const use = <ButtonGroup size="small" aria-label="Copies"><ButtonGroupButton variant="outline" iconOnly aria-label="Fewer" onClick={() => {}}>−</ButtonGroupButton><ButtonGroupText>2</ButtonGroupText><ButtonGroupDivider /></ButtonGroup>;`,
  },
  toggle: { parts: { Toggle: ["bui-toggle", "button", { state: "pressed" }] }, alone: `import { Toggle } from "./components/bui/toggle";\nexport const use = <Toggle defaultPressed onPressedChange={(pressed) => !pressed}>Pin</Toggle>;` },
  "toggle-group": {
    parts: { ToggleGroup: ["bui-toggle-group", "div", { state: "multiple" }], ToggleGroupItem: ["bui-toggle-group-item", "button", { inside: ["ToggleGroup"], props: { value: "a" }, state: "pressed" }] },
    alone: `import { ToggleGroup, ToggleGroupItem } from "./components/bui/toggle-group";\nexport const use = <ToggleGroup defaultValue={["list"]} aria-label="View"><ToggleGroupItem value="list">List</ToggleGroupItem><ToggleGroupItem value="map">Map</ToggleGroupItem></ToggleGroup>;`,
  },
  toolbar: {
    parts: {
      Toolbar: ["bui-toolbar", "div"], ToolbarGroup: ["bui-toolbar-group", "div", { inside: ["Toolbar"] }], ToolbarButton: ["bui-toolbar-button", "button", { inside: ["Toolbar"], state: "focusable" }],
      ToolbarLink: ["bui-toolbar-link", "a", { inside: ["Toolbar"], state: null }], ToolbarInput: ["bui-toolbar-input", "input", { inside: ["Toolbar"], state: "focusable" }], ToolbarSeparator: ["bui-toolbar-separator", "div", { inside: ["Toolbar"], state: null }],
      ToolbarToggleGroup: ["bui-toolbar-group", "div", { inside: ["Toolbar"], state: "multiple" }], ToolbarToggle: ["bui-toolbar-button", "button", { inside: ["Toolbar"], state: "pressed" }],
    },
    alone: `import { Toolbar, ToolbarButton, ToolbarGroup, ToolbarInput, ToolbarLink, ToolbarSeparator, ToolbarToggle, ToolbarToggleGroup } from "./components/bui/toolbar";\nexport const use = <Toolbar aria-label="Text"><ToolbarGroup><ToolbarButton>Undo</ToolbarButton></ToolbarGroup><ToolbarSeparator /><ToolbarToggleGroup defaultValue={["left"]}><ToolbarToggle value="left">Left</ToolbarToggle></ToolbarToggleGroup><ToolbarInput aria-label="Page" /><ToolbarLink href="/help">Help</ToolbarLink></Toolbar>;`,
  },
  fieldset: {
    parts: { Fieldset: ["bui-fieldset", "fieldset"], FieldsetLegend: ["bui-fieldset-legend", "div", { inside: ["Fieldset"] }] },
    alone: `import { Fieldset, FieldsetLegend } from "./components/bui/fieldset";\nexport const use = <Fieldset disabled><FieldsetLegend>Address</FieldsetLegend><label>City <input /></label></Fieldset>;`,
  },
  form: { parts: { Form: ["bui-form", "form", { state: null }] }, alone: `import { Form } from "./components/bui/form";\nexport const use = <Form onFormSubmit={(values: { city: string }) => values.city.trim()}><label>City <input name="city" /></label><button>Save</button></Form>;` },
  textarea: {
    parts: {
      Textarea: ["bui-input bui-textarea", "textarea", { render: false, looks: { autosize: [true, "data-autosize", ""], resize: "none" } }], TextareaFooter: ["bui-textarea-footer", "div", { native: true }],
      TextareaCount: ["bui-textarea-count", "p", { inside: ["Field"], looks: { over: [true, "data-over", ""] } }],
    },
    alone: `import { Textarea, TextareaFooter } from "./components/bui/textarea";\nexport const use = <label>Note <Textarea autosize resize="none" maxLength={80} /><TextareaFooter>80 letters</TextareaFooter></label>;`,
  },
  "input-group": {
    client: false, parts: {
      InputGroup: ["bui-input-group", "div", { native: true }], InputGroupAddon: ["bui-input-group-addon", "span", { native: true, looks: { align: "block", variant: "filled" } }],
      InputGroupButton: ["bui-button bui-input-group-button", "button", { via: "button#Button", looks: { iconOnly: [true, "data-icon", ""], end: [true, "class", "bui-button bui-input-group-button bui-input-group-end"] } }],
    },
    same: { InputGroupInput: page => page.components.input.Input },
    alone: `import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from "./components/bui/input-group";\nexport const use = <InputGroup><InputGroupInput aria-label="Search" /><InputGroupAddon align="block"><InputGroupButton end iconOnly variant="ghost" aria-label="Clear">×</InputGroupButton></InputGroupAddon></InputGroup>;`,
  },
};
