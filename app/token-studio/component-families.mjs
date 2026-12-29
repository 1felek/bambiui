/* The component files and what each has to be, for components.test.mjs and server-components.test.mjs. */
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

export const here = fileURLToPath(new URL("./", import.meta.url)), root = fileURLToPath(new URL("../../", import.meta.url));
/** The whole folder, as sources.ts takes it. */
export const sources = Object.fromEntries(readdirSync(join(here, "components"), { recursive: true }).filter(path => /\.tsx?$/.test(path)).map(path => [path.replaceAll("\\", "/"), readFileSync(join(here, "components", path), "utf8")]));
/** Every family with an example, in the order of its file names, and those of them that have a component. */
export const ids = Object.keys(sources).filter(path => path.startsWith("examples/")).sort().map(path => path.slice(9, -4)), converted = ids.filter(id => `${id}.tsx` in sources);

const open = { defaultOpen: true };
/** A toast as the manager keeps one, with all that its parts show. */
const toast = { id: "a", title: "Saved", description: "Just now.", actionProps: { children: "Undo" } };
/**
 * The exports of docs/mvp/component-api-matrix.md. `parts` are wrapped: the class, the element, and where needed the part it has to be `inside`, or several, outermost first, each a name, of an element too, or [name, props],
 * the `props` it needs to show, and `native: true` for native markup, whose `className` is text and which has `render` only with `render: true`.
 * `looks` are the props that the part writes as `data-` attributes, each with a value, true for an empty one, or [value, attribute, what it writes] where the attribute has another name or text.
 * `via` says that a part of a file without the directive is a sibling's client component, as "file#Export". `inside` may name parts of other families too. `bare` are exports of ours without an element, which only the family's own test looks at.
 * `at` finds a part whose element has no class of ours; its class is then "".
 * What the source or Base UI says is not repeated here: the props a part writes, its popup's portal and positioner, the state it gives. The tests hold each row against that. `client: false` is for a file that needs no "use client".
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
      DialogPopup: ["bui-dialog-popup", "div", { inside: [["Dialog", open]] }], DialogTitle: ["bui-dialog-title", "h2", { inside: [["Dialog", open], "DialogPopup"] }],
      DialogDescription: ["bui-dialog-description", "p", { inside: [["Dialog", open], "DialogPopup"] }], DialogActions: ["bui-dialog-actions", "div", { inside: [["Dialog", open], "DialogPopup"], native: true }],
    },
    same: { Dialog: page => page.Base.Dialog.Root, DialogTrigger: page => page.Base.Dialog.Trigger, DialogClose: page => page.Base.Dialog.Close, createDialogHandle: page => page.Base.Dialog.createHandle },
    alone: `import { Dialog, DialogActions, DialogClose, DialogDescription, DialogPopup, DialogTitle, DialogTrigger, createDialogHandle } from "./components/bui/dialog";\nconst handle = createDialogHandle();\nexport const use = <Dialog handle={handle}><DialogTrigger>Delete</DialogTrigger><DialogPopup><DialogTitle>Delete it?</DialogTitle><DialogDescription>For everyone.</DialogDescription><DialogActions><DialogClose>Keep it</DialogClose></DialogActions></DialogPopup></Dialog>;`,
  },
  menu: {
    parts: {
      MenuPopup: ["bui-menu-popup", "div", { inside: [["Menu", open]] }], MenuSubmenuPopup: ["bui-menu-popup", "div", { inside: [["Menu", open]] }],
      MenuItem: ["bui-menu-item", "div", { inside: [["Menu", open], "MenuPopup"], props: { closeOnClick: false }, looks: { tone: "danger" } }], MenuLinkItem: ["bui-menu-item", "a", { inside: [["Menu", open], "MenuPopup"], looks: { tone: "danger" } }],
      MenuCheckboxItem: ["bui-menu-item", "div", { inside: [["Menu", open], "MenuPopup"] }], MenuRadioItem: ["bui-menu-item", "div", { inside: [["Menu", open], "MenuPopup", "MenuRadioGroup"], props: { value: "a" } }],
      MenuSubmenuTrigger: ["bui-menu-item", "div", { inside: [["Menu", open], "MenuPopup", "MenuSubmenu"] }],
      MenuGroupLabel: ["bui-menu-group-label", "div", { inside: [["Menu", open], "MenuPopup", "MenuGroup"] }], MenuSeparator: ["bui-menu-separator", "div", { inside: [["Menu", open], "MenuPopup"] }],
    },
    same: { Menu: page => page.Base.Menu.Root, MenuTrigger: page => page.Base.Menu.Trigger, MenuGroup: page => page.Base.Menu.Group, MenuRadioGroup: page => page.Base.Menu.RadioGroup, MenuSubmenu: page => page.Base.Menu.SubmenuRoot, createMenuHandle: page => page.Base.Menu.createHandle },
    alone: `import { Menu, MenuCheckboxItem, MenuGroup, MenuGroupLabel, MenuItem, MenuLinkItem, MenuPopup, MenuRadioGroup, MenuRadioItem, MenuSeparator, MenuSubmenu, MenuSubmenuPopup, MenuSubmenuTrigger, MenuTrigger, createMenuHandle } from "./components/bui/menu";\nconst handle = createMenuHandle();\nexport const use = <Menu handle={handle}><MenuTrigger>Edit</MenuTrigger><MenuPopup><MenuGroup><MenuGroupLabel>Page</MenuGroupLabel><MenuItem tone="danger">Delete</MenuItem><MenuLinkItem href="/">Home</MenuLinkItem></MenuGroup><MenuSeparator /><MenuCheckboxItem>Grid</MenuCheckboxItem><MenuRadioGroup><MenuRadioItem value={1}>One</MenuRadioItem></MenuRadioGroup><MenuSubmenu><MenuSubmenuTrigger>More</MenuSubmenuTrigger><MenuSubmenuPopup><MenuItem>Move</MenuItem></MenuSubmenuPopup></MenuSubmenu></MenuPopup></Menu>;`,
  },
  tooltip: {
    parts: { TooltipPopup: ["bui-tooltip-popup", "div", { inside: [["Tooltip", open]] }] },
    same: { Tooltip: page => page.Base.Tooltip.Root, TooltipProvider: page => page.Base.Tooltip.Provider, TooltipTrigger: page => page.Base.Tooltip.Trigger, createTooltipHandle: page => page.Base.Tooltip.createHandle },
    alone: `import { Tooltip, TooltipPopup, TooltipProvider, TooltipTrigger, createTooltipHandle } from "./components/bui/tooltip";\nconst handle = createTooltipHandle();\nexport const use = <TooltipProvider><Tooltip handle={handle}><TooltipTrigger aria-label="Save">S</TooltipTrigger><TooltipPopup arrow>Save</TooltipPopup></Tooltip></TooltipProvider>;`,
  },
  /* package c2 */
  select: {
    parts: {
      SelectTrigger: ["bui-select-trigger", "button", { inside: ["Select"] }], SelectPopup: ["bui-select-popup", "div", { inside: [["Select", { open: true }]] }],
      SelectItem: ["bui-select-item", "div", { inside: [["Select", { open: true }], "SelectPopup"], props: { value: "a" } }],
      SelectGroupLabel: ["bui-select-group-label", "div", { inside: [["Select", { open: true }], "SelectPopup", "SelectGroup"] }], SelectSeparator: ["bui-select-separator", "div", { inside: [["Select", { open: true }], "SelectPopup"] }],
    },
    same: { Select: page => page.Base.Select.Root, SelectValue: page => page.Base.Select.Value, SelectGroup: page => page.Base.Select.Group },
    alone: `import { Select, SelectGroup, SelectGroupLabel, SelectItem, SelectPopup, SelectSeparator, SelectTrigger, SelectValue } from "./components/bui/select";\nexport const use = <Select items={{ free: "Free", team: "Team" }} name="plan" onValueChange={plan => plan?.trim()} defaultValue="free"><SelectTrigger aria-label="Plan"><SelectValue placeholder="Choose" /></SelectTrigger><SelectPopup aria-label="Plans" align="end"><SelectGroup><SelectGroupLabel>Plans</SelectGroupLabel><SelectItem value="free">Free</SelectItem></SelectGroup><SelectSeparator /><SelectItem value="team" indicator="on">Team</SelectItem></SelectPopup></Select>;`,
  },
  combobox: {
    parts: {
      ComboboxInputGroup: ["bui-combobox-control", "div", { inside: ["Combobox"] }], ComboboxInput: ["bui-combobox-input", "input", { inside: ["Combobox", "ComboboxInputGroup"] }],
      ComboboxClear: ["bui-combobox-button", "button", { inside: [["Combobox", { value: "a" }], "ComboboxInputGroup"] }], ComboboxTrigger: ["bui-combobox-button", "button", { inside: ["Combobox", "ComboboxInputGroup"] }],
      ComboboxValueTrigger: ["bui-combobox-control", "button", { inside: ["Combobox"] }], ComboboxSearch: ["bui-combobox-search", "input", { inside: [["Combobox", { open: true }], "ComboboxPopup"] }],
      ComboboxPopup: ["bui-combobox-popup", "div", { inside: [["Combobox", { open: true }]] }], ComboboxEmpty: ["", "div", { at: "[role=status]", inside: [["Combobox", { open: true }], "ComboboxPopup"] }],
      ComboboxItem: ["bui-combobox-item", "div", { inside: [["Combobox", { open: true }], "ComboboxPopup", "ComboboxList"], props: { value: "a" } }],
      ComboboxGroupLabel: ["bui-combobox-group-label", "div", { inside: [["Combobox", { open: true }], "ComboboxPopup", "ComboboxList", "ComboboxGroup"] }], ComboboxSeparator: ["bui-combobox-separator", "div", { inside: [["Combobox", { open: true }], "ComboboxPopup"] }],
      ComboboxChips: ["bui-combobox-chips", "div", { inside: [["Combobox", { multiple: true, value: ["a"] }], "ComboboxInputGroup"] }], ComboboxChip: ["bui-combobox-chip", "div", { inside: [["Combobox", { multiple: true, value: ["a"] }], "ComboboxInputGroup", "ComboboxChips"] }],
      ComboboxChipRemove: ["bui-combobox-chip-remove", "button", { inside: [["Combobox", { multiple: true, value: ["a"] }], "ComboboxInputGroup", "ComboboxChips", "ComboboxChip"], props: { "aria-label": "Remove a" } }],
    },
    same: { Combobox: page => page.Base.Combobox.Root, ComboboxValue: page => page.Base.Combobox.Value, ComboboxList: page => page.Base.Combobox.List, ComboboxGroup: page => page.Base.Combobox.Group, ComboboxCollection: page => page.Base.Combobox.Collection, useComboboxFilter: page => page.Base.Combobox.useFilter },
    alone: `import { Combobox, ComboboxChip, ComboboxChipRemove, ComboboxChips, ComboboxClear, ComboboxCollection, ComboboxEmpty, ComboboxGroup, ComboboxGroupLabel, ComboboxInput, ComboboxInputGroup, ComboboxItem, ComboboxList, ComboboxPopup, ComboboxSearch, ComboboxSeparator, ComboboxTrigger, ComboboxValue, ComboboxValueTrigger, useComboboxFilter } from "./components/bui/combobox";\nexport function Use() {\n  const { contains } = useComboboxFilter({ sensitivity: "base" });\n  return <><Combobox items={["Fig", "Pear"]} filter={(fruit, query) => contains(fruit, query)} multiple defaultValue={["Fig"]} onValueChange={fruits => fruits.map(fruit => fruit.trim())}><ComboboxInputGroup><ComboboxChips aria-label="Chosen"><ComboboxValue>{(fruits: string[]) => fruits.map(fruit => <ComboboxChip key={fruit}>{fruit}<ComboboxChipRemove aria-label={"Remove " + fruit} /></ComboboxChip>)}</ComboboxValue><ComboboxInput aria-label="Fruits" /></ComboboxChips><ComboboxClear /><ComboboxTrigger /></ComboboxInputGroup><ComboboxPopup><ComboboxEmpty>None.</ComboboxEmpty><ComboboxList>{(fruit: string) => <ComboboxItem key={fruit} value={fruit}>{fruit}</ComboboxItem>}</ComboboxList></ComboboxPopup></Combobox><Combobox><ComboboxValueTrigger aria-label="Fruit" /><ComboboxPopup aria-label="Fruit"><ComboboxSearch aria-label="Search" /><ComboboxList><ComboboxGroup items={["Fig"]}><ComboboxGroupLabel>Soft</ComboboxGroupLabel><ComboboxCollection>{(fruit: string) => <ComboboxItem value={fruit}>{fruit}</ComboboxItem>}</ComboboxCollection></ComboboxGroup><ComboboxSeparator /></ComboboxList></ComboboxPopup></Combobox></>;\n}`,
  },
  tabs: {
    parts: {
      Tabs: ["bui-tabs", "div"], TabsList: ["bui-tabs-list", "div", { inside: ["Tabs"] }], TabsTab: ["bui-tabs-tab", "button", { inside: [["Tabs", { defaultValue: "a" }], "TabsList"], props: { value: "a" } }],
      TabsPanel: ["bui-tabs-panel", "div", { inside: [["Tabs", { defaultValue: "a" }]], props: { value: "a" } }],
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
  toggle: { parts: { Toggle: ["bui-toggle", "button"] }, alone: `import { Toggle } from "./components/bui/toggle";\nexport const use = <Toggle defaultPressed onPressedChange={(pressed) => !pressed}>Pin</Toggle>;` },
  "toggle-group": {
    parts: { ToggleGroup: ["bui-toggle-group", "div"], ToggleGroupItem: ["bui-toggle-group-item", "button", { inside: ["ToggleGroup"], props: { value: "a" } }] },
    alone: `import { ToggleGroup, ToggleGroupItem } from "./components/bui/toggle-group";\nexport const use = <ToggleGroup defaultValue={["list"]} aria-label="View"><ToggleGroupItem value="list">List</ToggleGroupItem><ToggleGroupItem value="map">Map</ToggleGroupItem></ToggleGroup>;`,
  },
  toolbar: {
    parts: {
      Toolbar: ["bui-toolbar", "div"], ToolbarGroup: ["bui-toolbar-group", "div", { inside: ["Toolbar"] }], ToolbarButton: ["bui-toolbar-button", "button", { inside: ["Toolbar"] }],
      ToolbarLink: ["bui-toolbar-link", "a", { inside: ["Toolbar"] }], ToolbarInput: ["bui-toolbar-input", "input", { inside: ["Toolbar"] }], ToolbarSeparator: ["bui-toolbar-separator", "div", { inside: ["Toolbar"] }],
      ToolbarToggleGroup: ["bui-toolbar-group", "div", { inside: ["Toolbar"] }], ToolbarToggle: ["bui-toolbar-button", "button", { inside: ["Toolbar"] }],
    },
    alone: `import { Toolbar, ToolbarButton, ToolbarGroup, ToolbarInput, ToolbarLink, ToolbarSeparator, ToolbarToggle, ToolbarToggleGroup } from "./components/bui/toolbar";\nexport const use = <Toolbar aria-label="Text"><ToolbarGroup><ToolbarButton>Undo</ToolbarButton></ToolbarGroup><ToolbarSeparator /><ToolbarToggleGroup defaultValue={["left"]}><ToolbarToggle value="left">Left</ToolbarToggle></ToolbarToggleGroup><ToolbarInput aria-label="Page" /><ToolbarLink href="/help">Help</ToolbarLink></Toolbar>;`,
  },
  fieldset: {
    parts: { Fieldset: ["bui-fieldset", "fieldset"], FieldsetLegend: ["bui-fieldset-legend", "div", { inside: ["Fieldset"] }] },
    alone: `import { Fieldset, FieldsetLegend } from "./components/bui/fieldset";\nexport const use = <Fieldset disabled><FieldsetLegend>Address</FieldsetLegend><label>City <input /></label></Fieldset>;`,
  },
  form: { parts: { Form: ["bui-form", "form"] }, alone: `import { Form } from "./components/bui/form";\nexport const use = <Form onFormSubmit={(values: { city: string }) => values.city.trim()}><label>City <input name="city" /></label><button>Save</button></Form>;` },
  "number-field": {
    parts: {
      NumberFieldGroup: ["bui-number-field-group", "div", { inside: ["NumberField"] }], NumberFieldDecrement: ["bui-number-field-button", "button", { inside: ["NumberField"] }], NumberFieldIncrement: ["bui-number-field-button", "button", { inside: ["NumberField"] }],
      NumberFieldInput: ["bui-number-field-input", "input", { inside: ["NumberField"] }], NumberFieldScrubArea: ["bui-number-field-scrub", "span", { inside: ["NumberField"] }],
    },
    same: { NumberField: page => page.Base.NumberField.Root },
    alone: `import { NumberField, NumberFieldDecrement, NumberFieldGroup, NumberFieldIncrement, NumberFieldInput, NumberFieldScrubArea } from "./components/bui/number-field";\nexport const use = <NumberField defaultValue={1} min={0}><NumberFieldScrubArea cursor="↕">Seats</NumberFieldScrubArea><NumberFieldGroup><NumberFieldDecrement /><NumberFieldInput aria-label="Seats" /><NumberFieldIncrement>more</NumberFieldIncrement></NumberFieldGroup></NumberField>;`,
  },
  "otp-field": {
    parts: { OTPField: ["bui-otp-field", "div", { props: { length: 1 } }], OTPFieldInput: ["bui-otp-field-input", "input", { inside: [["OTPField", { length: 1 }]] }], OTPFieldSeparator: ["bui-otp-field-separator", "div", { inside: [["OTPField", { length: 1 }]] }] },
    alone: `import { OTPField, OTPFieldInput, OTPFieldSeparator } from "./components/bui/otp-field";\nexport const use = <OTPField length={2} onValueComplete={(code) => code.trim()}><OTPFieldInput aria-label="Code" /><OTPFieldSeparator /><OTPFieldInput aria-label="Character 2 of 2" /></OTPField>;`,
  },
  "checkbox-group": {
    parts: { CheckboxGroup: ["bui-checkbox-group", "div"], CheckboxGroupItem: ["bui-checkbox-label bui-checkbox-group-item", "label", { native: true }] },
    alone: `import { Checkbox, CheckboxLabel } from "./components/bui/checkbox";\nimport { CheckboxGroup, CheckboxGroupItem } from "./components/bui/checkbox-group";\nexport const use = <CheckboxGroup defaultValue={["read"]} allValues={["read", "write"]} aria-label="Rights"><CheckboxLabel><Checkbox parent /> All</CheckboxLabel><CheckboxGroupItem><Checkbox value="read" /> Read</CheckboxGroupItem></CheckboxGroup>;`,
  },
  "radio-group": {
    parts: { RadioGroup: ["bui-radio-group", "div", { looks: { orientation: "horizontal" } }], Radio: ["bui-radio", "span", { props: { value: "a" } }], RadioLabel: ["bui-radio-label", "label", { native: true }] },
    alone: `import { Radio, RadioGroup, RadioLabel } from "./components/bui/radio-group";\nexport const use = <RadioGroup defaultValue="free" orientation="horizontal" aria-label="Plan"><RadioLabel><Radio value="free" /> Free</RadioLabel><RadioLabel><Radio value="team" /> Team</RadioLabel></RadioGroup>;`,
  },
  switch: { parts: { Switch: ["bui-switch", "span"], SwitchLabel: ["bui-switch-label", "label", { native: true }] }, alone: `import { Switch, SwitchLabel } from "./components/bui/switch";\nexport const use = <SwitchLabel><Switch name="mail" defaultChecked /> Mail me</SwitchLabel>;` },
  slider: {
    parts: {
      Slider: ["bui-slider", "div"], SliderHeader: ["bui-slider-header", "div", { native: true }], SliderControl: ["bui-slider-control", "div", { inside: ["Slider"] }],
      SliderThumb: ["bui-slider-thumb", "div", { inside: ["Slider", "SliderControl"] }],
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
  autocomplete: {
    parts: {
      AutocompleteInput: ["bui-autocomplete-input", "input", { inside: ["Autocomplete"] }], AutocompletePopup: ["bui-autocomplete-popup", "div", { inside: [["Autocomplete", open]] }],
      AutocompleteEmpty: ["", "div", { at: ".bui-autocomplete-popup > [role=status]", inside: [["Autocomplete", { open: true, items: [] }], "AutocompletePopup"] }],
      AutocompleteItem: ["bui-autocomplete-item", "div", { inside: [["Autocomplete", { open: true }], "AutocompletePopup", "AutocompleteList"], props: { value: "a" } }],
      AutocompleteGroupLabel: ["bui-autocomplete-group-label", "div", { inside: [["Autocomplete", { open: true }], "AutocompletePopup", "AutocompleteList", "AutocompleteGroup"] }],
      AutocompleteSeparator: ["bui-autocomplete-separator", "div", { inside: [["Autocomplete", { open: true }], "AutocompletePopup", "AutocompleteList"] }],
    },
    same: { Autocomplete: page => page.Base.Autocomplete.Root, AutocompleteList: page => page.Base.Autocomplete.List, AutocompleteGroup: page => page.Base.Autocomplete.Group, AutocompleteCollection: page => page.Base.Autocomplete.Collection, useAutocompleteFilter: page => page.Base.Autocomplete.useFilter },
    alone: `import { Autocomplete, AutocompleteCollection, AutocompleteEmpty, AutocompleteGroup, AutocompleteGroupLabel, AutocompleteInput, AutocompleteItem, AutocompleteList, AutocompletePopup, AutocompleteSeparator, useAutocompleteFilter } from "./components/bui/autocomplete";\nexport const filter = useAutocompleteFilter;\nexport const use = <Autocomplete items={[{ label: "Work", items: ["bug", "docs"] }]}><AutocompleteInput aria-label="Tag" /><AutocompletePopup><AutocompleteEmpty>None.</AutocompleteEmpty><AutocompleteList>{(group: { label: string; items: string[] }) => <AutocompleteGroup key={group.label} items={group.items}><AutocompleteGroupLabel>{group.label}</AutocompleteGroupLabel><AutocompleteCollection>{(tag: string) => <AutocompleteItem key={tag} value={tag}>{tag}</AutocompleteItem>}</AutocompleteCollection><AutocompleteSeparator /></AutocompleteGroup>}</AutocompleteList></AutocompletePopup></Autocomplete>;`,
  },
  "context-menu": {
    parts: { ContextMenuArea: ["bui-context-menu-area", "div", { inside: ["ContextMenu"] }], ContextMenuPopup: ["bui-menu-popup", "div", { inside: [["ContextMenu", open]] }] },
    same: { ContextMenu: page => page.Base.ContextMenu.Root, ContextMenuTrigger: page => page.Base.ContextMenu.Trigger, ContextMenuCheckboxItem: page => page.components.menu.MenuCheckboxItem, ContextMenuGroup: page => page.components.menu.MenuGroup, ContextMenuGroupLabel: page => page.components.menu.MenuGroupLabel, ContextMenuItem: page => page.components.menu.MenuItem, ContextMenuLinkItem: page => page.components.menu.MenuLinkItem, ContextMenuRadioGroup: page => page.components.menu.MenuRadioGroup, ContextMenuRadioItem: page => page.components.menu.MenuRadioItem, ContextMenuSeparator: page => page.components.menu.MenuSeparator, ContextMenuSubmenu: page => page.components.menu.MenuSubmenu, ContextMenuSubmenuPopup: page => page.components.menu.MenuSubmenuPopup, ContextMenuSubmenuTrigger: page => page.components.menu.MenuSubmenuTrigger },
    alone: `import { ContextMenu, ContextMenuArea, ContextMenuCheckboxItem, ContextMenuGroup, ContextMenuGroupLabel, ContextMenuItem, ContextMenuLinkItem, ContextMenuPopup, ContextMenuRadioGroup, ContextMenuRadioItem, ContextMenuSeparator, ContextMenuSubmenu, ContextMenuSubmenuPopup, ContextMenuSubmenuTrigger, ContextMenuTrigger } from "./components/bui/context-menu";\nexport const use = <><ContextMenu><ContextMenuTrigger>Photo</ContextMenuTrigger><ContextMenuPopup aria-label="Photo"><ContextMenuGroup><ContextMenuGroupLabel>Edit</ContextMenuGroupLabel><ContextMenuItem tone="danger">Delete</ContextMenuItem><ContextMenuLinkItem href="/">Home</ContextMenuLinkItem></ContextMenuGroup><ContextMenuSeparator /><ContextMenuCheckboxItem>Grid</ContextMenuCheckboxItem><ContextMenuRadioGroup><ContextMenuRadioItem value={1}>One</ContextMenuRadioItem></ContextMenuRadioGroup><ContextMenuSubmenu><ContextMenuSubmenuTrigger>More</ContextMenuSubmenuTrigger><ContextMenuSubmenuPopup /></ContextMenuSubmenu></ContextMenuPopup></ContextMenu><ContextMenu><ContextMenuArea>Here</ContextMenuArea></ContextMenu></>;`,
  },
  menubar: {
    parts: { Menubar: ["bui-menubar", "div"], MenubarTrigger: ["bui-menubar-trigger", "button", { inside: ["Menubar", "MenubarMenu"] }] },
    same: { MenubarMenu: page => page.components.menu.Menu, MenubarPopup: page => page.components.menu.MenuPopup, MenubarCheckboxItem: page => page.components.menu.MenuCheckboxItem, MenubarGroup: page => page.components.menu.MenuGroup, MenubarGroupLabel: page => page.components.menu.MenuGroupLabel, MenubarItem: page => page.components.menu.MenuItem, MenubarLinkItem: page => page.components.menu.MenuLinkItem, MenubarRadioGroup: page => page.components.menu.MenuRadioGroup, MenubarRadioItem: page => page.components.menu.MenuRadioItem, MenubarSeparator: page => page.components.menu.MenuSeparator, MenubarSubmenu: page => page.components.menu.MenuSubmenu, MenubarSubmenuPopup: page => page.components.menu.MenuSubmenuPopup, MenubarSubmenuTrigger: page => page.components.menu.MenuSubmenuTrigger },
    alone: `import { Menubar, MenubarCheckboxItem, MenubarGroup, MenubarGroupLabel, MenubarItem, MenubarLinkItem, MenubarMenu, MenubarPopup, MenubarRadioGroup, MenubarRadioItem, MenubarSeparator, MenubarSubmenu, MenubarSubmenuPopup, MenubarSubmenuTrigger, MenubarTrigger } from "./components/bui/menubar";\nexport const use = <Menubar aria-label="Editor"><MenubarMenu><MenubarTrigger>File</MenubarTrigger><MenubarPopup align="start"><MenubarGroup><MenubarGroupLabel>Page</MenubarGroupLabel><MenubarItem tone="danger">Delete</MenubarItem><MenubarLinkItem href="/">Home</MenubarLinkItem></MenubarGroup><MenubarSeparator /><MenubarCheckboxItem>Grid</MenubarCheckboxItem><MenubarRadioGroup><MenubarRadioItem value={1}>One</MenubarRadioItem></MenubarRadioGroup><MenubarSubmenu><MenubarSubmenuTrigger>More</MenubarSubmenuTrigger><MenubarSubmenuPopup /></MenubarSubmenu></MenubarPopup></MenubarMenu></Menubar>;`,
  },
  "alert-dialog": {
    parts: {
      AlertDialogPopup: ["bui-alert-dialog-popup", "div", { inside: [["AlertDialog", open]] }], AlertDialogTitle: ["bui-alert-dialog-title", "h2", { inside: [["AlertDialog", open], "AlertDialogPopup"] }],
      AlertDialogDescription: ["bui-alert-dialog-description", "p", { inside: [["AlertDialog", open], "AlertDialogPopup"] }], AlertDialogActions: ["bui-alert-dialog-actions", "div", { inside: [["AlertDialog", open], "AlertDialogPopup"], native: true }],
      AlertDialogConfirm: ["bui-button bui-alert-dialog-confirm", "button", { inside: [["AlertDialog", { open: true }], "AlertDialogPopup"] }],
    },
    same: { AlertDialog: page => page.Base.AlertDialog.Root, AlertDialogTrigger: page => page.Base.AlertDialog.Trigger, AlertDialogClose: page => page.Base.AlertDialog.Close, createAlertDialogHandle: page => page.Base.AlertDialog.createHandle },
    alone: `import { AlertDialog, AlertDialogActions, AlertDialogClose, AlertDialogConfirm, AlertDialogDescription, AlertDialogPopup, AlertDialogTitle, AlertDialogTrigger, createAlertDialogHandle } from "./components/bui/alert-dialog";\nconst handle = createAlertDialogHandle();\nexport const use = <AlertDialog handle={handle}><AlertDialogTrigger>Delete</AlertDialogTrigger><AlertDialogPopup><AlertDialogTitle>Delete it?</AlertDialogTitle><AlertDialogDescription>For everyone.</AlertDialogDescription><AlertDialogActions><AlertDialogClose>Keep it</AlertDialogClose><AlertDialogConfirm onClick={() => {}}>Delete</AlertDialogConfirm></AlertDialogActions></AlertDialogPopup></AlertDialog>;`,
  },
  drawer: {
    bare: ["Drawer"],
    parts: {
      DrawerPopup: ["bui-drawer-popup", "div", { inside: [["Drawer", open]] }], DrawerTitle: ["bui-drawer-title", "h2", { inside: [["Drawer", open], "DrawerPopup"] }],
      DrawerDescription: ["bui-drawer-description", "p", { inside: [["Drawer", open], "DrawerPopup"] }], DrawerActions: ["bui-drawer-actions", "div", { inside: [["Drawer", open], "DrawerPopup"], native: true }],
    },
    same: { DrawerTrigger: page => page.Base.Drawer.Trigger, DrawerClose: page => page.Base.Drawer.Close, createDrawerHandle: page => page.Base.Drawer.createHandle },
    alone: `import { Drawer, DrawerActions, DrawerClose, DrawerDescription, DrawerPopup, DrawerTitle, DrawerTrigger, createDrawerHandle } from "./components/bui/drawer";\nconst handle = createDrawerHandle<number>();\nexport const use = <Drawer handle={handle} swipeDirection="left">{({ payload }) => <DrawerPopup><DrawerTitle>{payload?.toFixed()}</DrawerTitle><DrawerDescription>Newest first.</DrawerDescription><DrawerActions><DrawerClose>Done</DrawerClose></DrawerActions></DrawerPopup>}</Drawer>;\nexport const trigger = <DrawerTrigger handle={handle} payload={1}>Filters</DrawerTrigger>;`,
  },
  popover: {
    parts: {
      PopoverPopup: ["bui-popover-popup", "div", { inside: [["Popover", open]] }], PopoverTitle: ["bui-popover-title", "h2", { inside: [["Popover", open], "PopoverPopup"] }],
      PopoverDescription: ["bui-popover-description", "p", { inside: [["Popover", open], "PopoverPopup"] }], PopoverClose: ["bui-popover-close", "button", { inside: [["Popover", { open: true }], "PopoverPopup"] }],
    },
    same: { Popover: page => page.Base.Popover.Root, PopoverTrigger: page => page.Base.Popover.Trigger, createPopoverHandle: page => page.Base.Popover.createHandle },
    alone: `import { Popover, PopoverClose, PopoverDescription, PopoverPopup, PopoverTitle, PopoverTrigger, createPopoverHandle } from "./components/bui/popover";\nconst handle = createPopoverHandle();\nexport const use = <Popover handle={handle}><PopoverTrigger>Details</PopoverTrigger><PopoverPopup arrow side="top"><PopoverTitle>Last release</PopoverTitle><PopoverDescription>Yesterday.</PopoverDescription><PopoverClose>Got it</PopoverClose></PopoverPopup></Popover>;`,
  },
  "preview-card": {
    parts: {
      PreviewCardTrigger: ["bui-preview-card-trigger", "a", { inside: ["PreviewCard"] }], PreviewCardPopup: ["bui-preview-card-popup", "div", { inside: [["PreviewCard", open]] }],
      PreviewCardTitle: ["bui-preview-card-title", "strong", { inside: [["PreviewCard", open], "PreviewCardPopup"], native: true }], PreviewCardDescription: ["bui-preview-card-description", "span", { inside: [["PreviewCard", open], "PreviewCardPopup"], native: true }],
    },
    same: { PreviewCard: page => page.Base.PreviewCard.Root, createPreviewCardHandle: page => page.Base.PreviewCard.createHandle },
    alone: `import { PreviewCard, PreviewCardDescription, PreviewCardPopup, PreviewCardTitle, PreviewCardTrigger, createPreviewCardHandle } from "./components/bui/preview-card";\nconst handle = createPreviewCardHandle<string>();\nexport const use = <PreviewCard handle={handle}>{({ payload }) => <PreviewCardPopup arrow><PreviewCardTitle>{payload?.trim()}</PreviewCardTitle><PreviewCardDescription>Our docs.</PreviewCardDescription></PreviewCardPopup>}</PreviewCard>;\nexport const trigger = <PreviewCardTrigger handle={handle} payload="Docs" href="/docs">Docs</PreviewCardTrigger>;`,
  },
  "navigation-menu": {
    parts: {
      NavigationMenu: ["bui-navigation-menu", "nav", { looks: { orientation: "vertical" } }], NavigationMenuList: ["bui-navigation-menu-list", "ul", { inside: ["NavigationMenu"] }],
      NavigationMenuTrigger: ["bui-navigation-menu-trigger", "button", { inside: ["NavigationMenu", "NavigationMenuList", "NavigationMenuItem"] }], NavigationMenuTriggerLink: ["bui-navigation-menu-trigger", "a", { inside: ["NavigationMenu", "NavigationMenuList", "NavigationMenuItem"] }],
      NavigationMenuContent: ["bui-navigation-menu-content", "div", { inside: ["NavigationMenu", "NavigationMenuList", "NavigationMenuItem"], props: { keepMounted: true } }], NavigationMenuLink: ["bui-navigation-menu-link", "a", { inside: ["NavigationMenu", "NavigationMenuList", "NavigationMenuItem"] }],
      NavigationMenuLinkTitle: ["bui-navigation-menu-link-title", "span", { inside: ["NavigationMenu", "NavigationMenuList", "NavigationMenuItem", "NavigationMenuLink"], native: true }], NavigationMenuLinkDescription: ["bui-navigation-menu-link-description", "span", { inside: ["NavigationMenu", "NavigationMenuList", "NavigationMenuItem", "NavigationMenuLink"], native: true }],
      NavigationMenuPopup: ["bui-navigation-menu-popup", "nav", { inside: [["NavigationMenu", { value: "a" }]] }],
    },
    same: { NavigationMenuItem: page => page.Base.NavigationMenu.Item },
    alone: `import { NavigationMenu, NavigationMenuContent, NavigationMenuItem, NavigationMenuLink, NavigationMenuLinkDescription, NavigationMenuLinkTitle, NavigationMenuList, NavigationMenuPopup, NavigationMenuTrigger, NavigationMenuTriggerLink } from "./components/bui/navigation-menu";\nexport const use = <NavigationMenu><NavigationMenuList><NavigationMenuItem><NavigationMenuTrigger>Product</NavigationMenuTrigger><NavigationMenuContent><NavigationMenuLink href="/tokens"><NavigationMenuLinkTitle>Tokens</NavigationMenuLinkTitle><NavigationMenuLinkDescription>Color and type.</NavigationMenuLinkDescription></NavigationMenuLink></NavigationMenuContent></NavigationMenuItem><NavigationMenuItem><NavigationMenuTriggerLink href="/pricing" active>Pricing</NavigationMenuTriggerLink></NavigationMenuItem></NavigationMenuList><NavigationMenuPopup align="start" /></NavigationMenu>;`,
  },
  toast: {
    parts: {
      ToastViewport: ["bui-toast-viewport", "div", { inside: ["ToastProvider"] }], Toast: ["bui-toast", "div", { inside: ["ToastProvider"], props: { toast } }], ToastText: ["bui-toast-text", "div", { inside: ["ToastProvider", ["Toast", { toast }]], native: true }],
      ToastTitle: ["bui-toast-title", "h2", { inside: ["ToastProvider", ["Toast", { toast }]] }], ToastDescription: ["bui-toast-description", "p", { inside: ["ToastProvider", ["Toast", { toast }]] }],
      ToastAction: ["bui-toast-action", "button", { inside: ["ToastProvider", ["Toast", { toast }]] }], ToastClose: ["bui-toast-close", "button", { inside: ["ToastProvider", ["Toast", { toast }]] }],
    },
    same: { ToastProvider: page => page.Base.Toast.Provider, useToastManager: page => page.Base.Toast.useToastManager, createToastManager: page => page.Base.Toast.createToastManager },
    alone: `import { Toast, ToastAction, ToastClose, ToastDescription, ToastProvider, ToastText, ToastTitle, ToastViewport, createToastManager, useToastManager } from "./components/bui/toast";\nconst manager = createToastManager();\nexport const Save = () => { const { add } = useToastManager(); return <button onClick={() => add({ title: "Saved" })}>Save</button>; };\nexport const use = <ToastProvider toastManager={manager}><Save /><ToastViewport>{(toast) => <Toast toast={toast}><ToastText><ToastTitle /><ToastDescription /></ToastText><ToastAction /><ToastClose /></Toast>}</ToastViewport></ToastProvider>;`,
  },
  accordion: {
    parts: {
      Accordion: ["bui-accordion", "div"], AccordionItem: ["bui-accordion-item", "div", { inside: ["Accordion"] }],
      AccordionTrigger: ["bui-accordion-trigger", "button", { inside: ["Accordion", "AccordionItem"] }], AccordionPanel: ["bui-accordion-panel", "div", { inside: [["Accordion", { defaultValue: ["a"] }], ["AccordionItem", { value: "a" }]] }],
    },
    alone: `import { Accordion, AccordionItem, AccordionPanel, AccordionTrigger } from "./components/bui/accordion";\nexport const use = <Accordion defaultValue={["a"]} onValueChange={(open) => open.length}><AccordionItem value="a"><AccordionTrigger header={{ render: <h2 /> }}>Billing</AccordionTrigger><AccordionPanel>Once a month.</AccordionPanel></AccordionItem></Accordion>;`,
  },
  collapsible: {
    parts: { Collapsible: ["bui-collapsible", "div"], CollapsibleTrigger: ["bui-collapsible-trigger", "button", { inside: ["Collapsible"] }], CollapsiblePanel: ["bui-collapsible-panel", "div", { inside: [["Collapsible", open]] }] },
    alone: `import { Collapsible, CollapsiblePanel, CollapsibleTrigger } from "./components/bui/collapsible";\nexport const use = <Collapsible defaultOpen><CollapsibleTrigger>Details</CollapsibleTrigger><CollapsiblePanel>All of them.</CollapsiblePanel></Collapsible>;`,
  },
  avatar: {
    parts: { Avatar: ["bui-avatar", "span"], AvatarImage: ["bui-avatar-image", "img", { inside: ["Avatar"], props: { keepMounted: true } }], AvatarFallback: ["bui-avatar-fallback", "span", { inside: ["Avatar"] }] },
    alone: `import { Avatar, AvatarFallback, AvatarImage } from "./components/bui/avatar";\nexport const use = <Avatar><AvatarImage src="/deniz.jpg" alt="Deniz" /><AvatarFallback>DA</AvatarFallback></Avatar>;`,
  },
  progress: {
    parts: { Progress: ["bui-progress", "div", { props: { value: 40 } }], ProgressLabel: ["bui-progress-label", "span", { inside: [["Progress", { value: 40 }]] }], ProgressValue: ["bui-progress-value", "span", { inside: [["Progress", { value: 40 }]] }], ProgressTrack: ["bui-progress-track", "div", { inside: [["Progress", { value: 40 }]] }] },
    alone: `import { Progress, ProgressLabel, ProgressTrack, ProgressValue } from "./components/bui/progress";\nexport const use = <Progress value={null}><ProgressLabel>Uploading</ProgressLabel><ProgressValue /><ProgressTrack /></Progress>;`,
  },
  meter: {
    parts: { Meter: ["bui-meter", "div", { props: { value: 40 } }], MeterLabel: ["bui-meter-label", "span", { inside: [["Meter", { value: 40 }]] }], MeterValue: ["bui-meter-value", "span", { inside: [["Meter", { value: 40 }]] }], MeterTrack: ["bui-meter-track", "div", { inside: [["Meter", { value: 40 }]] }] },
    alone: `import { Meter, MeterLabel, MeterTrack, MeterValue } from "./components/bui/meter";\nexport const use = <Meter value={6} max={8}><MeterLabel>Seats</MeterLabel><MeterValue>{(_, value) => value}</MeterValue><MeterTrack /></Meter>;`,
  },
  "scroll-area": { parts: { ScrollArea: ["bui-scroll-area", "div"] }, alone: `import { ScrollArea } from "./components/bui/scroll-area";\nexport const use = <ScrollArea scrollbars="vertical" fade viewport={{ role: "region", "aria-label": "Releases" }}><p>Version 8</p></ScrollArea>;` },
  separator: { parts: { Separator: ["bui-separator", "div"] }, alone: `import { Separator } from "./components/bui/separator";\nexport const use = <Separator orientation="vertical" aria-hidden />;` },
  card: {
    client: false, parts: {
      Card: ["bui-card", "article", { native: true, render: true, looks: { size: "small", orientation: "horizontal", variant: "elevated", divided: true } }], CardHeader: ["bui-card-header", "header", { native: true }], CardTitle: ["bui-card-title", "h3", { native: true, render: true }],
      CardDescription: ["bui-card-description", "p", { native: true }], CardAction: ["bui-card-action", "div", { native: true, render: true }], CardContent: ["bui-card-content", "div", { native: true }], CardFooter: ["bui-card-footer", "footer", { native: true }],
      CardMedia: ["bui-card-media", "img", { native: true, render: true }], CardBody: ["bui-card-body", "div", { native: true }], CardLink: ["bui-card-link", "a", { native: true, render: true }],
    },
    alone: `import { Card, CardAction, CardBody, CardContent, CardDescription, CardFooter, CardHeader, CardLink, CardMedia, CardTitle } from "./components/bui/card";\nexport const use = <Card orientation="horizontal"><CardMedia src="/hills.jpg" alt="" /><CardBody><CardHeader><CardTitle render={<h2 />}><CardLink href="/walk">Walk</CardLink></CardTitle><CardDescription>14 km</CardDescription><CardAction>New</CardAction></CardHeader><CardContent>At the station.</CardContent><CardFooter>Free</CardFooter></CardBody></Card>;`,
  },
  item: {
    client: false, parts: {
      Item: ["bui-item", "div", { native: true, render: true, looks: { size: "small", variant: "outline" } }], ItemMedia: ["bui-item-media", "span", { native: true, looks: { variant: "icon" } }], ItemImage: ["bui-item-image", "img", { native: true, render: true }],
      ItemContent: ["bui-item-content", "div", { native: true, render: true }], ItemTitle: ["bui-item-title", "span", { native: true, render: true }], ItemDescription: ["bui-item-description", "span", { native: true }], ItemActions: ["bui-item-actions", "div", { native: true, render: true }],
      ItemHeader: ["bui-item-header", "div", { native: true, render: true }], ItemFooter: ["bui-item-footer", "div", { native: true, render: true }], ItemGroup: ["bui-item-group", "ul", { native: true, looks: { divided: true } }], ItemChevron: ["bui-item-chevron", "svg", { native: true }],
    },
    alone: `import { Item, ItemActions, ItemChevron, ItemContent, ItemDescription, ItemFooter, ItemGroup, ItemHeader, ItemImage, ItemMedia, ItemTitle } from "./components/bui/item";\nexport const use = <ItemGroup divided><li><Item size="small"><ItemHeader>Trip</ItemHeader><ItemMedia><ItemImage src="/hills.jpg" alt="" /></ItemMedia><ItemContent><ItemTitle>Walk</ItemTitle><ItemDescription>14 km</ItemDescription></ItemContent><ItemActions><ItemChevron /></ItemActions><ItemFooter>Free</ItemFooter></Item></li></ItemGroup>;`,
  },
  badge: {
    client: false, parts: {
      Badge: ["bui-badge", "span", { native: true, render: true, looks: { size: "small", variant: "soft", tone: "info" } }], BadgeDot: ["bui-badge-dot", "span", { native: true }], BadgeText: ["bui-badge-text", "span", { native: true }],
      BadgeHidden: ["bui-badge-hidden", "span", { native: true }], BadgeRemove: ["bui-badge-remove", "button", { native: true, props: { "aria-label": "Remove Design" } }],
    },
    alone: `import { Badge, BadgeDot, BadgeHidden, BadgeRemove, BadgeText } from "./components/bui/badge";\nexport const use = <Badge variant="soft" tone="success"><BadgeDot /><BadgeText>Paid</BadgeText><BadgeHidden>today</BadgeHidden><BadgeRemove aria-label="Remove Paid" /></Badge>;`,
  },
  alert: {
    client: false, parts: {
      Alert: ["bui-alert", "div", { native: true, props: { icon: "!" }, looks: { shape: "banner", variant: "soft", tone: "danger" } }], AlertContent: ["bui-alert-content", "div", { native: true }], AlertTitle: ["bui-alert-title", "p", { native: true, render: true }], AlertDescription: ["bui-alert-description", "p", { native: true, render: true }],
      AlertActions: ["bui-alert-actions", "div", { native: true }], AlertAction: ["bui-alert-action", "button", { native: true, render: true }], AlertClose: ["bui-alert-close", "button", { native: true }],
    },
    alone: `import { Alert, AlertAction, AlertActions, AlertClose, AlertContent, AlertDescription, AlertTitle } from "./components/bui/alert";\nexport const use = <Alert tone="warning"><AlertContent><AlertTitle>Trial ends soon</AlertTitle><AlertDescription>In 3 days.</AlertDescription><AlertActions><AlertAction render={<a href="/plans" />}>Plans</AlertAction></AlertActions></AlertContent><AlertClose /></Alert>;`,
  },
  empty: {
    client: false, parts: {
      Empty: ["bui-empty", "div", { native: true, looks: { size: "small", variant: "outline" } }], EmptyMedia: ["bui-empty-media", "div", { native: true, looks: { variant: "icon" } }], EmptyHeader: ["bui-empty-header", "div", { native: true }],
      EmptyTitle: ["bui-empty-title", "h3", { native: true, render: true }], EmptyDescription: ["bui-empty-description", "p", { native: true }], EmptyActions: ["bui-empty-actions", "div", { native: true }],
    },
    alone: `import { Empty, EmptyActions, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "./components/bui/empty";\nexport const use = <Empty variant="outline"><EmptyMedia variant="icon"><svg aria-hidden /></EmptyMedia><EmptyHeader><EmptyTitle>No files</EmptyTitle><EmptyDescription>Add one.</EmptyDescription></EmptyHeader><EmptyActions><a href="/new">New</a></EmptyActions></Empty>;`,
  },
  skeleton: {
    client: false, parts: { Skeleton: ["bui-skeleton", "span", { native: true, looks: { shape: "text", animation: "wave" } }], SkeletonStack: ["bui-skeleton-stack", "div", { native: true }], SkeletonRow: ["bui-skeleton-row", "div", { native: true }], SkeletonHidden: ["bui-skeleton-hidden", "span", { native: true }] },
    alone: `import { Skeleton, SkeletonHidden, SkeletonRow, SkeletonStack } from "./components/bui/skeleton";\nexport const use = <div aria-busy><SkeletonHidden role="status">Loading</SkeletonHidden><SkeletonStack><SkeletonRow><Skeleton shape="circle" /><Skeleton shape="text" /></SkeletonRow></SkeletonStack></div>;`,
  },
  breadcrumb: {
    client: false, parts: {
      Breadcrumb: ["bui-breadcrumb", "nav", { native: true }], BreadcrumbList: ["bui-breadcrumb-list", "ol", { native: true }], BreadcrumbItem: ["bui-breadcrumb-item", "li", { native: true }], BreadcrumbLink: ["bui-breadcrumb-link", "a", { native: true, render: true }],
      BreadcrumbPage: ["bui-breadcrumb-page", "span", { native: true }], BreadcrumbText: ["bui-breadcrumb-text", "span", { native: true }], BreadcrumbSeparator: ["bui-breadcrumb-separator", "li", { native: true }], BreadcrumbMenuButton: ["bui-breadcrumb-menu", "button", { native: true }],
    },
    alone: `import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbMenuButton, BreadcrumbPage, BreadcrumbSeparator, BreadcrumbText } from "./components/bui/breadcrumb";\nexport const use = <Breadcrumb><BreadcrumbList><BreadcrumbItem><BreadcrumbLink href="/"><BreadcrumbText>Home</BreadcrumbText></BreadcrumbLink></BreadcrumbItem><BreadcrumbSeparator /><BreadcrumbItem><BreadcrumbMenuButton aria-label="More" /></BreadcrumbItem><BreadcrumbSeparator>/</BreadcrumbSeparator><BreadcrumbItem><BreadcrumbPage>Bills</BreadcrumbPage></BreadcrumbItem></BreadcrumbList></Breadcrumb>;`,
  },
  pagination: {
    client: false, parts: {
      Pagination: ["bui-pagination", "nav", { native: true, looks: { size: "small", variant: "outline" } }], PaginationList: ["bui-pagination-list", "ul", { native: true }], PaginationLink: ["bui-pagination-link", "a", { native: true, render: true, looks: { current: [true, "aria-current", "page"], disabled: [true, "aria-disabled", "true"], iconOnly: [true, "data-icon", ""] } }],
      PaginationGap: ["bui-pagination-gap", "span", { native: true }], PaginationText: ["bui-pagination-text", "span", { native: true }], PaginationStatus: ["bui-pagination-status", "span", { native: true }], PaginationSize: ["bui-pagination-size", "label", { native: true }],
    },
    alone: `import { Pagination, PaginationGap, PaginationLink, PaginationList, PaginationSize, PaginationStatus, PaginationText } from "./components/bui/pagination";\nexport const use = <Pagination size="small"><PaginationSize>Rows <select /></PaginationSize><PaginationStatus>Page 1 of 9</PaginationStatus><PaginationList><li><PaginationLink disabled aria-label="Previous page"><PaginationText>Back</PaginationText></PaginationLink></li><li><PaginationLink href="?page=1" current>1</PaginationLink></li><li><PaginationGap /></li></PaginationList></Pagination>;`,
  },
};
