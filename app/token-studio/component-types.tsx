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
// Package d
import { ButtonGroup, ButtonGroupButton, ButtonGroupDivider, ButtonGroupText, type ButtonGroupButtonProps, type ButtonGroupDividerProps, type ButtonGroupProps, type ButtonGroupTextProps } from "./components/button-group";
import { CheckboxGroup, CheckboxGroupItem, type CheckboxGroupItemProps, type CheckboxGroupProps } from "./components/checkbox-group";
import { Fieldset, FieldsetLegend, type FieldsetLegendProps, type FieldsetProps } from "./components/fieldset";
import { Form, type FormProps } from "./components/form";
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput, type InputGroupAddonProps, type InputGroupButtonProps, type InputGroupProps } from "./components/input-group";
import { NumberField, NumberFieldDecrement, NumberFieldGroup, NumberFieldIncrement, NumberFieldInput, NumberFieldScrubArea, type NumberFieldDecrementProps, type NumberFieldGroupProps, type NumberFieldIncrementProps, type NumberFieldInputProps, type NumberFieldScrubAreaProps } from "./components/number-field";
import { OTPField, OTPFieldInput, OTPFieldSeparator, type OTPFieldInputProps, type OTPFieldProps, type OTPFieldSeparatorProps } from "./components/otp-field";
import { Radio, RadioGroup, RadioLabel, type RadioGroupProps, type RadioLabelProps, type RadioProps } from "./components/radio-group";
import { Slider, SliderControl, SliderHeader, SliderLabel, SliderThumb, SliderValue, type SliderControlProps, type SliderHeaderProps, type SliderProps, type SliderThumbProps } from "./components/slider";
import { Switch, SwitchLabel, type SwitchLabelProps, type SwitchProps } from "./components/switch";
import { Textarea, TextareaCount, TextareaFooter, type TextareaCountProps, type TextareaFooterProps, type TextareaProps } from "./components/textarea";
import { Toggle, type ToggleProps } from "./components/toggle";
import { ToggleGroup, ToggleGroupItem, type ToggleGroupItemProps, type ToggleGroupProps } from "./components/toggle-group";
import {
  Toolbar, ToolbarButton, ToolbarGroup, ToolbarInput, ToolbarLink, ToolbarSeparator, ToolbarToggle, ToolbarToggleGroup,
  type ToolbarButtonProps, type ToolbarGroupProps, type ToolbarInputProps, type ToolbarLinkProps, type ToolbarProps, type ToolbarSeparatorProps, type ToolbarToggleGroupProps, type ToolbarToggleProps,
} from "./components/toolbar";
import {
  AlertDialog, AlertDialogActions, AlertDialogClose, AlertDialogConfirm, AlertDialogDescription, AlertDialogPopup, AlertDialogTitle, AlertDialogTrigger, createAlertDialogHandle,
  type AlertDialogActionsProps, type AlertDialogConfirmProps, type AlertDialogDescriptionProps, type AlertDialogPopupProps, type AlertDialogTitleProps,
} from "./components/alert-dialog";
import {
  Autocomplete, AutocompleteCollection, AutocompleteEmpty, AutocompleteGroup, AutocompleteGroupLabel, AutocompleteInput, AutocompleteItem, AutocompleteList, AutocompletePopup, AutocompleteSeparator, useAutocompleteFilter,
  type AutocompleteEmptyProps, type AutocompleteGroupLabelProps, type AutocompleteInputProps, type AutocompleteItemProps, type AutocompletePopupProps, type AutocompleteSeparatorProps,
} from "./components/autocomplete";
import {
  ContextMenu, ContextMenuArea, ContextMenuCheckboxItem, ContextMenuGroup, ContextMenuGroupLabel, ContextMenuItem, ContextMenuLinkItem, ContextMenuPopup, ContextMenuRadioGroup, ContextMenuRadioItem, ContextMenuSeparator, ContextMenuSubmenu, ContextMenuSubmenuPopup, ContextMenuSubmenuTrigger, ContextMenuTrigger,
  type ContextMenuAreaProps, type ContextMenuPopupProps,
} from "./components/context-menu";
import {
  createDrawerHandle, Drawer, DrawerActions, DrawerClose, DrawerDescription, DrawerPopup, DrawerTitle, DrawerTrigger,
  type DrawerActionsProps, type DrawerDescriptionProps, type DrawerPopupProps, type DrawerProps, type DrawerTitleProps,
} from "./components/drawer";
import {
  Menubar, MenubarCheckboxItem, MenubarGroup, MenubarGroupLabel, MenubarItem, MenubarLinkItem, MenubarMenu, MenubarPopup, MenubarRadioGroup, MenubarRadioItem, MenubarSeparator, MenubarSubmenu, MenubarSubmenuPopup, MenubarSubmenuTrigger, MenubarTrigger,
  type MenubarProps, type MenubarTriggerProps,
} from "./components/menubar";
import {
  NavigationMenu, NavigationMenuContent, NavigationMenuItem, NavigationMenuLink, NavigationMenuLinkDescription, NavigationMenuLinkTitle, NavigationMenuList, NavigationMenuPopup, NavigationMenuTrigger, NavigationMenuTriggerLink,
  type NavigationMenuContentProps, type NavigationMenuLinkDescriptionProps, type NavigationMenuLinkProps, type NavigationMenuLinkTitleProps, type NavigationMenuListProps, type NavigationMenuPopupProps, type NavigationMenuProps, type NavigationMenuTriggerLinkProps, type NavigationMenuTriggerProps,
} from "./components/navigation-menu";
import {
  createPopoverHandle, Popover, PopoverClose, PopoverDescription, PopoverPopup, PopoverTitle, PopoverTrigger,
  type PopoverCloseProps, type PopoverDescriptionProps, type PopoverPopupProps, type PopoverTitleProps,
} from "./components/popover";
import {
  createPreviewCardHandle, PreviewCard, PreviewCardDescription, PreviewCardPopup, PreviewCardTitle, PreviewCardTrigger,
  type PreviewCardDescriptionProps, type PreviewCardPopupProps, type PreviewCardTitleProps, type PreviewCardTriggerProps,
} from "./components/preview-card";
import {
  createToastManager, Toast, ToastAction, ToastClose, ToastDescription, ToastProvider, ToastText, ToastTitle, ToastViewport, useToastManager,
  type ToastActionProps, type ToastCloseProps, type ToastDescriptionProps, type ToastProps, type ToastTextProps, type ToastTitleProps, type ToastViewportProps,
} from "./components/toast";

