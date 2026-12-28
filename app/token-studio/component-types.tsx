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
