/* How an app uses the components, checked by tsc and by components.test.mjs, never run. Each `@ts-expect-error` has to be an error. */
import * as React from "react";
import { Field as BaseField } from "@base-ui/react/field";
import { Menu as BaseMenu } from "@base-ui/react/menu";
import { Button, type ButtonProps } from "./components/button";
import { Checkbox, CheckboxLabel, type CheckboxLabelProps, type CheckboxProps } from "./components/checkbox";
import { cx } from "./components/cx";
import { Dialog, DialogActions, DialogClose, DialogDescription, DialogPopup, DialogTitle, DialogTrigger, createDialogHandle, type DialogActionsProps, type DialogDescriptionProps, type DialogPopupProps, type DialogTitleProps } from "./components/dialog";
import { Field, FieldControl, FieldDescription, FieldError, FieldItem, FieldLabel, type FieldDescriptionProps, type FieldErrorProps, type FieldLabelProps, type FieldProps } from "./components/field";
import { Input, type InputProps } from "./components/input";
import { Kbd, KbdGroup, KbdHidden, type KbdGroupProps, type KbdHiddenProps, type KbdProps } from "./components/kbd";
import {
  Menu, MenuCheckboxItem, MenuGroup, MenuGroupLabel, MenuItem, MenuLinkItem, MenuPopup, MenuRadioGroup, MenuRadioItem, MenuSeparator, MenuSubmenu, MenuSubmenuPopup, MenuSubmenuTrigger, MenuTrigger, createMenuHandle,
  type MenuCheckboxItemProps, type MenuGroupLabelProps, type MenuItemProps, type MenuLinkItemProps, type MenuPopupProps, type MenuRadioItemProps, type MenuSeparatorProps, type MenuSubmenuPopupProps, type MenuSubmenuTriggerProps,
} from "./components/menu";
import { NativeSelect, type NativeSelectProps } from "./components/native-select";
import { Spinner, SpinnerHidden, SpinnerStatus, type SpinnerHiddenProps, type SpinnerProps, type SpinnerStatusProps } from "./components/spinner";
import { Tooltip, TooltipPopup, TooltipProvider, TooltipTrigger, createTooltipHandle, type TooltipPopupProps } from "./components/tooltip";
// package c2
import {
  Combobox, ComboboxChip, ComboboxChipRemove, ComboboxChips, ComboboxClear, ComboboxCollection, ComboboxEmpty, ComboboxGroup, ComboboxGroupLabel, ComboboxInput, ComboboxInputGroup, ComboboxItem, ComboboxList, ComboboxPopup, ComboboxSearch, ComboboxSeparator, ComboboxTrigger, ComboboxValue, ComboboxValueTrigger, useComboboxFilter,
  type ComboboxChipProps, type ComboboxChipRemoveProps, type ComboboxChipsProps, type ComboboxClearProps, type ComboboxEmptyProps, type ComboboxGroupLabelProps, type ComboboxInputGroupProps, type ComboboxInputProps, type ComboboxItemProps, type ComboboxPopupProps, type ComboboxSearchProps, type ComboboxSeparatorProps, type ComboboxTriggerProps, type ComboboxValueTriggerProps,
} from "./components/combobox";
import { Select, SelectGroup, SelectGroupLabel, SelectItem, SelectPopup, SelectSeparator, SelectTrigger, SelectValue, type SelectGroupLabelProps, type SelectItemProps, type SelectPopupProps, type SelectSeparatorProps, type SelectTriggerProps } from "./components/select";
import {
  Table, TableBar, TableDetail, TableEmpty, TableHidden, TableIconButton, TableLayout, TableSkeleton, TableSort, TableStatus,
  type TableBarProps, type TableDetailProps, type TableEmptyProps, type TableHiddenProps, type TableIconButtonProps, type TableLayoutProps, type TableProps, type TableSkeletonProps, type TableSortProps, type TableStatusProps,
} from "./components/table";
import { Tabs, TabsList, TabsPanel, TabsTab, type TabsListProps, type TabsPanelProps, type TabsProps, type TabsTabProps } from "./components/tabs";

export const text: string = cx("bui-button", undefined);