/* Package f */
import { Accordion, AccordionItem, AccordionPanel, AccordionTrigger, type AccordionItemProps, type AccordionPanelProps, type AccordionProps, type AccordionTriggerProps } from "./components/accordion";
import { Collapsible, CollapsiblePanel, CollapsibleTrigger, type CollapsiblePanelProps, type CollapsibleProps, type CollapsibleTriggerProps } from "./components/collapsible";
import { Avatar, AvatarFallback, AvatarImage, type AvatarFallbackProps, type AvatarImageProps, type AvatarProps } from "./components/avatar";
import { Progress, ProgressLabel, ProgressTrack, ProgressValue, type ProgressLabelProps, type ProgressProps, type ProgressTrackProps, type ProgressValueProps } from "./components/progress";
import { Meter, MeterLabel, MeterTrack, MeterValue, type MeterLabelProps, type MeterProps, type MeterTrackProps, type MeterValueProps } from "./components/meter";
import { ScrollArea, type ScrollAreaProps } from "./components/scroll-area";
import { Separator, type SeparatorProps } from "./components/separator";
import {
  Card, CardAction, CardBody, CardContent, CardDescription, CardFooter, CardHeader, CardLink, CardMedia, CardTitle,
  type CardActionProps, type CardBodyProps, type CardContentProps, type CardDescriptionProps, type CardFooterProps, type CardHeaderProps, type CardLinkProps, type CardMediaProps, type CardProps, type CardTitleProps,
} from "./components/card";
import {
  Item, ItemActions, ItemChevron, ItemContent, ItemDescription, ItemFooter, ItemGroup, ItemHeader, ItemImage, ItemMedia, ItemTitle,
  type ItemActionsProps, type ItemChevronProps, type ItemContentProps, type ItemDescriptionProps, type ItemFooterProps, type ItemGroupProps, type ItemHeaderProps, type ItemImageProps, type ItemMediaProps, type ItemProps, type ItemTitleProps,
} from "./components/item";
import { Badge, BadgeDot, BadgeHidden, BadgeRemove, BadgeText, type BadgeDotProps, type BadgeHiddenProps, type BadgeProps, type BadgeRemoveProps, type BadgeTextProps } from "./components/badge";
import { Alert, AlertAction, AlertActions, AlertClose, AlertContent, AlertDescription, AlertTitle, type AlertActionProps, type AlertActionsProps, type AlertCloseProps, type AlertContentProps, type AlertDescriptionProps, type AlertProps, type AlertTitleProps } from "./components/alert";
import { Empty, EmptyActions, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle, type EmptyActionsProps, type EmptyDescriptionProps, type EmptyHeaderProps, type EmptyMediaProps, type EmptyProps, type EmptyTitleProps } from "./components/empty";
import { Skeleton, SkeletonHidden, SkeletonRow, SkeletonStack, type SkeletonHiddenProps, type SkeletonProps, type SkeletonRowProps, type SkeletonStackProps } from "./components/skeleton";
import {
  Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbMenuButton, BreadcrumbPage, BreadcrumbSeparator, BreadcrumbText,
  type BreadcrumbItemProps, type BreadcrumbLinkProps, type BreadcrumbListProps, type BreadcrumbMenuButtonProps, type BreadcrumbPageProps, type BreadcrumbProps, type BreadcrumbSeparatorProps, type BreadcrumbTextProps,
} from "./components/breadcrumb";
import { Pagination, PaginationGap, PaginationLink, PaginationList, PaginationSize, PaginationStatus, PaginationText, type PaginationGapProps, type PaginationLinkProps, type PaginationListProps, type PaginationProps, type PaginationSizeProps, type PaginationStatusProps, type PaginationTextProps } from "./components/pagination";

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

type Tag = { id: number; value: string };
export function Autocompletes({ tags, container }: { tags: Tag[]; container: HTMLElement | null }) {
  const [text, setText] = React.useState("");
  const input = React.useRef<HTMLInputElement>(null), box = React.useRef<HTMLDivElement>(null);
  const { contains } = useAutocompleteFilter({ sensitivity: "base" });
  return (
    <>
      <Autocomplete items={tags} value={text} onValueChange={(value, details) => { if (details.reason === "input-change") setText(value.trim()); else details.cancel(); }} itemToStringValue={(tag) => tag.value} filter={(tag, query) => contains(tag.value, query)} mode="both" autoHighlight="always" limit={5} openOnInputClick name="tag" required readOnly disabled>
        <AutocompleteInput ref={input} placeholder="Tag" aria-label="Tag" className={(state) => (state.open ? "on" : undefined)} render={<textarea />} />
        <AutocompletePopup ref={box} side="top" align="end" sideOffset={2} alignOffset={1} positioner={{ collisionPadding: 8 }} portal={{ container }} className={(state) => (state.empty ? "none" : undefined)}>
          <AutocompleteEmpty ref={box} className="mine">None.</AutocompleteEmpty>
          <AutocompleteList>{(tag: Tag) => <AutocompleteItem key={tag.id} ref={box} value={tag} disabled className={(state) => (state.highlighted ? "lit" : undefined)} onClick={(event) => event.preventBaseUIHandler()}>{tag.value}</AutocompleteItem>}</AutocompleteList>
          <AutocompleteGroup items={tags}><AutocompleteGroupLabel ref={box}>All</AutocompleteGroupLabel><AutocompleteCollection>{(tag: Tag) => <AutocompleteItem key={tag.id} value={tag} />}</AutocompleteCollection></AutocompleteGroup>
          <AutocompleteSeparator ref={box} />
        </AutocompletePopup>
      </Autocomplete>
      {/* @ts-expect-error the items say what the filter gets */}
      <Autocomplete items={tags} filter={(tag: number) => tag > 1} />
      {/* @ts-expect-error the value is text; for a choice from a list there is Combobox */}
      <Autocomplete items={tags} value={tags[0]} />
      {/* @ts-expect-error not one of the modes */}
      <Autocomplete items={tags} mode="filter" />
      {/* @ts-expect-error it has no arrow */}
      <AutocompletePopup arrow />
      {/* @ts-expect-error nothing is checked, so there is no mark */}
      <AutocompleteItem indicator="x" />
    </>
  );
}

export function ContextMenus({ container }: { container: HTMLElement | null }) {
  const area = React.useRef<HTMLDivElement>(null);
  return (
    <ContextMenu disabled={false} onOpenChange={(open, details) => (open ? details.cancel() : details.reason)}>
      <ContextMenuTrigger ref={area} render={<figure />}><b>Photo</b></ContextMenuTrigger>
      <ContextMenuArea ref={area} className={(state) => (state.open ? "on" : undefined)}>Here</ContextMenuArea>
      <ContextMenuPopup ref={area} aria-label="Photo" side="right" align="end" sideOffset={2} alignOffset={1} positioner={{ sticky: true }} portal={{ container }}>
        <ContextMenuGroup><ContextMenuGroupLabel>Edit</ContextMenuGroupLabel><ContextMenuItem tone="danger">Delete</ContextMenuItem><ContextMenuLinkItem href="/">Home</ContextMenuLinkItem></ContextMenuGroup>
        <ContextMenuSeparator />
        <ContextMenuCheckboxItem indicator="on">Grid</ContextMenuCheckboxItem>
        <ContextMenuRadioGroup value="a"><ContextMenuRadioItem value="a">A</ContextMenuRadioItem></ContextMenuRadioGroup>
        <ContextMenuSubmenu><ContextMenuSubmenuTrigger icon="+">More</ContextMenuSubmenuTrigger><ContextMenuSubmenuPopup arrow /></ContextMenuSubmenu>
      </ContextMenuPopup>
      {/* @ts-expect-error it opens at the pointer, so an arrow has nothing to point at */}
      <ContextMenuPopup arrow />
      {/* @ts-expect-error it is always modal */}
      <ContextMenu modal={false} />
      {/* @ts-expect-error a value that the CSS does not have */}
      <ContextMenuItem tone="warning" />
    </ContextMenu>
  );
}

export function Menubars() {
  const bar = React.useRef<HTMLDivElement>(null), trigger = React.useRef<HTMLButtonElement>(null);
  return (
    <Menubar ref={bar} aria-label="Editor" orientation="vertical" modal={false} loopFocus disabled className={(state) => state.orientation}>
      <MenubarMenu onOpenChange={(open, details) => (open ? details.cancel() : undefined)}>
        <MenubarTrigger ref={trigger} disabled className={(state) => (state.open ? "on" : undefined)} onClick={(event) => event.preventBaseUIHandler()}>File</MenubarTrigger>
        <MenubarPopup side="right" align="start" arrow>
          <MenubarGroup><MenubarGroupLabel>Page</MenubarGroupLabel><MenubarItem tone="danger">Delete</MenubarItem><MenubarLinkItem href="/">Home</MenubarLinkItem></MenubarGroup>
          <MenubarSeparator />
          <MenubarCheckboxItem defaultChecked>Grid</MenubarCheckboxItem>
          <MenubarRadioGroup><MenubarRadioItem value={1}>One</MenubarRadioItem></MenubarRadioGroup>
          <MenubarSubmenu><MenubarSubmenuTrigger>More</MenubarSubmenuTrigger><MenubarSubmenuPopup /></MenubarSubmenu>
        </MenubarPopup>
      </MenubarMenu>
      {/* the payload of a handle is typed through our trigger */}
      <MenubarTrigger handle={createMenuHandle<number>()} payload={1} />
      {/* @ts-expect-error the handle says what the payload is */}
      <MenubarTrigger handle={createMenuHandle<number>()} payload="1" />
      {/* @ts-expect-error not a direction */}
      <Menubar orientation="diagonal" />
      {/* @ts-expect-error the bar has the looks, not the trigger */}
      <MenubarTrigger variant="soft" />
    </Menubar>
  );
}

