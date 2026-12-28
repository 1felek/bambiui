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
  /* package c2 */
  select: {
    parts: {
      SelectTrigger: ["bui-select-trigger", "button", { inside: ["Select"] }], SelectPopup: ["bui-select-popup", "div", { inside: [["Select", { open: true }]], state: "open", popup: "positioner", keeps: false }],
      SelectItem: ["bui-select-item", "div", { inside: [["Select", { open: true }], "SelectPopup"], props: { value: "a" }, state: "selected" }],
      SelectGroupLabel: ["bui-select-group-label", "div", { inside: [["Select", { open: true }], "SelectPopup", "SelectGroup"], state: null }], SelectSeparator: ["bui-select-separator", "div", { inside: [["Select", { open: true }], "SelectPopup"], state: null }],
    },
    same: { Select: page => page.Base.Select.Root, SelectValue: page => page.Base.Select.Value, SelectGroup: page => page.Base.Select.Group },
    alone: `import { Select, SelectGroup, SelectGroupLabel, SelectItem, SelectPopup, SelectSeparator, SelectTrigger, SelectValue } from "./components/bui/select";\nexport const use = <Select items={{ free: "Free", team: "Team" }} name="plan" onValueChange={plan => plan?.trim()} defaultValue="free"><SelectTrigger aria-label="Plan"><SelectValue placeholder="Choose" /></SelectTrigger><SelectPopup aria-label="Plans" align="end"><SelectGroup><SelectGroupLabel>Plans</SelectGroupLabel><SelectItem value="free">Free</SelectItem></SelectGroup><SelectSeparator /><SelectItem value="team" indicator="on">Team</SelectItem></SelectPopup></Select>;`,
  },
  combobox: {
    parts: {
      ComboboxInputGroup: ["bui-combobox-control", "div", { inside: ["Combobox"] }], ComboboxInput: ["bui-combobox-input", "input", { inside: ["Combobox", "ComboboxInputGroup"] }],
      ComboboxClear: ["bui-combobox-button", "button", { inside: [["Combobox", { value: "a" }], "ComboboxInputGroup"], state: "visible" }], ComboboxTrigger: ["bui-combobox-button", "button", { inside: ["Combobox", "ComboboxInputGroup"] }],
      ComboboxValueTrigger: ["bui-combobox-control", "button", { inside: ["Combobox"] }], ComboboxSearch: ["bui-combobox-search", "input", { inside: [["Combobox", { open: true }], "ComboboxPopup"] }],
      ComboboxPopup: ["bui-combobox-popup", "div", { inside: [["Combobox", { open: true }]], state: "open", popup: "positioner" }], ComboboxEmpty: ["", "div", { at: "[role=status]", inside: [["Combobox", { open: true }], "ComboboxPopup"], state: null }],
      ComboboxItem: ["bui-combobox-item", "div", { inside: [["Combobox", { open: true }], "ComboboxPopup", "ComboboxList"], props: { value: "a" }, state: "selected" }],
      ComboboxGroupLabel: ["bui-combobox-group-label", "div", { inside: [["Combobox", { open: true }], "ComboboxPopup", "ComboboxList", "ComboboxGroup"], state: null }], ComboboxSeparator: ["bui-combobox-separator", "div", { inside: [["Combobox", { open: true }], "ComboboxPopup"], state: null }],
      ComboboxChips: ["bui-combobox-chips", "div", { inside: [["Combobox", { multiple: true, value: ["a"] }], "ComboboxInputGroup"], state: null }], ComboboxChip: ["bui-combobox-chip", "div", { inside: [["Combobox", { multiple: true, value: ["a"] }], "ComboboxInputGroup", "ComboboxChips"] }],
      ComboboxChipRemove: ["bui-combobox-chip-remove", "button", { inside: [["Combobox", { multiple: true, value: ["a"] }], "ComboboxInputGroup", "ComboboxChips", "ComboboxChip"], props: { "aria-label": "Remove a" } }],
    },
    same: { Combobox: page => page.Base.Combobox.Root, ComboboxValue: page => page.Base.Combobox.Value, ComboboxList: page => page.Base.Combobox.List, ComboboxGroup: page => page.Base.Combobox.Group, ComboboxCollection: page => page.Base.Combobox.Collection, useComboboxFilter: page => page.Base.Combobox.useFilter },
    alone: `import { Combobox, ComboboxChip, ComboboxChipRemove, ComboboxChips, ComboboxClear, ComboboxCollection, ComboboxEmpty, ComboboxGroup, ComboboxGroupLabel, ComboboxInput, ComboboxInputGroup, ComboboxItem, ComboboxList, ComboboxPopup, ComboboxSearch, ComboboxSeparator, ComboboxTrigger, ComboboxValue, ComboboxValueTrigger, useComboboxFilter } from "./components/bui/combobox";\nexport function Use() {\n  const { contains } = useComboboxFilter({ sensitivity: "base" });\n  return <><Combobox items={["Fig", "Pear"]} filter={(fruit, query) => contains(fruit, query)} multiple defaultValue={["Fig"]} onValueChange={fruits => fruits.map(fruit => fruit.trim())}><ComboboxInputGroup><ComboboxChips aria-label="Chosen"><ComboboxValue>{(fruits: string[]) => fruits.map(fruit => <ComboboxChip key={fruit}>{fruit}<ComboboxChipRemove aria-label={"Remove " + fruit} /></ComboboxChip>)}</ComboboxValue><ComboboxInput aria-label="Fruits" /></ComboboxChips><ComboboxClear /><ComboboxTrigger /></ComboboxInputGroup><ComboboxPopup><ComboboxEmpty>None.</ComboboxEmpty><ComboboxList>{(fruit: string) => <ComboboxItem key={fruit} value={fruit}>{fruit}</ComboboxItem>}</ComboboxList></ComboboxPopup></Combobox><Combobox><ComboboxValueTrigger aria-label="Fruit" /><ComboboxPopup aria-label="Fruit"><ComboboxSearch aria-label="Search" /><ComboboxList><ComboboxGroup items={["Fig"]}><ComboboxGroupLabel>Soft</ComboboxGroupLabel><ComboboxCollection>{(fruit: string) => <ComboboxItem value={fruit}>{fruit}</ComboboxItem>}</ComboboxCollection></ComboboxGroup><ComboboxSeparator /></ComboboxList></ComboboxPopup></Combobox></>;\n}`,
  },
  tabs: {
    parts: {
      Tabs: ["bui-tabs", "div", { state: null }], TabsList: ["bui-tabs-list", "div", { inside: ["Tabs"], state: null }], TabsTab: ["bui-tabs-tab", "button", { inside: [["Tabs", { defaultValue: "a" }], "TabsList"], props: { value: "a" }, state: "active" }],
      TabsPanel: ["bui-tabs-panel", "div", { inside: [["Tabs", { defaultValue: "a" }]], props: { value: "a" }, state: "hidden" }],
    },
    alone: `import { Tabs, TabsList, TabsPanel, TabsTab } from "./components/bui/tabs";\nexport const use = <Tabs defaultValue="a" orientation="vertical"><TabsList aria-label="Account" activateOnFocus><TabsTab value="a">Profile</TabsTab><TabsTab value="b" disabled>Billing</TabsTab></TabsList><TabsPanel value="a">One</TabsPanel><TabsPanel value="b" keepMounted>Two</TabsPanel></Tabs>;`,
  },
  table: {
    client: false,
    parts: {
      Table: ["bui-table", "table", { native: true, props: { caption: "Orders", box: { id: "own" } }, looks: { striped: true, density: "compact", lines: "both", sticky: "header" } }], TableLayout: ["bui-table-layout", "div", { native: true }], TableBar: ["bui-table-bar", "div", { native: true }],
      TableStatus: ["bui-table-status", "span", { native: true }], TableHidden: ["bui-table-hidden", "span", { native: true }], TableSkeleton: ["bui-table-skeleton", "span", { native: true }],
      TableEmpty: ["bui-table-empty", "td", { native: true, inside: [["Table", { caption: "Orders" }], "tbody", "tr"] }], TableDetail: ["bui-table-detail", "td", { native: true, inside: [["Table", { caption: "Orders" }], "tbody", "tr"] }], TableSort: ["bui-table-sort", "button", { native: true, looks: { sorted: "asc" } }], TableIconButton: ["bui-table-icon", "button", { native: true, props: { "aria-label": "Details" } }],
    },
    alone: `import { Table, TableBar, TableDetail, TableEmpty, TableHidden, TableIconButton, TableLayout, TableSkeleton, TableSort, TableStatus } from "./components/bui/table";\nexport const use = <TableLayout><TableBar><TableStatus role="status">2 orders</TableStatus></TableBar><Table caption="Orders" striped density="compact" box={{ style: { maxHeight: 200 } }} sticky="header"><thead><tr><th scope="col" aria-sort="ascending"><TableSort sorted="asc" onClick={() => {}}>Order</TableSort></th><th scope="col" data-fit=""><TableHidden>Details</TableHidden></th></tr></thead><tbody><tr data-selected=""><th scope="row">1</th><td data-align="end"><TableIconButton aria-label="Details of 1" aria-expanded={false}>›</TableIconButton></td></tr><tr><TableDetail colSpan={2}>Paid</TableDetail></tr><tr><td><TableSkeleton /></td></tr><tr><TableEmpty colSpan={2}>None</TableEmpty></tr></tbody></Table></TableLayout>;`,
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
  "number-field": {
    parts: {
      NumberFieldGroup: ["bui-number-field-group", "div", { inside: ["NumberField"], state: "scrubbing" }], NumberFieldDecrement: ["bui-number-field-button", "button", { inside: ["NumberField"], state: "readOnly" }], NumberFieldIncrement: ["bui-number-field-button", "button", { inside: ["NumberField"], state: "readOnly" }],
      NumberFieldInput: ["bui-number-field-input", "input", { inside: ["NumberField"], state: "readOnly" }], NumberFieldScrubArea: ["bui-number-field-scrub", "span", { inside: ["NumberField"], state: "scrubbing" }],
    },
    same: { NumberField: page => page.Base.NumberField.Root },
    alone: `import { NumberField, NumberFieldDecrement, NumberFieldGroup, NumberFieldIncrement, NumberFieldInput, NumberFieldScrubArea } from "./components/bui/number-field";\nexport const use = <NumberField defaultValue={1} min={0}><NumberFieldScrubArea cursor="↕">Seats</NumberFieldScrubArea><NumberFieldGroup><NumberFieldDecrement /><NumberFieldInput aria-label="Seats" /><NumberFieldIncrement>more</NumberFieldIncrement></NumberFieldGroup></NumberField>;`,
  },
  "otp-field": {
    parts: { OTPField: ["bui-otp-field", "div", { props: { length: 1 }, state: "complete" }], OTPFieldInput: ["bui-otp-field-input", "input", { inside: [["OTPField", { length: 1 }]], state: "filled" }], OTPFieldSeparator: ["bui-otp-field-separator", "div", { inside: [["OTPField", { length: 1 }]], state: null }] },
    alone: `import { OTPField, OTPFieldInput, OTPFieldSeparator } from "./components/bui/otp-field";\nexport const use = <OTPField length={2} onValueComplete={(code) => code.trim()}><OTPFieldInput aria-label="Code" /><OTPFieldSeparator /><OTPFieldInput aria-label="Character 2 of 2" /></OTPField>;`,
  },
  "checkbox-group": {
    parts: { CheckboxGroup: ["bui-checkbox-group", "div"], CheckboxGroupItem: ["bui-checkbox-label bui-checkbox-group-item", "label", { native: true }] },
    alone: `import { Checkbox, CheckboxLabel } from "./components/bui/checkbox";\nimport { CheckboxGroup, CheckboxGroupItem } from "./components/bui/checkbox-group";\nexport const use = <CheckboxGroup defaultValue={["read"]} allValues={["read", "write"]} aria-label="Rights"><CheckboxLabel><Checkbox parent /> All</CheckboxLabel><CheckboxGroupItem><Checkbox value="read" /> Read</CheckboxGroupItem></CheckboxGroup>;`,
  },
  "radio-group": {
    parts: { RadioGroup: ["bui-radio-group", "div", { state: "readOnly", looks: { orientation: "horizontal" } }], Radio: ["bui-radio", "span", { props: { value: "a" }, state: "checked" }], RadioLabel: ["bui-radio-label", "label", { native: true }] },
    alone: `import { Radio, RadioGroup, RadioLabel } from "./components/bui/radio-group";\nexport const use = <RadioGroup defaultValue="free" orientation="horizontal" aria-label="Plan"><RadioLabel><Radio value="free" /> Free</RadioLabel><RadioLabel><Radio value="team" /> Team</RadioLabel></RadioGroup>;`,
  },
  switch: { parts: { Switch: ["bui-switch", "span", { state: "checked" }], SwitchLabel: ["bui-switch-label", "label", { native: true }] }, alone: `import { Switch, SwitchLabel } from "./components/bui/switch";\nexport const use = <SwitchLabel><Switch name="mail" defaultChecked /> Mail me</SwitchLabel>;` },
  slider: {
    parts: {
      Slider: ["bui-slider", "div", { state: "dragging" }], SliderHeader: ["bui-slider-header", "div", { native: true }], SliderControl: ["bui-slider-control", "div", { inside: ["Slider"], state: "dragging" }],
      SliderThumb: ["bui-slider-thumb", "div", { inside: ["Slider", "SliderControl"], state: "dragging" }],
    },
    same: { SliderLabel: page => page.Base.Slider.Label, SliderValue: page => page.Base.Slider.Value },
    alone: `import { Slider, SliderControl, SliderHeader, SliderLabel, SliderThumb, SliderValue } from "./components/bui/slider";\nexport const use = <Slider defaultValue={[20, 80]}><SliderHeader><SliderLabel>Price</SliderLabel><SliderValue /></SliderHeader><SliderControl><SliderThumb index={0} aria-label="Lowest" /><SliderThumb index={1} aria-label="Highest" /></SliderControl></Slider>;`,
  },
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