export function Buttons({ variant, className }: { variant: ButtonProps["variant"]; className?: string | undefined }) {
  const element = React.useRef<HTMLElement>(null), native = React.useRef<HTMLButtonElement>(null), box = React.useRef<HTMLDivElement>(null);
  return (
    <>
      <Button>Save</Button>
      <Button variant={variant} className={className}>Save</Button>
      <Button variant="soft" />
      <Button variant="outline" />
      <Button variant="ghost" />
      <Button ref={element} />
      <Button ref={native} />
      <Button ref={(button: HTMLButtonElement | null) => button?.click()} />
      <Button ref={box} nativeButton={false} render={<div />} />
      <Button render={(props, state) => <button {...props} hidden={state.disabled} />} />
      <Button className={(state) => (state.disabled ? "off" : undefined)} style={(state) => ({ opacity: state.disabled ? 0.5 : 1 })} />
      <Button type="submit" name="action" value="save" disabled focusableWhenDisabled aria-label="Save" data-own="1" style={{ marginTop: 4 }} />
      <Button onClick={(event) => { event.preventBaseUIHandler(); event.currentTarget.blur(); }} />
      <BaseMenu.Trigger render={<Button variant="soft" />}>Open</BaseMenu.Trigger>
      {/* @ts-expect-error a value that the CSS does not have */}
      <Button variant="sotf" />
      {/* @ts-expect-error the filled button has no name: leave variant out */}
      <Button variant="solid" />
      {/* @ts-expect-error only buttons in a group have it */}
      <Button iconOnly />
      {/* @ts-expect-error no such prop */}
      <Button size="small" />
      {/* @ts-expect-error the state has no such field */}
      <Button className={(state) => state.pressed} />
    </>
  );
}

export function Inputs() {
  const [value, setValue] = React.useState("");
  const element = React.useRef<HTMLElement>(null), native = React.useRef<HTMLInputElement>(null);
  return (
    <>
      <Input value={value} onValueChange={setValue} aria-label="Search" />
      <Input defaultValue="Forest house" onValueChange={(next, details) => { if (next === "") details.cancel(); details.event.preventDefault(); }} />
      <Input onChange={(event) => setValue(event.target.value)} onKeyDown={(event) => event.key} />
      <Input ref={element} />
      <Input ref={native} />
      <Input ref={(input: HTMLInputElement | null) => input?.select()} />
      <Input type="number" min={1} required readOnly disabled name="amount" autoComplete="off" placeholder="12" style={{ width: 80 }} />
      <Input className={(state) => (state.valid === false ? "wrong" : "")} render={<textarea rows={3} />} />
      {/* @ts-expect-error the element can be another one, so it is an HTMLElement */}
      <Input ref={(input) => input?.select()} />
      {/* @ts-expect-error invalid belongs to a Field */}
      <Input invalid />
      {/* @ts-expect-error the value is text */}
      <Input onValueChange={(next: number) => next} />
    </>
  );
}

export function Fields() {
  const field = React.useRef<HTMLDivElement>(null), label = React.useRef<HTMLLabelElement>(null), description = React.useRef<HTMLParagraphElement>(null), error = React.useRef<HTMLDivElement>(null);
  const element = React.useRef<HTMLElement>(null), actions = React.useRef<BaseField.Root.Actions>(null);
  return (
    <Field ref={field} name="email" invalid dirty touched disabled validationMode="onChange" validationDebounceTime={200} validate={(value) => (value ? null : ["Enter it.", "It is short."])} actionsRef={actions} className={(state) => (state.valid ? "fine" : undefined)}>
      <FieldLabel ref={label} nativeLabel={false} render={<div />}>Email</FieldLabel>
      <FieldControl type="email" required onValueChange={(value) => value.trim()} />
      <FieldDescription ref={description} className="mine">We never share it.</FieldDescription>
      <FieldError ref={error} match="valueMissing">Enter your email.</FieldError>
      <FieldError match />
      <FieldLabel ref={element} />
      <FieldLabel ref={(label: HTMLElement | null) => label?.click()} />
      <FieldItem disabled><FieldLabel>One</FieldLabel></FieldItem>
      {/* @ts-expect-error not a field of ValidityState */}
      <FieldError match="missing" />
      {/* @ts-expect-error not one of the modes */}
      <Field validationMode="always" />
    </Field>
  );
}

