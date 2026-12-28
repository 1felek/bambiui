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

/* Package f: display and navigation. */
/** A router's link and a framework's image, with types of their own. */
const Link = React.forwardRef<HTMLAnchorElement, Omit<React.ComponentPropsWithoutRef<"a">, "href"> & { to: string }>(function Link({ to, ...props }, ref) { return <a ref={ref} href={to} {...props} />; });
const Image = ({ src, alt, ...props }: Omit<React.ComponentPropsWithoutRef<"img">, "src" | "alt"> & { src: { url: string }; alt: string }) => React.createElement("img", { src: src.url, alt, ...props });

export function Disclosures() {
  const [open, setOpen] = React.useState<("billing" | "team")[]>(["billing"]);
  const box = React.useRef<HTMLDivElement>(null), trigger = React.useRef<HTMLElement>(null), button = React.useRef<HTMLButtonElement>(null), heading = React.useRef<HTMLHeadingElement>(null);
  return (
    <>
      <Accordion ref={box} value={open} onValueChange={(value, details) => { if (details.reason === "trigger-press") setOpen(value); details.cancel(); }} multiple keepMounted hiddenUntilFound className={(state) => (state.value.includes("team") ? "wide" : undefined)}>
        <AccordionItem ref={box} value="billing" disabled onOpenChange={(next, details) => (next ? details.cancel() : undefined)} className={(state) => (state.open ? "on" : undefined)}>
          <AccordionTrigger ref={trigger} header={{ render: <h2 />, ref: heading, className: "mine" }} icon={<svg aria-hidden />} onClick={(event) => event.preventBaseUIHandler()}>Billing</AccordionTrigger>
          <AccordionPanel ref={box} keepMounted style={{ opacity: 1 }}>Once a month.</AccordionPanel>
        </AccordionItem>
      </Accordion>
      <Accordion defaultValue={[1, 2]} onValueChange={(value) => value.map((one) => one.toFixed())} />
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