const removal = createAlertDialogHandle<{ id: string }>();
export function AlertDialogs({ container }: { container: HTMLElement | null }) {
  const [open, setOpen] = React.useState(false);
  const popup = React.useRef<HTMLDivElement>(null), title = React.useRef<HTMLHeadingElement>(null), text = React.useRef<HTMLParagraphElement>(null), button = React.useRef<HTMLButtonElement>(null);
  return (
    <>
      <AlertDialogTrigger handle={removal} payload={{ id: "1" }} render={<Button variant="outline" />}>Delete</AlertDialogTrigger>
      {/* @ts-expect-error the handle says what the payload is */}
      <AlertDialogTrigger handle={removal} payload="1" />
      <AlertDialog handle={removal} open={open} onOpenChange={(next, details) => (details.reason === "escape-key" ? details.cancel() : setOpen(next))}>
        {({ payload }) => (
          <AlertDialogPopup ref={popup} backdrop={{ className: "dim", forceRender: true }} portal={{ container }} initialFocus={button} className={(state) => (state.nested ? "inner" : undefined)}>
            <AlertDialogTitle ref={title} render={<h3 />}>{payload?.id}</AlertDialogTitle>
            <AlertDialogDescription ref={text}>For everyone.</AlertDialogDescription>
            <AlertDialogActions ref={popup}>
              <AlertDialogClose render={<Button variant="ghost" />}>Keep it</AlertDialogClose>
              <AlertDialogConfirm ref={button} disabled onClick={(event) => event.preventBaseUIHandler()} className={(state) => (state.disabled ? "off" : undefined)}>Delete</AlertDialogConfirm>
              <AlertDialogConfirm nativeButton={false} render={<div />} />
            </AlertDialogActions>
          </AlertDialogPopup>
        )}
      </AlertDialog>
      <AlertDialogPopup backdrop={false} />
      {/* @ts-expect-error it is always modal */}
      <AlertDialog modal={false} />
      {/* @ts-expect-error a press outside never closes it, so there is nothing to switch off */}
      <AlertDialog disablePointerDismissal />
      {/* @ts-expect-error it is the red button */}
      <AlertDialogConfirm variant="soft" />
      {/* @ts-expect-error native, so it has no state */}
      <AlertDialogActions className={() => "x"} />
    </>
  );
}

const filters = createDrawerHandle<number>();
export function Drawers({ container }: { container: HTMLElement | null }) {
  const [snap, setSnap] = React.useState<DrawerProps["snapPoint"]>(0.5);
  const popup = React.useRef<HTMLDivElement>(null);
  return (
    <>
      <DrawerTrigger handle={filters} payload={1}>Filters</DrawerTrigger>
      <Drawer handle={filters} swipeDirection="right" modal={false} snapPoints={[0.5, 1]} snapPoint={snap} onSnapPointChange={(next, details) => { setSnap(next); details.cancel(); }} onOpenChange={(open, details) => (details.reason === "swipe" ? details.cancel() : open)}>
        {({ payload }) => (
          <DrawerPopup ref={popup} backdrop={{ className: "dim" }} portal={{ container }} viewport={{ className: "mine", ref: popup }} className={(state) => state.swipeDirection}>
            <DrawerTitle>{payload?.toFixed()}</DrawerTitle><DrawerDescription>Newest first.</DrawerDescription>
            <DrawerActions className="mine"><DrawerClose render={<Button />}>Done</DrawerClose></DrawerActions>
          </DrawerPopup>
        )}
      </Drawer>
      <DrawerPopup backdrop={false} />
      {/* @ts-expect-error the edge is the `swipeDirection` of Drawer, and it is called `down` */}
      <Drawer swipeDirection="bottom" />
      {/* @ts-expect-error the edge belongs to Drawer */}
      <DrawerPopup side="left" />
      {/* @ts-expect-error props, not a class */}
      <DrawerPopup viewport="mine" />
    </>
  );
}

const release = createPopoverHandle<string>();
export function Popovers({ container }: { container: HTMLElement | null }) {
  const popup = React.useRef<HTMLDivElement>(null), title = React.useRef<HTMLHeadingElement>(null), close = React.useRef<HTMLButtonElement>(null);
  return (
    <>
      <PopoverTrigger handle={release} payload="1.2" openOnHover delay={100} render={<Button />}>Details</PopoverTrigger>
      <Popover handle={release} modal="trap-focus" onOpenChange={(open, details) => (details.reason === "outside-press" ? details.cancel() : open)}>
        {({ payload }) => (
          <PopoverPopup ref={popup} side="left" align="start" sideOffset={2} alignOffset={1} arrow backdrop={{}} positioner={{ anchor: popup }} portal={{ container }} initialFocus={close} className={(state) => state.side}>
            <PopoverTitle ref={title} render={<h3 />}>{payload?.trim()}</PopoverTitle><PopoverDescription>Yesterday.</PopoverDescription><PopoverClose ref={close} render={<Button variant="soft" />}>Got it</PopoverClose>
          </PopoverPopup>
        )}
      </Popover>
      {/* @ts-expect-error props: there is none without asking */}
      <PopoverPopup backdrop={true} />
      {/* @ts-expect-error not a side */}
      <PopoverPopup side="center" />
      {/* @ts-expect-error the look is on the Button given with `render` */}
      <PopoverClose variant="soft" />
    </>
  );
}

const person = createPreviewCardHandle<{ name: string }>();
export function PreviewCards({ container }: { container: HTMLElement | null }) {
  const link = React.useRef<HTMLAnchorElement>(null), popup = React.useRef<HTMLDivElement>(null), title = React.useRef<HTMLElement>(null);
  return (
    <>
      <PreviewCardTrigger ref={link} handle={person} payload={{ name: "Ada" }} href="/ada" delay={100} closeDelay={0} className={(state) => (state.open ? "on" : undefined)} render={<a data-router="" />}>Ada</PreviewCardTrigger>
      {/* @ts-expect-error the handle says what the payload is */}
      <PreviewCardTrigger handle={person} payload="Ada" />
      <PreviewCard handle={person} onOpenChange={(open, details) => (open ? details.cancel() : undefined)}>
        {({ payload }) => <PreviewCardPopup ref={popup} side="top" align="start" sideOffset={2} arrow positioner={{ sticky: true }} portal={{ container }}><PreviewCardTitle ref={title}>{payload?.name}</PreviewCardTitle><PreviewCardDescription title="Bio">Text</PreviewCardDescription></PreviewCardPopup>}
      </PreviewCard>
      {/* @ts-expect-error it is not modal, so it has no backdrop */}
      <PreviewCardPopup backdrop={{}} />
      {/* @ts-expect-error native, so it is always a `strong` */}
      <PreviewCardTitle render={<h2 />} />
    </>
  );
}

export function NavigationMenus({ container }: { container: HTMLElement | null }) {
  const [value, setValue] = React.useState<"product" | null>(null);
  const nav = React.useRef<HTMLElement>(null), list = React.useRef<HTMLUListElement>(null), trigger = React.useRef<HTMLButtonElement>(null), link = React.useRef<HTMLAnchorElement>(null), box = React.useRef<HTMLDivElement>(null);
  return (
    <NavigationMenu ref={nav} aria-label="Site" orientation="vertical" delay={100} closeDelay={0} value={value} onValueChange={(next, details) => { if (details.reason === "link-press") details.cancel(); else setValue(next); }} className={(state) => (state.open ? "on" : undefined)}>
      <NavigationMenuList ref={list}>
        <NavigationMenuItem value="product">
          <NavigationMenuTrigger ref={trigger} icon={<svg />} disabled className={(state) => (state.open ? "on" : undefined)}>Product</NavigationMenuTrigger>
          <NavigationMenuContent ref={box} keepMounted><NavigationMenuLink ref={link} href="/tokens" active closeOnClick render={<a data-router="" />}><NavigationMenuLinkTitle>Tokens</NavigationMenuLinkTitle><NavigationMenuLinkDescription>Color.</NavigationMenuLinkDescription></NavigationMenuLink></NavigationMenuContent>
        </NavigationMenuItem>
        <NavigationMenuItem><NavigationMenuTriggerLink ref={link} href="/pricing" active>Pricing</NavigationMenuTriggerLink></NavigationMenuItem>
      </NavigationMenuList>
      <NavigationMenuPopup ref={nav} side="right" align="start" sideOffset={2} alignOffset={1} positioner={{ collisionPadding: 8 }} portal={{ container }} />
      {/* @ts-expect-error the controlled value says what the next one is */}
      <NavigationMenu value={value} onValueChange={(next: number | null) => next} />
      {/* @ts-expect-error it has no arrow */}
      <NavigationMenuPopup arrow />
      {/* @ts-expect-error a link opens nothing, so it has no icon */}
      <NavigationMenuTriggerLink icon="+" />
      {/* @ts-expect-error a trigger is no link */}
      <NavigationMenuTrigger href="/" />
    </NavigationMenu>
  );
}