export function Checkboxes({ some }: { some: boolean }) {
  const [checked, setChecked] = React.useState(false);
  const box = React.useRef<HTMLElement>(null), label = React.useRef<HTMLLabelElement>(null);
  return (
    <CheckboxLabel ref={label} className="mine" style={{ gap: 4 }} onClick={(event) => event.currentTarget.htmlFor}>
      <Checkbox ref={box} checked={checked} indeterminate={some} onCheckedChange={(next, details) => { if (details.reason === "none") setChecked(next); details.cancel(); }} name="all" value="yes" uncheckedValue="no" required readOnly disabled parent />
      <Checkbox defaultChecked indicator={<b>x</b>} className={(state) => (state.indeterminate ? "some" : undefined)} aria-label="News" render={<div />} />
      {/* @ts-expect-error the mark is `indicator` */}
      <Checkbox>x</Checkbox>
      {/* @ts-expect-error there is one size */}
      <Checkbox size="small" />
      {/* @ts-expect-error native, so it has no state */}
      <CheckboxLabel className={() => "x"} />
      {/* @ts-expect-error native, and always a label */}
      <CheckboxLabel render={<div />} />
    </CheckboxLabel>
  );
}

export function NativeSelects() {
  const [value, setValue] = React.useState("a");
  const select = React.useRef<HTMLSelectElement>(null);
  return (
    <>
      <NativeSelect ref={select} value={value} onChange={(event) => setValue(event.target.value)} name="plan" required disabled aria-label="Plan" className={(state) => (state.valid ? "fine" : undefined)}><option>a</option></NativeSelect>
      <NativeSelect ref={(element) => element?.showPicker()} size="small" icon={<svg />} wrapper={{ className: "mine", style: { width: 80 }, title: "Plan" }} />
      <NativeSelect multiple htmlSize={4} defaultValue={["a", "b"]} onChange={(event) => [...event.target.selectedOptions].map((option) => option.value)} />
      {/* @ts-expect-error the number of HTML is `htmlSize` */}
      <NativeSelect size={4} />
      {/* @ts-expect-error a value that the CSS does not have */}
      <NativeSelect size="large" />
      {/* @ts-expect-error with `multiple` it would pass only the first value */}
      <NativeSelect onValueChange={(next: string) => next} />
      {/* @ts-expect-error it is always a select */}
      <NativeSelect render={<input />} />
    </>
  );
}

export function KeysAndSpinners() {
  const key = React.useRef<HTMLElement>(null), span = React.useRef<HTMLSpanElement>(null);
  return (
    <>
      <KbdGroup ref={key}><Kbd ref={key} size="small" variant="raised" title="Control">Ctrl</Kbd><Kbd size="large" variant="plain"><KbdHidden ref={span}>Command</KbdHidden></Kbd></KbdGroup>
      <KbdGroup render={<span />} /><KbdGroup render={(props) => <span {...props} />} />
      <SpinnerStatus ref={span} orientation="vertical"><Spinner ref={span} size="small" tone="current" style={{ margin: 2 }} /><SpinnerHidden ref={span}>Loading</SpinnerHidden></SpinnerStatus>
      {/* @ts-expect-error the default size has no name */}
      <Kbd size="medium" />
      {/* @ts-expect-error a value that the CSS does not have */}
      <Kbd variant="soft" />
      {/* @ts-expect-error a key is a `kbd`; only the group can be another element */}
      <Kbd render={<span />} />
      {/* @ts-expect-error a value that the CSS does not have */}
      <Spinner tone="danger" />
      {/* @ts-expect-error the layout belongs to SpinnerStatus */}
      <Spinner orientation="vertical" />
      {/* @ts-expect-error beside each other has no name */}
      <SpinnerStatus orientation="horizontal" />
    </>
  );
}

