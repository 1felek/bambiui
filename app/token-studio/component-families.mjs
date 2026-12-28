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
  accordion: {
    parts: {
      Accordion: ["bui-accordion", "div"], AccordionItem: ["bui-accordion-item", "div", { inside: ["Accordion"], state: "open" }],
      AccordionTrigger: ["bui-accordion-trigger", "button", { inside: ["Accordion", "AccordionItem"], state: "open" }], AccordionPanel: ["bui-accordion-panel", "div", { inside: [["Accordion", { defaultValue: ["a"] }], ["AccordionItem", { value: "a" }]], state: "open" }],
    },
    alone: `import { Accordion, AccordionItem, AccordionPanel, AccordionTrigger } from "./components/bui/accordion";\nexport const use = <Accordion defaultValue={["a"]} onValueChange={(open) => open.length}><AccordionItem value="a"><AccordionTrigger header={{ render: <h2 /> }}>Billing</AccordionTrigger><AccordionPanel>Once a month.</AccordionPanel></AccordionItem></Accordion>;`,
  },
  collapsible: {
    parts: { Collapsible: ["bui-collapsible", "div", { state: "open" }], CollapsibleTrigger: ["bui-collapsible-trigger", "button", { inside: ["Collapsible"], state: "open" }], CollapsiblePanel: ["bui-collapsible-panel", "div", { inside: [["Collapsible", open]], state: "open" }] },
    alone: `import { Collapsible, CollapsiblePanel, CollapsibleTrigger } from "./components/bui/collapsible";\nexport const use = <Collapsible defaultOpen><CollapsibleTrigger>Details</CollapsibleTrigger><CollapsiblePanel>All of them.</CollapsiblePanel></Collapsible>;`,
  },
  avatar: {
    parts: { Avatar: ["bui-avatar", "span", { state: null }], AvatarImage: ["bui-avatar-image", "img", { inside: ["Avatar"], props: { keepMounted: true }, state: null }], AvatarFallback: ["bui-avatar-fallback", "span", { inside: ["Avatar"], state: null }] },
    alone: `import { Avatar, AvatarFallback, AvatarImage } from "./components/bui/avatar";\nexport const use = <Avatar><AvatarImage src="/deniz.jpg" alt="Deniz" /><AvatarFallback>DA</AvatarFallback></Avatar>;`,
  },
  progress: {
    parts: { Progress: ["bui-progress", "div", { props: { value: 40 }, state: null }], ProgressLabel: ["bui-progress-label", "span", { inside: [["Progress", { value: 40 }]], state: null }], ProgressValue: ["bui-progress-value", "span", { inside: [["Progress", { value: 40 }]], state: null }], ProgressTrack: ["bui-progress-track", "div", { inside: [["Progress", { value: 40 }]], state: null }] },
    alone: `import { Progress, ProgressLabel, ProgressTrack, ProgressValue } from "./components/bui/progress";\nexport const use = <Progress value={null}><ProgressLabel>Uploading</ProgressLabel><ProgressValue /><ProgressTrack /></Progress>;`,
  },
  meter: {
    parts: { Meter: ["bui-meter", "div", { props: { value: 40 }, state: null }], MeterLabel: ["bui-meter-label", "span", { inside: [["Meter", { value: 40 }]], state: null }], MeterValue: ["bui-meter-value", "span", { inside: [["Meter", { value: 40 }]], state: null }], MeterTrack: ["bui-meter-track", "div", { inside: [["Meter", { value: 40 }]], state: null }] },
    alone: `import { Meter, MeterLabel, MeterTrack, MeterValue } from "./components/bui/meter";\nexport const use = <Meter value={6} max={8}><MeterLabel>Seats</MeterLabel><MeterValue>{(_, value) => value}</MeterValue><MeterTrack /></Meter>;`,
  },
  "scroll-area": { parts: { ScrollArea: ["bui-scroll-area", "div", { state: "scrolling" }] }, alone: `import { ScrollArea } from "./components/bui/scroll-area";\nexport const use = <ScrollArea scrollbars="vertical" fade viewport={{ role: "region", "aria-label": "Releases" }}><p>Version 8</p></ScrollArea>;` },
  separator: { parts: { Separator: ["bui-separator", "div", { state: null }] }, alone: `import { Separator } from "./components/bui/separator";\nexport const use = <Separator orientation="vertical" aria-hidden />;` },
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
      Pagination: ["bui-pagination", "nav", { native: true, looks: { size: "small", variant: "outline" } }], PaginationList: ["bui-pagination-list", "ul", { native: true }], PaginationLink: ["bui-pagination-link", "a", { native: true, render: true, props: { current: true, disabled: false, iconOnly: true } }],
      PaginationGap: ["bui-pagination-gap", "span", { native: true }], PaginationText: ["bui-pagination-text", "span", { native: true }], PaginationStatus: ["bui-pagination-status", "span", { native: true }], PaginationSize: ["bui-pagination-size", "label", { native: true }],
    },
    alone: `import { Pagination, PaginationGap, PaginationLink, PaginationList, PaginationSize, PaginationStatus, PaginationText } from "./components/bui/pagination";\nexport const use = <Pagination size="small"><PaginationSize>Rows <select /></PaginationSize><PaginationStatus>Page 1 of 9</PaginationStatus><PaginationList><li><PaginationLink disabled aria-label="Previous page"><PaginationText>Back</PaginationText></PaginationLink></li><li><PaginationLink href="?page=1" current>1</PaginationLink></li><li><PaginationGap /></li></PaginationList></Pagination>;`,
  },
};