const outside = createToastManager<{ by: string }>();
export function Toasts({ container }: { container: HTMLElement | null }) {
  const manager = useToastManager<{ by: string }>();
  const box = React.useRef<HTMLDivElement>(null), button = React.useRef<HTMLButtonElement>(null);
  const save = async () => {
    const id = manager.add({ title: "Saved", type: "success", priority: "high", timeout: 0, data: { by: "Ada" }, actionProps: { children: "Undo", onClick: () => manager.close(id) } });
    manager.update(id, { title: "Saved again" });
    const name: string = await manager.promise(Promise.resolve("a.png"), { loading: "Uploading", success: (file) => ({ title: file.toUpperCase() }), error: "Failed" });
    // @ts-expect-error the data has another type
    outside.add({ data: { by: 1 } });
    return name;
  };
  return (
    <ToastProvider toastManager={outside} limit={2} timeout={4000}>
      <Button onClick={save}>Save</Button>
      <ToastViewport ref={box} className={(state) => (state.expanded ? "on" : undefined)} portal={{ container }} onFocus={(event) => event.currentTarget.id} />
      <ToastViewport>
        {(toast) => (
          <Toast ref={box} key={toast.id} toast={toast} swipeDirection={["left", "up"]} className={(state) => state.type}>
            <ToastText ref={box}><ToastTitle render={<h3 />} /><ToastDescription>{toast.description}</ToastDescription></ToastText><ToastAction ref={button} /><ToastClose ref={button} aria-label="Close" />
          </Toast>
        )}
      </ToastViewport>
      {/* @ts-expect-error a function: the toasts are drawn one by one */}
      <ToastViewport><p>Nothing</p></ToastViewport>
      {/* @ts-expect-error it draws the toast it is given */}
      <Toast>Saved</Toast>
      {/* @ts-expect-error the kind of a toast is its `type`, given to `add` */}
      <Toast toast={{ id: "a" }} tone="success" />
    </ToastProvider>
  );
}

/* Package f: display and navigation. */
/** A router's link and a framework's image, with types of their own. */
const Link = React.forwardRef<HTMLAnchorElement, Omit<React.ComponentPropsWithoutRef<"a">, "href"> & { to: string }>(function Link({ to, ...props }, ref) { return <a ref={ref} href={to} {...props} />; });
const Image = ({ src, alt, ...props }: Omit<React.ComponentPropsWithoutRef<"img">, "src" | "alt"> & { src: { url: string }; alt: string }) => React.createElement("img", { src: src.url, alt, ...props });

export function Disclosures() {
  const [open, setOpen] = React.useState<("billing" | "team")[]>(["billing"]);
  const box = React.useRef<HTMLDivElement>(null), trigger = React.useRef<HTMLElement>(null), button = React.useRef<HTMLButtonElement>(null), heading = React.useRef<HTMLHeadingElement>(null);
  const anyValues: AccordionProps = { defaultValue: [1, "two"] };
  return (
    <>
      <Accordion ref={box} value={open} onValueChange={(value, details) => { if (details.reason === "trigger-press") setOpen(value); details.cancel(); }} multiple keepMounted hiddenUntilFound className={(state) => (state.value.includes("team") ? "wide" : undefined)}>
        <AccordionItem ref={box} value="billing" disabled onOpenChange={(next, details) => (next ? details.cancel() : undefined)} className={(state) => (state.open ? "on" : undefined)}>
          <AccordionTrigger ref={trigger} header={{ render: <h2 />, ref: heading, className: "mine" }} icon={<svg aria-hidden />} onClick={(event) => event.preventBaseUIHandler()}>Billing</AccordionTrigger>
          <AccordionPanel ref={box} keepMounted style={{ opacity: 1 }}>Once a month.</AccordionPanel>
        </AccordionItem>
      </Accordion>
      <Accordion defaultValue={[1, 2]} onValueChange={(value) => value.map((one) => one.toFixed())} />
      <Accordion {...anyValues} />
      <Collapsible ref={box} defaultOpen onOpenChange={(next, details) => (next ? details.cancel() : undefined)}><CollapsibleTrigger ref={button} icon={null}>More</CollapsibleTrigger><CollapsiblePanel ref={box} hiddenUntilFound>Text</CollapsiblePanel></Collapsible>
      {/* @ts-expect-error the values are a list, for one open item too */}
      <Accordion value="billing" />
      {/* @ts-expect-error the values are of one type */}
      <Accordion value={open} onValueChange={(value: number[]) => value} />
      {/* @ts-expect-error the heading has props of its own */}
      <AccordionTrigger level={2} />
      {/* @ts-expect-error it is open or not */}
      <Collapsible open="yes" />
      {/* @ts-expect-error the arrow is on the trigger */}
      <CollapsiblePanel icon={<svg />} />
    </>
  );
}

export function Measures() {
  const root = React.useRef<HTMLDivElement>(null), text = React.useRef<HTMLSpanElement>(null), image = React.useRef<HTMLImageElement>(null);
  return (
    <>
      <Avatar ref={text} aria-hidden><AvatarImage ref={image} src="/deniz.jpg" alt="Deniz" keepMounted onLoadingStatusChange={(status) => status === "loaded"} render={<Image src={{ url: "/deniz.jpg" }} alt="Deniz" />} /><AvatarFallback ref={text} className={(state) => (state.imageLoadingStatus === "error" ? "off" : undefined)}>DA</AvatarFallback></Avatar>
      <Progress ref={root} value={null} min={0} max={8} format={{ style: "unit", unit: "megabyte" }} locale="en" getAriaValueText={(formatted, value) => `${formatted} ${value}`}><ProgressLabel ref={text}>Upload</ProgressLabel><ProgressValue ref={text}>{(formatted, value) => (value === null ? "Starting" : formatted)}</ProgressValue><ProgressTrack ref={root} /></Progress>
      <Meter ref={root} value={6} max={8}><MeterLabel ref={text}>Seats</MeterLabel><MeterValue ref={text}>{(_, value) => value.toFixed()}</MeterValue><MeterTrack ref={root} className="mine"><i /></MeterTrack></Meter>
      <ScrollArea ref={root} scrollbars="vertical" fade viewport={{ ref: root, role: "region", "aria-label": "Notes", onScroll: (event) => event.currentTarget.scrollTop }} overflowEdgeThreshold={4} className={(state) => (state.hasOverflowY ? "long" : undefined)}>Text</ScrollArea>
      <Separator ref={root} orientation="vertical" aria-hidden render={<li />} />
      {/* @ts-expect-error it has to say how far it is, or `null` */}
      <Progress />
      {/* @ts-expect-error a measurement is always known */}
      <Meter value={null} />
      {/* @ts-expect-error the text is its own or a function's */}
      <ProgressValue>40%</ProgressValue>
      {/* @ts-expect-error the CSS has no tone for it */}
      <Meter value={6} tone="danger" />
      {/* @ts-expect-error both bars are there when it is left out */}
      <ScrollArea scrollbars="both" />
      {/* @ts-expect-error not a direction */}
      <Separator orientation="diagonal" />
      {/* @ts-expect-error there is one size */}
      <Avatar size="small" />
    </>
  );
}