const dialog = createDialogHandle<{ id: string }>();
export function Dialogs({ container }: { container: HTMLElement | null }) {
  const [open, setOpen] = React.useState(false);
  const popup = React.useRef<HTMLDivElement>(null), title = React.useRef<HTMLHeadingElement>(null), first = React.useRef<HTMLInputElement>(null);
  return (
    <>
      <DialogTrigger handle={dialog} payload={{ id: "1" }} render={<Button variant="soft" />} nativeButton>Open</DialogTrigger>
      {/* @ts-expect-error the handle says what the payload is */}
      <DialogTrigger handle={dialog} payload="1" />
      <Dialog handle={dialog} open={open} onOpenChange={(next, details) => { if (details.reason === "escape-key") details.cancel(); else setOpen(next); }} onOpenChangeComplete={(next) => !next} modal="trap-focus" disablePointerDismissal>
        {({ payload }) => (
          <DialogPopup ref={popup} className={(state) => (state.nested ? "inner" : undefined)} backdrop={{ className: "dim", forceRender: true }} portal={{ container, keepMounted: true }} initialFocus={first} finalFocus={() => true}>
            <DialogTitle ref={title} render={<h3 />}>{payload?.id}</DialogTitle>
            <DialogDescription render={<div />}>Text</DialogDescription>
            <DialogActions className="mine"><DialogClose render={<Button />} onClick={(event) => event.preventBaseUIHandler()}>Close</DialogClose></DialogActions>
          </DialogPopup>
        )}
      </Dialog>
      <Dialog><DialogPopup backdrop={false} /></Dialog>
      {/* @ts-expect-error props, or false: there is one without asking */}
      <DialogPopup backdrop={true} />
      {/* @ts-expect-error it is in the middle of the page */}
      <DialogPopup side="top" />
      {/* @ts-expect-error a prop of Dialog */}
      <DialogPopup modal={false} />
      {/* @ts-expect-error native, so it has no state */}
      <DialogActions className={() => "x"} />
    </>
  );
}

const menu = createMenuHandle();
export function Menus({ container }: { container: React.RefObject<HTMLElement | null> }) {
  const [sort, setSort] = React.useState("date");
  const popup = React.useRef<HTMLDivElement>(null), item = React.useRef<HTMLElement>(null), link = React.useRef<HTMLAnchorElement>(null);
  return (
    <Menu handle={menu} defaultOpen onOpenChange={(open, details) => (open ? details.cancel() : details.reason)} modal={false} loopFocus>
      <MenuTrigger openOnHover delay={100} disabled render={<Button />}>Edit</MenuTrigger>
      <MenuPopup ref={popup} side="right" align="end" sideOffset={4} alignOffset={2} arrow className={(state) => state.side} positioner={{ collisionPadding: 8, className: "mine" }} portal={{ container }} finalFocus={popup}>
        <MenuGroup><MenuGroupLabel>Project</MenuGroupLabel><MenuItem ref={item} tone="danger" label="Delete" closeOnClick={false} onClick={(event) => event.preventBaseUIHandler()}>Delete</MenuItem></MenuGroup>
        <MenuSeparator orientation="vertical" />
        <MenuLinkItem ref={(element: Element | null) => element?.scrollIntoView()} href="/docs" target="_blank" tone="danger" closeOnClick render={<a ref={link} />}>Docs</MenuLinkItem>
        <MenuCheckboxItem checked onCheckedChange={(checked, details) => (checked ? details.cancel() : undefined)} indicator="on">Grid</MenuCheckboxItem>
        <MenuRadioGroup value={sort} onValueChange={setSort}><MenuRadioItem value="name" indicator={<b />} disabled>Name</MenuRadioItem></MenuRadioGroup>
        <MenuSubmenu closeParentOnEsc><MenuSubmenuTrigger icon={<svg />} openOnHover={false} className={(state) => (state.open ? "on" : undefined)}>More</MenuSubmenuTrigger><MenuSubmenuPopup arrow sideOffset={0} /></MenuSubmenu>
      </MenuPopup>
      {/* @ts-expect-error a value that the CSS does not have */}
      <MenuItem tone="warning" />
      {/* @ts-expect-error a mark can only be on an item that has a state */}
      <MenuItem indicator="x" />
      {/* @ts-expect-error a radio item needs its value */}
      <MenuRadioItem>Name</MenuRadioItem>
      {/* @ts-expect-error not a side */}
      <MenuPopup side="middle" />
      {/* @ts-expect-error a submenu opens inside its menu, so it is never modal */}
      <MenuSubmenu modal />
      {/* @ts-expect-error the look is on the Button given with `render` */}
      <MenuTrigger variant="soft" />
    </Menu>
  );
}

const hint = createTooltipHandle<number>();
export function Tooltips() {
  const popup = React.useRef<HTMLDivElement>(null);
  return (
    <TooltipProvider delay={200} closeDelay={0} timeout={400}>
      <Tooltip handle={hint} trackCursorAxis="x" disabled={false} onOpenChange={(open, details) => (open ? details.cancel() : undefined)}>{({ payload }) => <TooltipPopup>{payload?.toFixed(1)}</TooltipPopup>}</Tooltip>
      <Tooltip defaultOpen><TooltipTrigger delay={0} closeOnClick={false} aria-label="Save" render={<Button variant="ghost" />}>S</TooltipTrigger><TooltipPopup ref={popup} side="inline-end" align="start" sideOffset={2} alignOffset={1} arrow className={(state) => (state.open ? "on" : undefined)} positioner={{ sticky: true }} portal={{ keepMounted: true }} /></Tooltip>
      {/* @ts-expect-error not one of the axes */}
      <Tooltip trackCursorAxis="z" />
      {/* @ts-expect-error an arrow is there or not */}
      <TooltipPopup arrow="big" />
      {/* @ts-expect-error a delay belongs to the trigger or to the provider */}
      <TooltipPopup delay={100} />
    </TooltipProvider>
  );
}

/** Each props type fits its component, so an app can wrap a part. */
export const wrapped = {
  Button: (props: ButtonProps) => <Button {...props} />,
  Input: (props: InputProps) => <Input {...props} />,
  Field: (props: FieldProps) => <Field {...props} />,
  FieldLabel: (props: FieldLabelProps) => <FieldLabel {...props} />,
  FieldDescription: (props: FieldDescriptionProps) => <FieldDescription {...props} />,
  FieldError: (props: FieldErrorProps) => <FieldError {...props} />,
  Checkbox: (props: CheckboxProps) => <Checkbox {...props} />,
  CheckboxLabel: (props: CheckboxLabelProps) => <CheckboxLabel {...props} />,
  NativeSelect: (props: NativeSelectProps) => <NativeSelect {...props} />,
  Kbd: (props: KbdProps) => <Kbd {...props} />,
  KbdGroup: (props: KbdGroupProps) => <KbdGroup {...props} />,
  KbdHidden: (props: KbdHiddenProps) => <KbdHidden {...props} />,
  Spinner: (props: SpinnerProps) => <Spinner {...props} />,
  SpinnerStatus: (props: SpinnerStatusProps) => <SpinnerStatus {...props} />,
  SpinnerHidden: (props: SpinnerHiddenProps) => <SpinnerHidden {...props} />,
  DialogPopup: (props: DialogPopupProps) => <DialogPopup {...props} />,
  DialogTitle: (props: DialogTitleProps) => <DialogTitle {...props} />,
  DialogDescription: (props: DialogDescriptionProps) => <DialogDescription {...props} />,
  DialogActions: (props: DialogActionsProps) => <DialogActions {...props} />,
  MenuPopup: (props: MenuPopupProps) => <MenuPopup {...props} />,
  MenuSubmenuPopup: (props: MenuSubmenuPopupProps) => <MenuSubmenuPopup {...props} />,
  MenuItem: (props: MenuItemProps) => <MenuItem {...props} />,
  MenuLinkItem: (props: MenuLinkItemProps) => <MenuLinkItem {...props} />,
  MenuCheckboxItem: (props: MenuCheckboxItemProps) => <MenuCheckboxItem {...props} />,
  MenuRadioItem: (props: MenuRadioItemProps) => <MenuRadioItem {...props} />,
  MenuSubmenuTrigger: (props: MenuSubmenuTriggerProps) => <MenuSubmenuTrigger {...props} />,
  MenuGroupLabel: (props: MenuGroupLabelProps) => <MenuGroupLabel {...props} />,
  MenuSeparator: (props: MenuSeparatorProps) => <MenuSeparator {...props} />,
  TooltipPopup: (props: TooltipPopupProps) => <TooltipPopup {...props} />,
};

/* ---------- package c2: select, combobox, tabs, table ---------- */