export function Surfaces() {
  const element = React.useRef<HTMLElement>(null), box = React.useRef<HTMLDivElement>(null), heading = React.useRef<HTMLHeadingElement>(null), link = React.useRef<HTMLAnchorElement>(null), image = React.useRef<HTMLImageElement>(null);
  const text = React.useRef<HTMLSpanElement>(null), paragraph = React.useRef<HTMLParagraphElement>(null), button = React.useRef<HTMLButtonElement>(null), arrow = React.useRef<SVGSVGElement>(null);
  return (
    <>
      <Card ref={element} size="small" orientation="horizontal" variant="elevated" divided render={<form action="/save" />} onSubmit={(event) => event.preventDefault()}>
        <CardMedia ref={image} src="/hills.jpg" alt="" /><CardMedia alt="Hills" render={<Image src={{ url: "/hills.jpg" }} alt="Hills" />} />
        <CardBody><CardHeader ref={element}><CardTitle ref={heading} render={<h2 />}><CardLink ref={link} render={<Link to="/walk" />}>Walk</CardLink></CardTitle><CardDescription>14 km</CardDescription><CardAction render={<Button variant="ghost" />}>Save</CardAction></CardHeader><CardContent ref={box} /><CardFooter ref={element} /></CardBody>
      </Card>
      <ItemGroup divided><li><Item ref={box} size="small" variant="filled" render={(props) => <div {...props} />}><ItemHeader /><ItemMedia variant="icon"><ItemImage alt="" /></ItemMedia><ItemContent render={<span />}><ItemTitle ref={text}>Walk</ItemTitle><ItemDescription>14 km</ItemDescription></ItemContent><ItemActions><ItemChevron ref={arrow} strokeWidth={2} /></ItemActions><ItemFooter /></Item></li></ItemGroup>
      <Badge ref={text} size="large" variant="soft" tone="success" render={<a href="/paid" />}><BadgeDot /><BadgeText>Paid</BadgeText><BadgeHidden>today</BadgeHidden></Badge><BadgeRemove ref={button} aria-label="Remove Paid" onClick={(event) => event.currentTarget.blur()} />
      <Alert ref={box} role="alert" shape="banner" variant="solid" tone="danger" icon={false}><AlertContent><AlertTitle ref={paragraph} render={<h2 />}>Not saved</AlertTitle><AlertDescription render={<div />} /><AlertActions><AlertAction ref={button} disabled>Again</AlertAction><AlertAction render={<Link to="/help" />}>Help</AlertAction></AlertActions></AlertContent><AlertClose ref={button} aria-label="Close" /></Alert>
      <Empty size="small" variant="filled"><EmptyMedia variant="icon" /><EmptyHeader role="status"><EmptyTitle ref={heading} render={<h2 />} /><EmptyDescription ref={paragraph} /></EmptyHeader><EmptyActions /></Empty>
      <SkeletonStack aria-hidden><SkeletonRow><Skeleton ref={text} shape="circle" animation="none" style={{ width: 40 }} /></SkeletonRow><SkeletonHidden>Loading</SkeletonHidden></SkeletonStack>
      {/* @ts-expect-error a picture says what it shows, or "" */}
      <CardMedia src="/hills.jpg" />
      {/* @ts-expect-error a picture says what it shows, or "" */}
      <ItemImage src="/hills.jpg" />
      {/* @ts-expect-error above each other has no name */}
      <Card orientation="vertical" />
      {/* @ts-expect-error it is always a header; Card itself takes `render` */}
      <CardHeader render={<div />} />
      {/* @ts-expect-error native, so it has no state */}
      <Card className={() => "x"} />
      {/* @ts-expect-error a value that the CSS does not have */}
      <Item variant="ghost" />
      {/* @ts-expect-error a value that the CSS does not have */}
      <ItemMedia variant="outline" />
      {/* @ts-expect-error the filled badge has no name: leave variant out */}
      <Badge variant="solid" />
      {/* @ts-expect-error nor has its color */}
      <Badge tone="primary" />
      {/* @ts-expect-error what does it remove? */}
      <BadgeRemove />
      {/* @ts-expect-error a value that the CSS does not have */}
      <Alert tone="neutral" />
      {/* @ts-expect-error it is always a button */}
      <AlertClose render={<a href="/help" />} />
      {/* @ts-expect-error the tile is of the media */}
      <Empty variant="icon" />
      {/* @ts-expect-error a value that the CSS does not have */}
      <Skeleton shape="square" />
      {/* @ts-expect-error the size is in `style` or `className` */}
      <Skeleton width={40} />
    </>
  );
}