type Person = { id: number; name: string };
export function Selects({ people, container }: { people: Person[]; container: HTMLElement | null }) {
  const [plan, setPlan] = React.useState<"free" | "team">("free"), [owner, setOwner] = React.useState<Person | null>(null);
  const trigger = React.useRef<HTMLButtonElement>(null), popup = React.useRef<HTMLDivElement>(null), item = React.useRef<HTMLElement>(null);
  return (
    <>
      <Select items={{ free: "Free", team: "Team" }} value={plan} onValueChange={(next, details) => { if (details.reason === "item-press" && next) setPlan(next); else details.cancel(); }} open onOpenChange={(open, details) => (open ? details.cancel() : details.reason)} name="plan" required readOnly modal={false}>
        <SelectTrigger ref={trigger} icon={<svg />} aria-label="Plan" className={(state) => (state.open ? "on" : undefined)} onClick={(event) => event.preventBaseUIHandler()}><SelectValue placeholder="Choose">{(value: string) => value}</SelectValue></SelectTrigger>
        <SelectPopup ref={popup} aria-label="Plans" side="inline-end" align="start" sideOffset={2} alignOffset={1} alignItemWithTrigger className={(state) => state.side} positioner={{ collisionPadding: 8, className: "mine" }} portal={{ container }} finalFocus={trigger}>
          <SelectGroup><SelectGroupLabel className="mine">Paid</SelectGroupLabel><SelectItem ref={item} value="team" label="Team" disabled indicator={<b>on</b>} className={(state) => (state.selected ? "on" : undefined)} render={<a />}>Team</SelectItem></SelectGroup>
          <SelectSeparator orientation="horizontal" />
        </SelectPopup>
      </Select>
      <Select value={owner} onValueChange={setOwner} itemToStringLabel={(person) => person.name} itemToStringValue={(person) => String(person.id)} isItemEqualToValue={(a, b) => a.id === b.id}>{people.map((person) => <SelectItem key={person.id} value={person}>{person.name}</SelectItem>)}</Select>
      <Select multiple defaultValue={people} onValueChange={(next) => next.map((person) => person.name.trim())} />
      <Select<Person, true> multiple value={[]} onValueChange={(next) => next[0]?.id} />
      {/* @ts-expect-error one value, or none, is no list */}
      <Select defaultValue="free" onValueChange={(next) => next.map(String)} />
      {/* @ts-expect-error it can be null */}
      <Select defaultValue="free" onValueChange={(next) => next.trim()} />
      {/* @ts-expect-error a list with `multiple` */}
      <Select multiple defaultValue={people} value={people[0]} />
      {/* @ts-expect-error there is one look */}
      <SelectTrigger variant="outline" />
      {/* @ts-expect-error not a side */}
      <SelectPopup side="none" />
      {/* @ts-expect-error Base UI's portal of a select has no such prop */}
      <SelectPopup portal={{ keepMounted: true }} />
    </>
  );
}

export function Comboboxes({ people, container }: { people: Person[]; container: React.RefObject<HTMLElement | null> }) {
  const [owner, setOwner] = React.useState<Person | null>(null), [text, setText] = React.useState("");
  const input = React.useRef<HTMLInputElement>(null), button = React.useRef<HTMLButtonElement>(null), div = React.useRef<HTMLDivElement>(null);
  const { contains } = useComboboxFilter({ sensitivity: "base", locale: "tr" });
  return (
    <>
      <Combobox items={people} value={owner} onValueChange={setOwner} inputValue={text} onInputValueChange={(next, details) => { if (details.reason === "input-change") setText(next); }} filter={(person, query) => contains(person.name, query)} itemToStringLabel={(person) => person.name} isItemEqualToValue={(a, b) => a.id === b.id} autoHighlight limit={5} onOpenChange={(open, details) => (open ? details.cancel() : details.reason)}>
        <ComboboxInputGroup ref={div} className={(state) => (state.open ? "on" : undefined)}><ComboboxInput ref={input} placeholder="Nobody" aria-label="Owner" /><ComboboxClear ref={button} keepMounted aria-label="Nobody" className={(state) => (state.visible ? "on" : undefined)}>x</ComboboxClear><ComboboxTrigger ref={button} aria-label="People" /></ComboboxInputGroup>
        <ComboboxPopup ref={div} side="top" align="end" sideOffset={2} alignOffset={1} className={(state) => state.side} positioner={{ anchor: div }} portal={{ container, keepMounted: true }} initialFocus={input}>
          <ComboboxEmpty ref={div} className="mine">No one.</ComboboxEmpty>
          <ComboboxList>{(person: Person, index: number) => <ComboboxItem ref={div} key={person.id} index={index} value={person} indicator={null} className={(state) => (state.highlighted ? "on" : undefined)}>{person.name}</ComboboxItem>}</ComboboxList>
        </ComboboxPopup>
      </Combobox>
      <Combobox multiple defaultValue={["Fig"]} items={["Fig", "Pear"]} onValueChange={(next) => next.map((fruit) => fruit.trim())}>
        <ComboboxChips ref={div} aria-label="Chosen"><ComboboxValue>{(chosen: string[]) => chosen.map((fruit) => <ComboboxChip ref={div} key={fruit} className={(state) => (state.disabled ? "off" : undefined)}>{fruit}<ComboboxChipRemove ref={button} aria-label={`Remove ${fruit}`}>x</ComboboxChipRemove></ComboboxChip>)}</ComboboxValue></ComboboxChips>
        <ComboboxValueTrigger ref={button} aria-label="Fruit"><b>Pick</b></ComboboxValueTrigger>
        <ComboboxPopup aria-label="Fruit"><ComboboxSearch ref={input} aria-label="Search" /><ComboboxGroup items={["Fig"]}><ComboboxGroupLabel>Soft</ComboboxGroupLabel><ComboboxCollection>{(fruit: string) => <ComboboxItem value={fruit}>{fruit}</ComboboxItem>}</ComboboxCollection></ComboboxGroup><ComboboxSeparator /></ComboboxPopup>
      </Combobox>
      {/* @ts-expect-error only the app knows what it removes */}
      <ComboboxChipRemove />
      {/* @ts-expect-error a list with `multiple` */}
      <Combobox multiple defaultValue={["Fig"]} onValueChange={(next) => next.trim()} />
      {/* @ts-expect-error the value can be null */}
      <Combobox defaultValue="Fig" onValueChange={(next) => next.trim()} />
      {/* @ts-expect-error of a select only */}
      <ComboboxPopup alignItemWithTrigger />
      {/* @ts-expect-error an arrow has no look here */}
      <ComboboxPopup arrow />
    </>
  );
}

export function Tabbed() {
  const [tab, setTab] = React.useState("profile");
  const div = React.useRef<HTMLDivElement>(null), button = React.useRef<HTMLButtonElement>(null), element = React.useRef<HTMLElement>(null);
  return (
    <Tabs ref={div} value={tab} onValueChange={(next, details) => { if (details.activationDirection === "left") details.cancel(); else setTab(next); }} orientation="vertical" className={(state) => state.orientation}>
      <TabsList ref={div} activateOnFocus loopFocus={false} aria-label="Account">
        <TabsTab ref={button} value="profile" className={(state) => (state.active ? "on" : undefined)} onClick={(event) => event.preventBaseUIHandler()}>Profile</TabsTab>
        <TabsTab ref={element} value={2} disabled nativeButton={false} render={<div />}>Billing</TabsTab>
      </TabsList>
      <TabsPanel ref={div} value="profile" keepMounted className={(state) => (state.hidden ? "off" : undefined)}>Text</TabsPanel>
      {/* @ts-expect-error a tab needs its value */}
      <TabsTab>Profile</TabsTab>
      {/* @ts-expect-error a panel too */}
      <TabsPanel>Text</TabsPanel>
      {/* @ts-expect-error a prop of the list */}
      <Tabs activateOnFocus />
      {/* @ts-expect-error there is one look */}
      <TabsList variant="line" />
    </Tabs>
  );
}