export function Navigation() {
  const element = React.useRef<HTMLElement>(null), link = React.useRef<HTMLAnchorElement>(null), button = React.useRef<HTMLButtonElement>(null), item = React.useRef<HTMLLIElement>(null);
  return (
    <>
      <Breadcrumb ref={element} aria-label="Path"><BreadcrumbList><BreadcrumbItem ref={item}><BreadcrumbLink ref={link} render={<Link to="/" />}><BreadcrumbText>Home</BreadcrumbText></BreadcrumbLink></BreadcrumbItem><BreadcrumbSeparator ref={item}>/</BreadcrumbSeparator><BreadcrumbItem><Menu><MenuTrigger render={<BreadcrumbMenuButton ref={button} aria-label="Hidden pages" />}>…</MenuTrigger></Menu></BreadcrumbItem><BreadcrumbItem><BreadcrumbPage>Tokens</BreadcrumbPage></BreadcrumbItem></BreadcrumbList></Breadcrumb>
      <Pagination ref={element} size="small" variant="outline"><PaginationSize>Rows <NativeSelect /></PaginationSize><PaginationStatus role="status">Page 1 of 9</PaginationStatus><PaginationList><li><PaginationLink ref={link} href="/2" current disabled={false} iconOnly aria-label="Page 2" rel="prev"><PaginationText>2</PaginationText></PaginationLink></li><li><PaginationLink render={<Link to="/3" />} /><PaginationLink render={<button type="button" />} disabled /></li><li><PaginationGap /></li></PaginationList></Pagination>
      {/* @ts-expect-error a page is a link; a menu of steps has BreadcrumbMenuButton */}
      <BreadcrumbPage render={<a href="/docs" />} />
      {/* @ts-expect-error the current page is BreadcrumbPage */}
      <BreadcrumbLink current />
      {/* @ts-expect-error a value that the CSS does not have */}
      <Pagination size="large" />
      {/* @ts-expect-error the pages are links that the app writes */}
      <Pagination count={9} />
      {/* @ts-expect-error yes or no: it writes "page" */}
      <PaginationLink current="page" />
    </>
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
  AlertDialogPopup: (props: AlertDialogPopupProps) => <AlertDialogPopup {...props} />,
  AlertDialogTitle: (props: AlertDialogTitleProps) => <AlertDialogTitle {...props} />,
  AlertDialogDescription: (props: AlertDialogDescriptionProps) => <AlertDialogDescription {...props} />,
  AlertDialogActions: (props: AlertDialogActionsProps) => <AlertDialogActions {...props} />,
  AlertDialogConfirm: (props: AlertDialogConfirmProps) => <AlertDialogConfirm {...props} />,
  AutocompleteInput: (props: AutocompleteInputProps) => <AutocompleteInput {...props} />,
  AutocompletePopup: (props: AutocompletePopupProps) => <AutocompletePopup {...props} />,
  AutocompleteEmpty: (props: AutocompleteEmptyProps) => <AutocompleteEmpty {...props} />,
  AutocompleteItem: (props: AutocompleteItemProps) => <AutocompleteItem {...props} />,
  AutocompleteGroupLabel: (props: AutocompleteGroupLabelProps) => <AutocompleteGroupLabel {...props} />,
  AutocompleteSeparator: (props: AutocompleteSeparatorProps) => <AutocompleteSeparator {...props} />,
  ContextMenuArea: (props: ContextMenuAreaProps) => <ContextMenuArea {...props} />,
  ContextMenuPopup: (props: ContextMenuPopupProps) => <ContextMenuPopup {...props} />,
  Drawer: (props: DrawerProps) => <Drawer {...props} />,
  DrawerPopup: (props: DrawerPopupProps) => <DrawerPopup {...props} />,
  DrawerTitle: (props: DrawerTitleProps) => <DrawerTitle {...props} />,
  DrawerDescription: (props: DrawerDescriptionProps) => <DrawerDescription {...props} />,
  DrawerActions: (props: DrawerActionsProps) => <DrawerActions {...props} />,
  Menubar: (props: MenubarProps) => <Menubar {...props} />,
  MenubarTrigger: (props: MenubarTriggerProps) => <MenubarTrigger {...props} />,
  NavigationMenu: (props: NavigationMenuProps) => <NavigationMenu {...props} />,
  NavigationMenuList: (props: NavigationMenuListProps) => <NavigationMenuList {...props} />,
  NavigationMenuTrigger: (props: NavigationMenuTriggerProps) => <NavigationMenuTrigger {...props} />,
  NavigationMenuTriggerLink: (props: NavigationMenuTriggerLinkProps) => <NavigationMenuTriggerLink {...props} />,
  NavigationMenuContent: (props: NavigationMenuContentProps) => <NavigationMenuContent {...props} />,
  NavigationMenuLink: (props: NavigationMenuLinkProps) => <NavigationMenuLink {...props} />,
  NavigationMenuLinkTitle: (props: NavigationMenuLinkTitleProps) => <NavigationMenuLinkTitle {...props} />,
  NavigationMenuLinkDescription: (props: NavigationMenuLinkDescriptionProps) => <NavigationMenuLinkDescription {...props} />,
  NavigationMenuPopup: (props: NavigationMenuPopupProps) => <NavigationMenuPopup {...props} />,
  PopoverPopup: (props: PopoverPopupProps) => <PopoverPopup {...props} />,
  PopoverTitle: (props: PopoverTitleProps) => <PopoverTitle {...props} />,
  PopoverDescription: (props: PopoverDescriptionProps) => <PopoverDescription {...props} />,
  PopoverClose: (props: PopoverCloseProps) => <PopoverClose {...props} />,
  PreviewCardTrigger: (props: PreviewCardTriggerProps) => <PreviewCardTrigger {...props} />,
  PreviewCardPopup: (props: PreviewCardPopupProps) => <PreviewCardPopup {...props} />,
  PreviewCardTitle: (props: PreviewCardTitleProps) => <PreviewCardTitle {...props} />,
  PreviewCardDescription: (props: PreviewCardDescriptionProps) => <PreviewCardDescription {...props} />,
  Toast: (props: ToastProps) => <Toast {...props} />,
  ToastText: (props: ToastTextProps) => <ToastText {...props} />,
  ToastTitle: (props: ToastTitleProps) => <ToastTitle {...props} />,
  ToastDescription: (props: ToastDescriptionProps) => <ToastDescription {...props} />,
  ToastAction: (props: ToastActionProps) => <ToastAction {...props} />,
  ToastClose: (props: ToastCloseProps) => <ToastClose {...props} />,
  ToastViewport: (props: ToastViewportProps) => <ToastViewport {...props} />,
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

/* ---------- package d: forms and actions ---------- */

export function Groups() {
  const div = React.useRef<HTMLDivElement>(null), button = React.useRef<HTMLButtonElement>(null), span = React.useRef<HTMLSpanElement>(null), input = React.useRef<HTMLInputElement>(null);
  return (
    <>
      <ButtonGroup ref={div} size="small" orientation="vertical" className="mine" aria-label="Copies"><ButtonGroupButton ref={button} variant="soft" iconOnly aria-label="Fewer" className={(state) => (state.disabled ? "off" : undefined)} onClick={(event) => event.preventBaseUIHandler()} /><ButtonGroupText ref={span}>2</ButtonGroupText><ButtonGroupDivider ref={span} /></ButtonGroup>
      <MenuTrigger render={<ButtonGroupButton iconOnly variant="outline" />} />
      <InputGroup ref={div} className="mine"><InputGroupInput ref={input} type="search" onValueChange={(value) => value.trim()} /><InputGroupAddon ref={span} variant="filled" aria-hidden>$</InputGroupAddon><InputGroupAddon ref={div} align="block"><InputGroupButton ref={button} end iconOnly variant="ghost" className={(state) => (state.disabled ? "off" : undefined)} /></InputGroupAddon></InputGroup>
      {/* @ts-expect-error the default size has no name */}
      <ButtonGroup size="medium" />
      {/* @ts-expect-error beside each other has no name */}
      <ButtonGroup orientation="horizontal" />
      {/* @ts-expect-error the size is that of the group */}
      <ButtonGroupButton size="small" />
      {/* @ts-expect-error a value that the CSS does not have */}
      <ButtonGroupButton variant="solid" />
      {/* @ts-expect-error native, so it has no state */}
      <ButtonGroupText className={() => "x"} />
      {/* @ts-expect-error the frame takes its state from the control */}
      <InputGroup disabled />
      {/* @ts-expect-error a value that the CSS does not have */}
      <InputGroupAddon align="end" />
      {/* @ts-expect-error a value that the CSS does not have */}
      <InputGroupAddon variant="outline" />
    </>
  );
}

type View = "list" | "map";
export function Toggles() {
  const [view, setView] = React.useState<readonly View[]>(["list"]);
  const button = React.useRef<HTMLButtonElement>(null), div = React.useRef<HTMLDivElement>(null), link = React.useRef<HTMLAnchorElement>(null), input = React.useRef<HTMLInputElement>(null);
  return (
    <>
      <Toggle ref={button} pressed onPressedChange={(pressed, details) => (pressed ? details.cancel() : undefined)} className={(state) => (state.pressed ? "on" : undefined)} render={<span />} nativeButton={false}>Pin</Toggle>
      <Toggle<View> defaultPressed value="map" />
      <ToggleGroup ref={div} value={view} onValueChange={(next, details) => { const kept: View[] = next; if (kept.length) setView(kept); else details.cancel(); }} multiple orientation="vertical" loopFocus={false} className={(state) => (state.multiple ? "many" : undefined)}><ToggleGroupItem<View> ref={button} value="list">List</ToggleGroupItem></ToggleGroup>
      <Toolbar ref={div} orientation="vertical" loopFocus aria-label="Text" className={(state) => state.orientation}>
        <ToolbarGroup ref={div} disabled><ToolbarButton ref={button} focusableWhenDisabled={false} render={<Button />} onClick={(event) => event.preventBaseUIHandler()} /></ToolbarGroup>
        <ToolbarSeparator ref={div} orientation="horizontal" />
        <ToolbarToggleGroup<View> ref={div} value={view} onValueChange={(next) => setView(next)}><ToolbarToggle<View> ref={button} value="map" className={(state) => (state.pressed ? "on" : undefined)} /></ToolbarToggleGroup>
        <ToolbarToggle pressed={false} onPressedChange={(pressed, details) => (pressed ? details.cancel() : undefined)} disabled render={<span />} nativeButton={false} />
        <ToolbarInput ref={input} defaultValue={12} readOnly aria-label="Page" /><ToolbarLink ref={link} href="/help" render={<a />}>Help</ToolbarLink>
        <MenuTrigger render={<ToolbarButton />}>More</MenuTrigger>
      </Toolbar>
      {/* @ts-expect-error not one of its values */}
      <Toggle<View> value="grid" />
      {/* @ts-expect-error the value is an array, also of one */}
      <ToggleGroup value="list" />
      {/* @ts-expect-error the type of the values is that of `value` */}
      <ToggleGroup value={view} onValueChange={(next: number[]) => next} />
      {/* @ts-expect-error a link has no such state */}
      <ToolbarLink disabled />
      {/* @ts-expect-error a toggle has `pressed` */}
      <ToolbarToggle checked />
      {/* @ts-expect-error only a ToolbarToggle can stay pressed */}
      <ToolbarButton pressed />
    </>
  );
}

export function Forms() {
  const form = React.useRef<HTMLFormElement>(null), element = React.useRef<HTMLElement>(null), native = React.useRef<HTMLFieldSetElement>(null), div = React.useRef<HTMLDivElement>(null), area = React.useRef<HTMLTextAreaElement>(null), text = React.useRef<HTMLParagraphElement>(null);
  const actions = React.useRef<import("@base-ui/react/form").Form.Actions>(null);
  return (
    <Form ref={form} errors={{ city: ["Too short.", "Unknown."] }} validationMode="onBlur" actionsRef={actions} onFormSubmit={(values: { city: string; seats: number }, details) => { values.seats.toFixed(); details.event.preventDefault(); }}>
      <Fieldset ref={native} disabled className={(state) => (state.disabled ? "off" : undefined)}><FieldsetLegend ref={div} render={<legend />}>Address</FieldsetLegend></Fieldset>
      <Fieldset ref={element} />
      <Textarea ref={area} rows={3} maxLength={80} autosize resize="none" value="a" onValueChange={(value, details) => (value ? undefined : details.cancel())} onChange={(event) => event.target.rows} className={(state) => (state.valid === false ? "wrong" : undefined)} style={{ width: 80 }} />
      <TextareaFooter ref={div}><TextareaCount ref={text} over className={(state) => (state.dirty ? "on" : undefined)} render={<div />}>1 of 80</TextareaCount></TextareaFooter>
      {/* @ts-expect-error a value has the type that the handler says */}
      <Form<{ city: string }> onFormSubmit={(values) => values.seats} />
      {/* @ts-expect-error not one of the modes */}
      <Form validationMode="always" />
      {/* @ts-expect-error invalid belongs to a Field */}
      <Fieldset invalid />
      {/* @ts-expect-error resizing is on without a prop */}
      <Textarea resize="vertical" />
      {/* @ts-expect-error it is always a textarea */}
      <Textarea render={<input />} />
      {/* @ts-expect-error the look of a count is a flag */}
      <TextareaCount over="yes" />
    </Form>
  );
}

type Plan = { id: string };
export function Values({ plans }: { plans: Plan[] }) {
  const [plan, setPlan] = React.useState<Plan | null>(null), [range, setRange] = React.useState<readonly number[]>([20, 80]), [seats, setSeats] = React.useState<number | null>(1), [rights, setRights] = React.useState<string[]>([]);
  const div = React.useRef<HTMLDivElement>(null), span = React.useRef<HTMLSpanElement>(null), input = React.useRef<HTMLInputElement>(null), button = React.useRef<HTMLButtonElement>(null), label = React.useRef<HTMLLabelElement>(null);
  return (
    <>
      <NumberField ref={div} value={seats} onValueChange={(value, details) => (details.reason === "wheel" ? details.cancel() : setSeats(value))} onValueCommitted={(value) => value?.toFixed()} min={0} step="any" format={{ style: "percent" }} inputRef={input}>
        <NumberFieldScrubArea ref={span} cursor={<b />} direction="vertical" pixelSensitivity={4}>Seats</NumberFieldScrubArea>
        <NumberFieldGroup ref={div} className={(state) => (state.scrubbing ? "on" : undefined)}><NumberFieldDecrement ref={button}>less</NumberFieldDecrement><NumberFieldInput ref={input} aria-label="Seats" /><NumberFieldIncrement ref={button} aria-label="More" /></NumberFieldGroup>
      </NumberField>
      <OTPField ref={div} length={6} mask validationType="alphanumeric" onValueComplete={(code, details) => (details.reason === "input-paste" ? code.trim() : undefined)} onValueInvalid={(code) => code.length} className={(state) => (state.complete ? "done" : undefined)}><OTPFieldInput ref={input} aria-label="Character 2 of 6" /><OTPFieldSeparator ref={div} /></OTPField>
      <CheckboxGroup ref={div} value={rights} onValueChange={(value, details) => (value.length ? setRights(value) : details.cancel())} allValues={["read"]} disabled><CheckboxGroupItem ref={label} className="mine"><Checkbox value="read" /></CheckboxGroupItem></CheckboxGroup>
      <RadioGroup<Plan | null> ref={div} value={plan} onValueChange={setPlan} orientation="horizontal" name="plan" required className={(state) => (state.readOnly ? "off" : undefined)}>{plans.map((one) => <RadioLabel ref={label} key={one.id}><Radio<Plan> ref={span} value={one} indicator={<b />} disabled className={(state) => (state.checked ? "on" : undefined)} />{one.id}</RadioLabel>)}</RadioGroup>
      <SwitchLabel ref={label}><Switch ref={span} checked onCheckedChange={(checked, details) => (checked ? details.cancel() : undefined)} name="mail" value="yes" uncheckedValue="no" required readOnly className={(state) => (state.checked ? "on" : undefined)}>on</Switch></SwitchLabel>
      <Slider ref={div} value={range} onValueChange={(value, details) => (details.activeThumbIndex ? details.cancel() : setRange(value))} orientation="vertical" minStepsBetweenValues={1}><SliderHeader ref={div}><SliderLabel>Price</SliderLabel><SliderValue>{(texts) => texts.join(" to ")}</SliderValue></SliderHeader><SliderControl ref={div}><SliderThumb ref={div} index={0} inputRef={input} getAriaLabel={(index) => `${index}`} className={(state) => (state.dragging ? "on" : undefined)} /></SliderControl></Slider>
      <Slider defaultValue={5} onValueChange={(value) => value.toFixed()} onValueCommitted={(value) => value.toFixed()} />
      {/* @ts-expect-error the root has the parts, not the glyph */}
      <NumberField cursor="x" />
      {/* @ts-expect-error a number or null */}
      <NumberField value="1" />
      {/* @ts-expect-error how many characters there are */}
      <OTPField />
      {/* @ts-expect-error an array, also of one */}
      <CheckboxGroup value="read" />
      {/* @ts-expect-error native, and always a label */}
      <CheckboxGroupItem render={<div />} />
      {/* @ts-expect-error below each other has no name */}
      <RadioGroup orientation="vertical" />
      {/* @ts-expect-error the values are plans */}
      <RadioGroup<Plan> onValueChange={(value: string) => value} />
      {/* @ts-expect-error a radio button needs its value */}
      <Radio />
      {/* @ts-expect-error the dot is `indicator` */}
      <Radio value="a">x</Radio>
      {/* @ts-expect-error there is one size */}
      <Switch size="small" />
      {/* @ts-expect-error one number in, one number out */}
      <Slider defaultValue={5} onValueChange={(value: number[]) => value} />
      {/* @ts-expect-error a thumb belongs to a value by its index */}
      <SliderThumb value={5} />
    </>
  );
}

export const wrappedForms = {
  ButtonGroup: (props: ButtonGroupProps) => <ButtonGroup {...props} />, ButtonGroupButton: (props: ButtonGroupButtonProps) => <ButtonGroupButton {...props} />, ButtonGroupDivider: (props: ButtonGroupDividerProps) => <ButtonGroupDivider {...props} />, ButtonGroupText: (props: ButtonGroupTextProps) => <ButtonGroupText {...props} />,
  InputGroup: (props: InputGroupProps) => <InputGroup {...props} />, InputGroupAddon: (props: InputGroupAddonProps) => <InputGroupAddon {...props} />, InputGroupButton: (props: InputGroupButtonProps) => <InputGroupButton {...props} />,
  Toggle: (props: ToggleProps) => <Toggle {...props} />, ToggleGroup: (props: ToggleGroupProps<View>) => <ToggleGroup {...props} />, ToggleGroupItem: (props: ToggleGroupItemProps<View>) => <ToggleGroupItem {...props} />,
  Toolbar: (props: ToolbarProps) => <Toolbar {...props} />, ToolbarGroup: (props: ToolbarGroupProps) => <ToolbarGroup {...props} />, ToolbarButton: (props: ToolbarButtonProps) => <ToolbarButton {...props} />, ToolbarLink: (props: ToolbarLinkProps) => <ToolbarLink {...props} />,
  ToolbarInput: (props: ToolbarInputProps) => <ToolbarInput {...props} />, ToolbarSeparator: (props: ToolbarSeparatorProps) => <ToolbarSeparator {...props} />, ToolbarToggleGroup: (props: ToolbarToggleGroupProps<View>) => <ToolbarToggleGroup {...props} />, ToolbarToggle: (props: ToolbarToggleProps<View>) => <ToolbarToggle {...props} />,
  Fieldset: (props: FieldsetProps) => <Fieldset {...props} />, FieldsetLegend: (props: FieldsetLegendProps) => <FieldsetLegend {...props} />, Form: (props: FormProps<{ city: string }>) => <Form {...props} />,
  Textarea: (props: TextareaProps) => <Textarea {...props} />, TextareaFooter: (props: TextareaFooterProps) => <TextareaFooter {...props} />, TextareaCount: (props: TextareaCountProps) => <TextareaCount {...props} />,
  NumberFieldGroup: (props: NumberFieldGroupProps) => <NumberFieldGroup {...props} />, NumberFieldDecrement: (props: NumberFieldDecrementProps) => <NumberFieldDecrement {...props} />, NumberFieldIncrement: (props: NumberFieldIncrementProps) => <NumberFieldIncrement {...props} />,
  NumberFieldInput: (props: NumberFieldInputProps) => <NumberFieldInput {...props} />, NumberFieldScrubArea: (props: NumberFieldScrubAreaProps) => <NumberFieldScrubArea {...props} />,
  OTPField: (props: OTPFieldProps) => <OTPField {...props} />, OTPFieldInput: (props: OTPFieldInputProps) => <OTPFieldInput {...props} />, OTPFieldSeparator: (props: OTPFieldSeparatorProps) => <OTPFieldSeparator {...props} />,
  CheckboxGroup: (props: CheckboxGroupProps) => <CheckboxGroup {...props} />, CheckboxGroupItem: (props: CheckboxGroupItemProps) => <CheckboxGroupItem {...props} />,
  RadioGroup: (props: RadioGroupProps<Plan>) => <RadioGroup {...props} />, Radio: (props: RadioProps<Plan>) => <Radio {...props} />, RadioLabel: (props: RadioLabelProps) => <RadioLabel {...props} />,
  Switch: (props: SwitchProps) => <Switch {...props} />, SwitchLabel: (props: SwitchLabelProps) => <SwitchLabel {...props} />,
  Slider: (props: SliderProps<readonly number[]>) => <Slider {...props} />, SliderHeader: (props: SliderHeaderProps) => <SliderHeader {...props} />, SliderControl: (props: SliderControlProps) => <SliderControl {...props} />, SliderThumb: (props: SliderThumbProps) => <SliderThumb {...props} />,
  /* Package f */
  Accordion: (props: AccordionProps) => <Accordion {...props} />,
  AccordionItem: (props: AccordionItemProps) => <AccordionItem {...props} />,
  AccordionTrigger: (props: AccordionTriggerProps) => <AccordionTrigger {...props} />,
  AccordionPanel: (props: AccordionPanelProps) => <AccordionPanel {...props} />,
  Collapsible: (props: CollapsibleProps) => <Collapsible {...props} />,
  CollapsibleTrigger: (props: CollapsibleTriggerProps) => <CollapsibleTrigger {...props} />,
  CollapsiblePanel: (props: CollapsiblePanelProps) => <CollapsiblePanel {...props} />,
  Avatar: (props: AvatarProps) => <Avatar {...props} />,
  AvatarImage: (props: AvatarImageProps) => <AvatarImage {...props} />,
  AvatarFallback: (props: AvatarFallbackProps) => <AvatarFallback {...props} />,
  Progress: (props: ProgressProps) => <Progress {...props} />,
  ProgressLabel: (props: ProgressLabelProps) => <ProgressLabel {...props} />,
  ProgressValue: (props: ProgressValueProps) => <ProgressValue {...props} />,
  ProgressTrack: (props: ProgressTrackProps) => <ProgressTrack {...props} />,
  Meter: (props: MeterProps) => <Meter {...props} />,
  MeterLabel: (props: MeterLabelProps) => <MeterLabel {...props} />,
  MeterValue: (props: MeterValueProps) => <MeterValue {...props} />,
  MeterTrack: (props: MeterTrackProps) => <MeterTrack {...props} />,
  ScrollArea: (props: ScrollAreaProps) => <ScrollArea {...props} />,
  Separator: (props: SeparatorProps) => <Separator {...props} />,
  Card: (props: CardProps) => <Card {...props} />,
  CardHeader: (props: CardHeaderProps) => <CardHeader {...props} />,
  CardTitle: (props: CardTitleProps) => <CardTitle {...props} />,
  CardDescription: (props: CardDescriptionProps) => <CardDescription {...props} />,
  CardAction: (props: CardActionProps) => <CardAction {...props} />,
  CardContent: (props: CardContentProps) => <CardContent {...props} />,
  CardFooter: (props: CardFooterProps) => <CardFooter {...props} />,
  CardMedia: (props: CardMediaProps) => <CardMedia {...props} />,
  CardBody: (props: CardBodyProps) => <CardBody {...props} />,
  CardLink: (props: CardLinkProps) => <CardLink {...props} />,
  Item: (props: ItemProps) => <Item {...props} />,
  ItemMedia: (props: ItemMediaProps) => <ItemMedia {...props} />,
  ItemImage: (props: ItemImageProps) => <ItemImage {...props} />,
  ItemContent: (props: ItemContentProps) => <ItemContent {...props} />,
  ItemTitle: (props: ItemTitleProps) => <ItemTitle {...props} />,
  ItemDescription: (props: ItemDescriptionProps) => <ItemDescription {...props} />,
  ItemActions: (props: ItemActionsProps) => <ItemActions {...props} />,
  ItemHeader: (props: ItemHeaderProps) => <ItemHeader {...props} />,
  ItemFooter: (props: ItemFooterProps) => <ItemFooter {...props} />,
  ItemGroup: (props: ItemGroupProps) => <ItemGroup {...props} />,
  ItemChevron: (props: ItemChevronProps) => <ItemChevron {...props} />,
  Badge: (props: BadgeProps) => <Badge {...props} />,
  BadgeDot: (props: BadgeDotProps) => <BadgeDot {...props} />,
  BadgeText: (props: BadgeTextProps) => <BadgeText {...props} />,
  BadgeHidden: (props: BadgeHiddenProps) => <BadgeHidden {...props} />,
  BadgeRemove: (props: BadgeRemoveProps) => <BadgeRemove {...props} />,
  Alert: (props: AlertProps) => <Alert {...props} />,
  AlertContent: (props: AlertContentProps) => <AlertContent {...props} />,
  AlertTitle: (props: AlertTitleProps) => <AlertTitle {...props} />,
  AlertDescription: (props: AlertDescriptionProps) => <AlertDescription {...props} />,
  AlertActions: (props: AlertActionsProps) => <AlertActions {...props} />,
  AlertAction: (props: AlertActionProps) => <AlertAction {...props} />,
  AlertClose: (props: AlertCloseProps) => <AlertClose {...props} />,
  Empty: (props: EmptyProps) => <Empty {...props} />,
  EmptyMedia: (props: EmptyMediaProps) => <EmptyMedia {...props} />,
  EmptyHeader: (props: EmptyHeaderProps) => <EmptyHeader {...props} />,
  EmptyTitle: (props: EmptyTitleProps) => <EmptyTitle {...props} />,
  EmptyDescription: (props: EmptyDescriptionProps) => <EmptyDescription {...props} />,
  EmptyActions: (props: EmptyActionsProps) => <EmptyActions {...props} />,
  Skeleton: (props: SkeletonProps) => <Skeleton {...props} />,
  SkeletonStack: (props: SkeletonStackProps) => <SkeletonStack {...props} />,
  SkeletonRow: (props: SkeletonRowProps) => <SkeletonRow {...props} />,
  SkeletonHidden: (props: SkeletonHiddenProps) => <SkeletonHidden {...props} />,
  Breadcrumb: (props: BreadcrumbProps) => <Breadcrumb {...props} />,
  BreadcrumbList: (props: BreadcrumbListProps) => <BreadcrumbList {...props} />,
  BreadcrumbItem: (props: BreadcrumbItemProps) => <BreadcrumbItem {...props} />,
  BreadcrumbLink: (props: BreadcrumbLinkProps) => <BreadcrumbLink {...props} />,
  BreadcrumbPage: (props: BreadcrumbPageProps) => <BreadcrumbPage {...props} />,
  BreadcrumbText: (props: BreadcrumbTextProps) => <BreadcrumbText {...props} />,
  BreadcrumbSeparator: (props: BreadcrumbSeparatorProps) => <BreadcrumbSeparator {...props} />,
  BreadcrumbMenuButton: (props: BreadcrumbMenuButtonProps) => <BreadcrumbMenuButton {...props} />,
  Pagination: (props: PaginationProps) => <Pagination {...props} />,
  PaginationList: (props: PaginationListProps) => <PaginationList {...props} />,
  PaginationLink: (props: PaginationLinkProps) => <PaginationLink {...props} />,
  PaginationGap: (props: PaginationGapProps) => <PaginationGap {...props} />,
  PaginationText: (props: PaginationTextProps) => <PaginationText {...props} />,
  PaginationStatus: (props: PaginationStatusProps) => <PaginationStatus {...props} />,
  PaginationSize: (props: PaginationSizeProps) => <PaginationSize {...props} />,
};