export function Tables() {
  const table = React.useRef<HTMLTableElement>(null), div = React.useRef<HTMLDivElement>(null), span = React.useRef<HTMLSpanElement>(null), cell = React.useRef<HTMLTableCellElement>(null), button = React.useRef<HTMLButtonElement>(null);
  return (
    <TableLayout ref={div} className="mine">
      <TableBar ref={div}><TableStatus ref={span} role="status">2 orders</TableStatus></TableBar>
      <Table ref={table} caption={<b>Orders</b>} striped density="compact" lines="both" sticky="column" box={{ style: { maxHeight: 200 }, className: "mine", "aria-busy": true }} style={{ minWidth: 760 }} onClick={(event) => event.currentTarget.rows}>
        <thead><tr><th scope="col" aria-sort="ascending" data-align="end"><TableSort ref={button} sorted="asc" onClick={(event) => event.currentTarget.blur()}>Total</TableSort><TableSort sorted={false} /><TableHidden ref={span}>Actions</TableHidden></th></tr></thead>
        <tbody><tr data-selected=""><td data-fit=""><TableIconButton ref={button} aria-label="Details" aria-expanded>›</TableIconButton><TableSkeleton ref={span} style={{ width: 40 }} /></td></tr><tr><TableDetail ref={cell} colSpan={2} /><TableEmpty ref={cell} colSpan={2} /></tr></tbody>
      </Table>
      {/* @ts-expect-error a table has a name */}
      <Table />
      {/* @ts-expect-error the default density has no name */}
      <Table caption="Orders" density="normal" />
      {/* @ts-expect-error one of the two */}
      <Table caption="Orders" sticky />
      {/* @ts-expect-error native, so it has no state */}
      <Table caption="Orders" className={() => "x"} />
      {/* @ts-expect-error the words of `aria-sort` are for the head of the column */}
      <TableSort sorted="ascending" />
      {/* @ts-expect-error an icon says nothing to a screen reader */}
      <TableIconButton>›</TableIconButton>
    </TableLayout>
  );
}

export const wrappedC2 = {
  SelectTrigger: (props: SelectTriggerProps) => <SelectTrigger {...props} />,
  SelectPopup: (props: SelectPopupProps) => <SelectPopup {...props} />,
  SelectItem: (props: SelectItemProps) => <SelectItem {...props} />,
  SelectGroupLabel: (props: SelectGroupLabelProps) => <SelectGroupLabel {...props} />,
  SelectSeparator: (props: SelectSeparatorProps) => <SelectSeparator {...props} />,
  ComboboxInputGroup: (props: ComboboxInputGroupProps) => <ComboboxInputGroup {...props} />,
  ComboboxInput: (props: ComboboxInputProps) => <ComboboxInput {...props} />,
  ComboboxClear: (props: ComboboxClearProps) => <ComboboxClear {...props} />,
  ComboboxTrigger: (props: ComboboxTriggerProps) => <ComboboxTrigger {...props} />,
  ComboboxValueTrigger: (props: ComboboxValueTriggerProps) => <ComboboxValueTrigger {...props} />,
  ComboboxSearch: (props: ComboboxSearchProps) => <ComboboxSearch {...props} />,
  ComboboxPopup: (props: ComboboxPopupProps) => <ComboboxPopup {...props} />,
  ComboboxEmpty: (props: ComboboxEmptyProps) => <ComboboxEmpty {...props} />,
  ComboboxItem: (props: ComboboxItemProps) => <ComboboxItem {...props} />,
  ComboboxGroupLabel: (props: ComboboxGroupLabelProps) => <ComboboxGroupLabel {...props} />,
  ComboboxSeparator: (props: ComboboxSeparatorProps) => <ComboboxSeparator {...props} />,
  ComboboxChips: (props: ComboboxChipsProps) => <ComboboxChips {...props} />,
  ComboboxChip: (props: ComboboxChipProps) => <ComboboxChip {...props} />,
  ComboboxChipRemove: (props: ComboboxChipRemoveProps) => <ComboboxChipRemove {...props} />,
  Tabs: (props: TabsProps) => <Tabs {...props} />,
  TabsList: (props: TabsListProps) => <TabsList {...props} />,
  TabsTab: (props: TabsTabProps) => <TabsTab {...props} />,
  TabsPanel: (props: TabsPanelProps) => <TabsPanel {...props} />,
  Table: (props: TableProps) => <Table {...props} />,
  TableLayout: (props: TableLayoutProps) => <TableLayout {...props} />,
  TableBar: (props: TableBarProps) => <TableBar {...props} />,
  TableStatus: (props: TableStatusProps) => <TableStatus {...props} />,
  TableHidden: (props: TableHiddenProps) => <TableHidden {...props} />,
  TableSkeleton: (props: TableSkeletonProps) => <TableSkeleton {...props} />,
  TableEmpty: (props: TableEmptyProps) => <TableEmpty {...props} />,
  TableDetail: (props: TableDetailProps) => <TableDetail {...props} />,
  TableSort: (props: TableSortProps) => <TableSort {...props} />,
  TableIconButton: (props: TableIconButtonProps) => <TableIconButton {...props} />,
};
