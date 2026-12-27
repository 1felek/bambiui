# Component API: seven families in code

Status: **approved by the owner on 2026-12-27 for [#110](https://github.com/1felek/bambiui/issues/110), all nine [decisions](component-api.md#decisions) included. Built so far: Button, Input, Field and Dialog of these seven.** The code shows how the approved rules read; the real files are written and reviewed in the work packages, and are in `app/token-studio/components/`. Rules and reasons: [component-api.md](component-api.md). All 52 families: [component-api-matrix.md](component-api-matrix.md).

The code below was compiled, not only written: strict TypeScript with `exactOptionalPropertyTypes` and `noUncheckedIndexedAccess`, `@base-ui/react` 1.8.0, with the types of React 18 and of React 19. How it was compared with today's showcases, and what was not checked, is under [Evidence](component-api.md#evidence).

Paths are those in a project. In the repository, `components/bui/` is `app/token-studio/components/`. The alias `@/` is the project's own; a relative import works as well. Usage components that take handlers need `"use client"` in the Next.js App Router.

## The shared file

`cx.ts` comes with every component. It imports nothing.

```ts
type ClassName<State> = string | ((state: State) => string | undefined) | undefined;

/** Our class first, then yours. Base UI also takes a function of the part's state, so this does too. */
export function cx(own: string, className: string | undefined): string;
export function cx<State>(own: string, className: ClassName<State>): string | ((state: State) => string);
export function cx<State>(own: string, className: ClassName<State>) {
  const join = (yours?: string) => (yours ? `${own} ${yours}` : own);
  return typeof className === "function" ? (state: State) => join(className(state)) : join(className);
}
```

## Refs

`Button` and `Input` give Base UI's own ref type, `HTMLElement`, because `render` can make them another element, such as a `div`. With `strictFunctionTypes`, checked with the types of React 18 and 19:

```tsx
const input = useRef<HTMLInputElement>(null);
<Input ref={input} />                                                   // works
<Input ref={(element: HTMLInputElement | null) => element?.select()} /> // works
<Input ref={(element) => element?.select()} />                          // error: element is an HTMLElement
```

The last line fails with Base UI's own Input too. The narrower type `HTMLButtonElement` on `Button` would refuse the ref of a `div` in `<Button ref={box} nativeButton={false} render={<div />}>` and any `Ref<HTMLElement>`, so it is not used.

## Button

Simple: one element.

**Implementation**, `components/bui/button.tsx`

```tsx
"use client";
import * as React from "react";
import { Button as Base } from "@base-ui/react/button";
import { cx } from "./cx";

export type ButtonProps = Base.Props & {
  /** Leave it out for the filled button. */
  variant?: "soft" | "outline" | "ghost" | undefined;
};

export const Button = React.forwardRef<HTMLElement, ButtonProps>(function Button({ className, variant, ...props }, ref) {
  return <Base ref={ref} className={cx("bui-button", className)} data-variant={variant} {...props} />;
});
```

**In an app**

```tsx
import Link from "next/link";
import { Button } from "@/components/bui/button";

export function Toolbar({ save, saving }: { save: () => void; saving: boolean }) {
  return (
    <>
      <Button onClick={save} disabled={saving} focusableWhenDisabled>{saving ? "Saving" : "Save changes"}</Button>
      <Link href="/help" className="bui-button mt-4 no-underline" data-variant="outline">Help</Link>
    </>
  );
}
```

**In the studio's showcase**, `components/examples/button.tsx`

`<Button variant="soft">Share</Button>` in place of `<Button className="bui-button" data-variant="soft">Share</Button>`.

**Files installed:** `button.tsx`, `cx.ts`

**Imports:** `react`, `@base-ui/react`.

**Behavior and accessibility**

- Every prop of Base UI's Button is passed on: `focusableWhenDisabled` keeps focus while saving, `render` with `nativeButton={false}` gives another element, such as a `div`, the role and the keys.
- **Not for links.** Base UI's Button would make a link `role="button"`, and its docs forbid it. A link that looks like a button takes the class and the attribute itself, as `Help` above. `bui-button` does not remove the underline of a link; here Tailwind's `no-underline` does.
- Enter and Space each gave one click in Chrome. The ref is the `button`.
- The app writes the text. A button with only an icon needs an `aria-label`.

## Input

Simple: one element.

**Implementation**, `components/bui/input.tsx`

```tsx
"use client";
import * as React from "react";
import { Input as Base } from "@base-ui/react/input";
import { cx } from "./cx";

export type InputProps = Base.Props;

export const Input = React.forwardRef<HTMLElement, InputProps>(function Input({ className, ...props }, ref) {
  return <Base ref={ref} className={cx("bui-input", className)} {...props} />;
});
```

**In an app**

```tsx
import * as React from "react";
import { Input } from "@/components/bui/input";

export function Search({ onSearch }: { onSearch: (text: string) => void }) {
  const [text, setText] = React.useState("");
  const input = React.useRef<HTMLInputElement>(null);
  return (
    <form onSubmit={(event) => { event.preventDefault(); onSearch(text); input.current?.select(); }}>
      <Input ref={input} type="search" value={text} onValueChange={setText} aria-label="Search orders" />
    </form>
  );
}
```

**In the studio's showcase**, `components/examples/input.tsx`

`<Input defaultValue="INV-0042" readOnly aria-label="Invoice" />`. Invalid is `<Field invalid><Input … /></Field>`; there is no `invalid` prop.

**Files installed:** `input.tsx`, `cx.ts`

**Imports:** `react`, `@base-ui/react`.

**Behavior and accessibility**

- Base UI's Input is its `Field.Control`. Inside a `Field` it gets the label, the description, the error and the states.
- `onValueChange` and the native `onChange` both work. The ref is the `input`.
- The app owes a label: `FieldLabel`, a `label` or `aria-label`.

## Dialog

Compound. `DialogPopup` holds the portal and the backdrop.

**Implementation**, `components/bui/dialog.tsx`

```tsx
"use client";
import * as React from "react";
import { Dialog as Base } from "@base-ui/react/dialog";
import { cx } from "./cx";

export const Dialog = Base.Root;
export const DialogTrigger = Base.Trigger;
export const DialogClose = Base.Close;
export const createDialogHandle = Base.createHandle;

export type DialogPopupProps = Base.Popup.Props & {
  /** Props of the backdrop, or `false` for none, as in a dialog with `modal={false}`. */
  backdrop?: Base.Backdrop.Props | false | undefined;
  /** Props of the portal, such as `container`. */
  portal?: Base.Portal.Props | undefined;
};

/** The dialog itself, with its portal and backdrop. */
export const DialogPopup = React.forwardRef<HTMLDivElement, DialogPopupProps>(function DialogPopup({ className, backdrop, portal, ...props }, ref) {
  return (
    <Base.Portal {...portal}>
      {backdrop !== false && <Base.Backdrop {...backdrop} className={cx("bui-dialog-backdrop", backdrop?.className)} />}
      <Base.Popup ref={ref} className={cx("bui-dialog-popup", className)} {...props} />
    </Base.Portal>
  );
});

export type DialogTitleProps = Base.Title.Props;
export const DialogTitle = React.forwardRef<HTMLHeadingElement, DialogTitleProps>(function DialogTitle({ className, ...props }, ref) {
  return <Base.Title ref={ref} className={cx("bui-dialog-title", className)} {...props} />;
});

export type DialogDescriptionProps = Base.Description.Props;
export const DialogDescription = React.forwardRef<HTMLParagraphElement, DialogDescriptionProps>(function DialogDescription({ className, ...props }, ref) {
  return <Base.Description ref={ref} className={cx("bui-dialog-description", className)} {...props} />;
});

export type DialogActionsProps = React.ComponentPropsWithoutRef<"div">;
/** The row of buttons at the end. */
export const DialogActions = React.forwardRef<HTMLDivElement, DialogActionsProps>(function DialogActions({ className, ...props }, ref) {
  return <div ref={ref} className={cx("bui-dialog-actions", className)} {...props} />;
});
```

**In an app**

```tsx
import * as React from "react";
import { Button } from "@/components/bui/button";
import { Dialog, DialogActions, DialogClose, DialogDescription, DialogPopup, DialogTitle, DialogTrigger } from "@/components/bui/dialog";

export function DeleteProject({ name, remove }: { name: string; remove: () => Promise<void> }) {
  const [open, setOpen] = React.useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button variant="outline" />}>Delete</DialogTrigger>
      <DialogPopup>
        <DialogTitle>Delete {name}?</DialogTitle>
        <DialogDescription>Its files are removed for everyone.</DialogDescription>
        <DialogActions>
          <DialogClose render={<Button variant="ghost" />}>Keep it</DialogClose>
          <Button onClick={() => remove().then(() => setOpen(false))}>Delete</Button>
        </DialogActions>
      </DialogPopup>
    </Dialog>
  );
}
```

**In the studio's showcase**, `components/examples/dialog.tsx`

```tsx
type SaveDialogProps = Omit<React.ComponentProps<typeof Dialog>, "children"> & { label: string; children?: React.ReactNode };

function SaveDialog({ label, children, ...root }: SaveDialogProps) {
  return (
    <Dialog {...root}>
      <DialogTrigger render={<Button variant="soft" />}>{label}</DialogTrigger>
      <DialogPopup backdrop={root.modal === false ? false : undefined}>
        <DialogTitle>Save your changes?</DialogTitle>
        <DialogDescription>Your latest edits are lost if you close without saving.</DialogDescription>
        {children}
        <DialogActions>
          <DialogClose render={<Button variant="ghost" />}>Cancel</DialogClose>
          <DialogClose render={<Button />}>Save</DialogClose>
        </DialogActions>
      </DialogPopup>
    </Dialog>
  );
}

export const Default = () => <SaveDialog label="Open dialog" />;
export const NonModal = () => <SaveDialog label="Open non-modal" modal={false} />;
```

**Files installed:** `dialog.tsx`, `cx.ts`. Not `button.tsx`: the app chooses what a trigger looks like. With `--examples` it comes along.

**Imports:** `react`, `@base-ui/react`.

**Behavior and accessibility**

- `Dialog` is Base UI's Root itself, so controlled use, `modal`, `actionsRef`, handles and payloads are unchanged. `createDialogHandle` is exported.
- Focus trap, Escape, focus return, scroll lock and the links to title and description are Base UI's. In Chrome, Enter and Space on the trigger each opened it once, Escape closed it, and focus came back to the trigger.
- `backdrop` and `portal` take Base UI's own props (`forceRender`, `container`). `DialogPopup` takes `initialFocus` and `finalFocus`.
- The app owes a `DialogTitle`, and a `DialogClose` in a modal dialog.

## Select

Compound, generic, positioned.

**Implementation**, `components/bui/select.tsx`

```tsx
"use client";
import * as React from "react";
import { Select as Base } from "@base-ui/react/select";
import { cx } from "./cx";

export const Select = Base.Root;
export const SelectValue = Base.Value;
export const SelectGroup = Base.Group;

export type SelectTriggerProps = Base.Trigger.Props & {
  /** In place of the arrow. */
  icon?: React.ReactNode;
};
export const SelectTrigger = React.forwardRef<HTMLButtonElement, SelectTriggerProps>(function SelectTrigger({ className, children, icon = <Chevron />, ...props }, ref) {
  return (
    <Base.Trigger ref={ref} className={cx("bui-select-trigger", className)} {...props}>
      {children}
      <Base.Icon className="bui-select-icon">{icon}</Base.Icon>
    </Base.Trigger>
  );
});

type Position = Pick<Base.Positioner.Props, "side" | "align" | "sideOffset" | "alignOffset" | "alignItemWithTrigger">;
export type SelectPopupProps = Base.Popup.Props & Position & {
  /** Names the list for screen readers. */
  "aria-label"?: string | undefined;
  /** More props of the positioner, such as `collisionPadding`. */
  positioner?: Base.Positioner.Props | undefined;
  /** Props of the portal, such as `container`. */
  portal?: Base.Portal.Props | undefined;
};

/** The list, with its portal and positioner. */
export const SelectPopup = React.forwardRef<HTMLDivElement, SelectPopupProps>(function SelectPopup(
  { className, children, side, align, sideOffset = 6, alignOffset, alignItemWithTrigger = false, positioner, portal, "aria-label": label, ...props }, ref,
) {
  return (
    <Base.Portal {...portal}>
      <Base.Positioner side={side} align={align} sideOffset={sideOffset} alignOffset={alignOffset} alignItemWithTrigger={alignItemWithTrigger} {...positioner} className={cx("bui-positioner", positioner?.className)}>
        <Base.Popup ref={ref} className={cx("bui-select-popup", className)} {...props}>
          <Base.List aria-label={label}>{children}</Base.List>
        </Base.Popup>
      </Base.Positioner>
    </Base.Portal>
  );
});

export type SelectItemProps = Base.Item.Props & {
  /** In place of the check mark. */
  indicator?: React.ReactNode;
};
export const SelectItem = React.forwardRef<HTMLElement, SelectItemProps>(function SelectItem({ className, children, indicator = <Check />, ...props }, ref) {
  return (
    <Base.Item ref={ref} className={cx("bui-select-item", className)} {...props}>
      <Base.ItemText>{children}</Base.ItemText>
      <Base.ItemIndicator className="bui-select-item-indicator">{indicator}</Base.ItemIndicator>
    </Base.Item>
  );
});

export type SelectGroupLabelProps = Base.GroupLabel.Props;
export const SelectGroupLabel = React.forwardRef<HTMLDivElement, SelectGroupLabelProps>(function SelectGroupLabel({ className, ...props }, ref) {
  return <Base.GroupLabel ref={ref} className={cx("bui-select-group-label", className)} {...props} />;
});

export type SelectSeparatorProps = Base.Separator.Props;
export const SelectSeparator = React.forwardRef<HTMLDivElement, SelectSeparatorProps>(function SelectSeparator({ className, ...props }, ref) {
  return <Base.Separator ref={ref} className={cx("bui-select-separator", className)} {...props} />;
});

function Chevron() {
  return (
    <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.75" aria-hidden="true">
      <path d="m4 6 4 4 4-4" />
    </svg>
  );
}

function Check() {
  return (
    <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.25" aria-hidden="true">
      <path d="m3.5 8.5 3 3 6-7" />
    </svg>
  );
}
```

**In an app**

```tsx
import { Select, SelectItem, SelectPopup, SelectTrigger, SelectValue } from "@/components/bui/select";

const plans = [{ value: "free", label: "Free" }, { value: "team", label: "Team" }];

export function Plan({ plan, change }: { plan: string; change: (plan: string) => void }) {
  return (
    <Select items={plans} value={plan} onValueChange={(next) => next && change(next)}>
      <SelectTrigger aria-label="Plan"><SelectValue /></SelectTrigger>
      <SelectPopup aria-label="Plans" align="end">
        {plans.map(({ value, label }) => <SelectItem key={value} value={value}>{label}</SelectItem>)}
      </SelectPopup>
    </Select>
  );
}
```

**In the studio's showcase**, `components/examples/select.tsx`

```tsx
const City = ({ placeholder }: { placeholder?: string }) => (
  <SelectTrigger aria-label="City"><SelectValue placeholder={placeholder} /></SelectTrigger>
);
const Cities = ({ children, ...props }: SelectPopupProps) => (
  <SelectPopup aria-label="Cities" {...props}>
    {children ?? cities.map(({ value, label }) => <SelectItem key={value} value={value}>{label}</SelectItem>)}
  </SelectPopup>
);

export const Default = () => <Select items={cities} defaultValue="ist"><City /><Cities /></Select>;
```

**Files installed:** `select.tsx`, `cx.ts`

**Imports:** `react`, `@base-ui/react`.

**Behavior and accessibility**

- `Select` is Base UI's Root, so `Select<Value, Multiple>` infers as before, and `multiple`, `value`, `name` and form use are unchanged.
- Arrow keys, typeahead and Enter come from Base UI. In Chrome, ArrowDown opened it, and ArrowDown and Enter changed a controlled value.
- `aria-label` on `SelectPopup` names the list, which is what screen readers announce.
- `portal={{ container }}` keeps the popup in a part of the page with its own mode; tested.
- The app owes a name for the trigger.

## Combobox

Compound, generic, with collections and render functions.

**Implementation**, `components/bui/combobox.tsx`

```tsx
"use client";
import * as React from "react";
import { Combobox as Base } from "@base-ui/react/combobox";
import { cx } from "./cx";

export const Combobox = Base.Root;
export const ComboboxValue = Base.Value;
export const ComboboxList = Base.List;
export const ComboboxGroup = Base.Group;
export const ComboboxCollection = Base.Collection;
export const useComboboxFilter = Base.useFilter;

export type ComboboxInputGroupProps = Base.InputGroup.Props;
/** The box around the input, its buttons and its chips. */
export const ComboboxInputGroup = React.forwardRef<HTMLDivElement, ComboboxInputGroupProps>(function ComboboxInputGroup({ className, ...props }, ref) {
  return <Base.InputGroup ref={ref} className={cx("bui-combobox-control", className)} {...props} />;
});

export type ComboboxInputProps = Base.Input.Props;
export const ComboboxInput = React.forwardRef<HTMLInputElement, ComboboxInputProps>(function ComboboxInput({ className, ...props }, ref) {
  return <Base.Input ref={ref} className={cx("bui-combobox-input", className)} {...props} />;
});

export type ComboboxClearProps = Base.Clear.Props;
export const ComboboxClear = React.forwardRef<HTMLButtonElement, ComboboxClearProps>(function ComboboxClear({ className, children = "×", ...props }, ref) {
  return <Base.Clear ref={ref} className={cx("bui-combobox-button", className)} aria-label="Clear" {...props}>{children}</Base.Clear>;
});

export type ComboboxTriggerProps = Base.Trigger.Props;
/** The arrow next to the input. */
export const ComboboxTrigger = React.forwardRef<HTMLButtonElement, ComboboxTriggerProps>(function ComboboxTrigger({ className, children = <Chevron />, ...props }, ref) {
  return <Base.Trigger ref={ref} className={cx("bui-combobox-button", className)} aria-label="Show options" {...props}>{children}</Base.Trigger>;
});

/** The whole control as one button that shows the value, for a popup with a `ComboboxSearch`. Name it with `aria-label`. */
export const ComboboxValueTrigger = React.forwardRef<HTMLButtonElement, ComboboxTriggerProps>(function ComboboxValueTrigger({ className, children = <Base.Value />, ...props }, ref) {
  return (
    <Base.Trigger ref={ref} className={cx("bui-combobox-control", className)} {...props}>
      {children}
      <Chevron />
    </Base.Trigger>
  );
});

/** The input inside the popup. The popup is then a dialog and needs an `aria-label` of its own. */
export const ComboboxSearch = React.forwardRef<HTMLInputElement, ComboboxInputProps>(function ComboboxSearch({ className, ...props }, ref) {
  return <Base.Input ref={ref} className={cx("bui-combobox-search", className)} {...props} />;
});

type Position = Pick<Base.Positioner.Props, "side" | "align" | "sideOffset" | "alignOffset">;
export type ComboboxPopupProps = Base.Popup.Props & Position & {
  /** More props of the positioner, such as `collisionPadding`. */
  positioner?: Base.Positioner.Props | undefined;
  /** Props of the portal, such as `container`. */
  portal?: Base.Portal.Props | undefined;
};
/** The popup, with its portal and positioner. */
export const ComboboxPopup = React.forwardRef<HTMLDivElement, ComboboxPopupProps>(function ComboboxPopup(
  { className, side, align, sideOffset = 6, alignOffset, positioner, portal, ...props }, ref,
) {
  return (
    <Base.Portal {...portal}>
      <Base.Positioner side={side} align={align} sideOffset={sideOffset} alignOffset={alignOffset} {...positioner} className={cx("bui-positioner", positioner?.className)}>
        <Base.Popup ref={ref} className={cx("bui-combobox-popup", className)} {...props} />
      </Base.Positioner>
    </Base.Portal>
  );
});

export type ComboboxEmptyProps = Base.Empty.Props;
/** Shown when nothing matches. It stays in the page, so screen readers hear the change. */
export const ComboboxEmpty = React.forwardRef<HTMLDivElement, ComboboxEmptyProps>(function ComboboxEmpty({ children, ...props }, ref) {
  return <Base.Empty ref={ref} {...props}><div className="bui-combobox-empty">{children}</div></Base.Empty>;
});

export type ComboboxItemProps = Base.Item.Props & {
  /** In place of the check mark. */
  indicator?: React.ReactNode;
};
export const ComboboxItem = React.forwardRef<HTMLDivElement, ComboboxItemProps>(function ComboboxItem({ className, children, indicator = <Check />, ...props }, ref) {
  return (
    <Base.Item ref={ref} className={cx("bui-combobox-item", className)} {...props}>
      {children}
      <Base.ItemIndicator className="bui-combobox-item-indicator">{indicator}</Base.ItemIndicator>
    </Base.Item>
  );
});

export type ComboboxGroupLabelProps = Base.GroupLabel.Props;
export const ComboboxGroupLabel = React.forwardRef<HTMLDivElement, ComboboxGroupLabelProps>(function ComboboxGroupLabel({ className, ...props }, ref) {
  return <Base.GroupLabel ref={ref} className={cx("bui-combobox-group-label", className)} {...props} />;
});

export type ComboboxSeparatorProps = Base.Separator.Props;
export const ComboboxSeparator = React.forwardRef<HTMLDivElement, ComboboxSeparatorProps>(function ComboboxSeparator({ className, ...props }, ref) {
  return <Base.Separator ref={ref} className={cx("bui-combobox-separator", className)} {...props} />;
});

export type ComboboxChipsProps = Base.Chips.Props;
/** The chosen items of a `multiple` combobox, and the input after them. Name it with `aria-label`. */
export const ComboboxChips = React.forwardRef<HTMLDivElement, ComboboxChipsProps>(function ComboboxChips({ className, ...props }, ref) {
  return <Base.Chips ref={ref} className={cx("bui-combobox-chips", className)} {...props} />;
});

export type ComboboxChipProps = Base.Chip.Props;
export const ComboboxChip = React.forwardRef<HTMLDivElement, ComboboxChipProps>(function ComboboxChip({ className, ...props }, ref) {
  return <Base.Chip ref={ref} className={cx("bui-combobox-chip", className)} {...props} />;
});

export type ComboboxChipRemoveProps = Base.ChipRemove.Props & {
  /** Says what is removed, such as "Remove Fig". */
  "aria-label": string;
};
export const ComboboxChipRemove = React.forwardRef<HTMLButtonElement, ComboboxChipRemoveProps>(function ComboboxChipRemove({ className, children = "×", ...props }, ref) {
  return <Base.ChipRemove ref={ref} className={cx("bui-combobox-chip-remove", className)} {...props}>{children}</Base.ChipRemove>;
});

function Chevron() {
  return (
    <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.75" aria-hidden="true">
      <path d="m4 6 4 4 4-4" />
    </svg>
  );
}

function Check() {
  return (
    <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.25" aria-hidden="true">
      <path d="m3.5 8.5 3 3 6-7" />
    </svg>
  );
}
```

**In an app**

```tsx
import { Combobox, ComboboxClear, ComboboxEmpty, ComboboxInput, ComboboxInputGroup, ComboboxItem, ComboboxList, ComboboxPopup, ComboboxTrigger } from "@/components/bui/combobox";

type Person = { id: string; name: string };

export function Assignee({ people, person, assign }: { people: Person[]; person: Person | null; assign: (person: Person | null) => void }) {
  return (
    <Combobox items={people} value={person} onValueChange={assign} itemToStringLabel={(item) => item.name} isItemEqualToValue={(a, b) => a.id === b.id}>
      <ComboboxInputGroup>
        <ComboboxInput placeholder="Nobody" aria-label="Assignee" />
        <ComboboxClear aria-label="Remove the assignee" />
        <ComboboxTrigger />
      </ComboboxInputGroup>
      <ComboboxPopup>
        <ComboboxEmpty>No one by that name.</ComboboxEmpty>
        <ComboboxList aria-label="People">{(item: Person) => <ComboboxItem key={item.id} value={item}>{item.name}</ComboboxItem>}</ComboboxList>
      </ComboboxPopup>
    </Combobox>
  );
}
```

**In the studio's showcase**, `components/examples/combobox.tsx`

```tsx
const Fruit = (fruit: string) => <ComboboxItem key={fruit} value={fruit}>{fruit}</ComboboxItem>;

const Control = () => (
  <ComboboxInputGroup>
    <ComboboxInput placeholder="Pick a fruit" aria-label="Fruit" />
    <ComboboxClear />
    <ComboboxTrigger />
  </ComboboxInputGroup>
);

const Fruits = ({ children }: { children?: React.ReactNode }) => (
  <ComboboxPopup>
    <ComboboxEmpty>No fruit found.</ComboboxEmpty>
    {children ?? <ComboboxList aria-label="Fruits">{Fruit}</ComboboxList>}
  </ComboboxPopup>
);

export const Default = () => <Combobox items={fruits} defaultValue="Fig"><Control /><Fruits /></Combobox>;
```

**Files installed:** `combobox.tsx`, `cx.ts`

**Imports:** `react`, `@base-ui/react`.

**Behavior and accessibility**

- Filtering, highlighting, chips and form use are Base UI's. `ComboboxList` and `ComboboxCollection` are re-exported as they are, because their children are functions of the app's items.
- `ComboboxInputGroup` carries the class `bui-combobox-control`; the name follows Base UI. `ComboboxValueTrigger` and `ComboboxSearch` are for a search field inside the popup.
- `ComboboxEmpty` stays in the page while it is empty, so screen readers hear the change.
- `ComboboxChipRemove` has no default name, because only the app knows what is removed. TypeScript asks for it.

## Tabs

Compound, without a popup.

**Implementation**, `components/bui/tabs.tsx`

```tsx
"use client";
import * as React from "react";
import { Tabs as Base } from "@base-ui/react/tabs";
import { cx } from "./cx";

export type TabsProps = Base.Root.Props;
export const Tabs = React.forwardRef<HTMLDivElement, TabsProps>(function Tabs({ className, ...props }, ref) {
  return <Base.Root ref={ref} className={cx("bui-tabs", className)} {...props} />;
});

export type TabsListProps = Base.List.Props;
/** The row of tabs, with the line under the active one. Name it with `aria-label`. */
export const TabsList = React.forwardRef<HTMLDivElement, TabsListProps>(function TabsList({ className, children, ...props }, ref) {
  return (
    <Base.List ref={ref} className={cx("bui-tabs-list", className)} {...props}>
      {children}
      <Base.Indicator className="bui-tabs-indicator" />
    </Base.List>
  );
});

export type TabsTabProps = Base.Tab.Props;
export const TabsTab = React.forwardRef<HTMLElement, TabsTabProps>(function TabsTab({ className, ...props }, ref) {
  return <Base.Tab ref={ref} className={cx("bui-tabs-tab", className)} {...props} />;
});

export type TabsPanelProps = Base.Panel.Props;
export const TabsPanel = React.forwardRef<HTMLDivElement, TabsPanelProps>(function TabsPanel({ className, ...props }, ref) {
  return <Base.Panel ref={ref} className={cx("bui-tabs-panel", className)} {...props} />;
});
```

**In an app**

```tsx
import type { ReactNode } from "react";
import { Tabs, TabsList, TabsPanel, TabsTab } from "@/components/bui/tabs";

export function Account({ tab, open, profile, billing }: { tab: string; open: (tab: string) => void; profile: ReactNode; billing: ReactNode }) {
  return (
    <Tabs value={tab} onValueChange={open}>
      <TabsList aria-label="Account">
        <TabsTab value="profile">Profile</TabsTab>
        <TabsTab value="billing">Billing</TabsTab>
      </TabsList>
      <TabsPanel value="profile">{profile}</TabsPanel>
      <TabsPanel value="billing" keepMounted>{billing}</TabsPanel>
    </Tabs>
  );
}
```

**In the studio's showcase**, `components/examples/tabs.tsx`

`Settings` is the showcase's own helper, written with the parts above:

```tsx
export const Default = () => <Settings />;
export const Vertical = () => <Settings orientation="vertical" />;
export const DisabledTab = () => <Settings disabled="team" />;
// Arrow keys change the panel right away, without pressing Enter.
export const ActivateOnFocus = () => <Settings activateOnFocus />;
```

**Files installed:** `tabs.tsx`, `cx.ts`

**Imports:** `react`, `@base-ui/react`.

**Behavior and accessibility**

- `TabsList` adds the moving line, which every design has. Its place depends on nothing the app decides.
- `orientation`, `activateOnFocus`, `keepMounted` and controlled use are Base UI's props. Arrow keys and Enter were tested in Chrome.
- The app owes an `aria-label` on `TabsList`.

## Table

Native markup, no behavior. The app owns data, columns, sorting, selection and pages.

**Implementation**, `components/bui/table.tsx`

```tsx
import * as React from "react";
import { cx } from "./cx";

export type TableProps = React.ComponentPropsWithoutRef<"table"> & {
  /** Names the table and the box it scrolls in. */
  caption: React.ReactNode;
  striped?: boolean | undefined;
  density?: "compact" | undefined;
  /** Lines between the columns too. */
  lines?: "both" | undefined;
  /** What stays in view while the rest scrolls. */
  sticky?: "header" | "column" | undefined;
  /** Props of the box around the table, such as a `style` with a `maxHeight`. */
  box?: React.ComponentPropsWithoutRef<"div"> | undefined;
};

/**
 * A native table in a box that scrolls. Inside, write `thead`, `tbody`, `tr`, `th` and `td`.
 * `data-align="end"` on a cell aligns numbers, `data-fit=""` keeps a cell as narrow as its content, `data-selected` marks a row.
 */
export const Table = React.forwardRef<HTMLTableElement, TableProps>(function Table({ className, caption, striped, density, lines, sticky, box, children, ...props }, ref) {
  const id = React.useId();
  return (
    // The box scrolls when the table does not fit, so it has to be reachable with the keyboard.
    <div role="region" aria-labelledby={id} tabIndex={0} {...box} className={cx("bui-table-box", box?.className)}>
      <table ref={ref} className={cx("bui-table", className)} data-striped={striped ? "" : undefined} data-density={density} data-lines={lines} data-sticky={sticky} {...props}>
        <caption className="bui-table-caption" id={id}>{caption}</caption>
        {children}
      </table>
    </div>
  );
});

type Div = React.ComponentPropsWithoutRef<"div">;
/** A table with a bar above or below it. */
export const TableLayout = React.forwardRef<HTMLDivElement, Div>(function TableLayout({ className, ...props }, ref) {
  return <div ref={ref} className={cx("bui-table-layout", className)} {...props} />;
});
export const TableBar = React.forwardRef<HTMLDivElement, Div>(function TableBar({ className, ...props }, ref) {
  return <div ref={ref} className={cx("bui-table-bar", className)} {...props} />;
});

type Span = React.ComponentPropsWithoutRef<"span">;
/** Text in a bar. Give the one that counts results `role="status"`. */
export const TableStatus = React.forwardRef<HTMLSpanElement, Span>(function TableStatus({ className, ...props }, ref) {
  return <span ref={ref} className={cx("bui-table-status", className)} {...props} />;
});
/** Text for screen readers only, such as the name of a column of buttons. */
export const TableHidden = React.forwardRef<HTMLSpanElement, Span>(function TableHidden({ className, ...props }, ref) {
  return <span ref={ref} className={cx("bui-table-hidden", className)} {...props} />;
});
export const TableSkeleton = React.forwardRef<HTMLSpanElement, Span>(function TableSkeleton({ className, ...props }, ref) {
  return <span ref={ref} className={cx("bui-table-skeleton", className)} {...props} />;
});

type Cell = React.ComponentPropsWithoutRef<"td">;
/** One cell over the whole width, for a table without rows. */
export const TableEmpty = React.forwardRef<HTMLTableCellElement, Cell>(function TableEmpty({ className, ...props }, ref) {
  return <td ref={ref} className={cx("bui-table-empty", className)} {...props} />;
});
/** One cell over the whole width, for the details of the row above. */
export const TableDetail = React.forwardRef<HTMLTableCellElement, Cell>(function TableDetail({ className, ...props }, ref) {
  return <td ref={ref} className={cx("bui-table-detail", className)} {...props} />;
});

export type TableSortProps = React.ComponentPropsWithoutRef<"button"> & {
  /** How this column is sorted now. Set `aria-sort` on its `th` as well. */
  sorted?: "asc" | "desc" | false | undefined;
};
/** The button in the head of a column. The app sorts. */
export const TableSort = React.forwardRef<HTMLButtonElement, TableSortProps>(function TableSort({ className, children, sorted, ...props }, ref) {
  return (
    <button ref={ref} type="button" className={cx("bui-table-sort", className)} data-sorted={sorted || undefined} {...props}>
      {children}
      <svg className="bui-table-sort-icon" viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.75" aria-hidden="true">
        <path data-part="up" d="m5 6.5 3-3 3 3" />
        <path data-part="down" d="m5 9.5 3 3 3-3" />
      </svg>
    </button>
  );
});

export type TableIconButtonProps = React.ComponentPropsWithoutRef<"button"> & { "aria-label": string };
/** A small button in a row. With `aria-expanded`, its icon turns. */
export const TableIconButton = React.forwardRef<HTMLButtonElement, TableIconButtonProps>(function TableIconButton({ className, ...props }, ref) {
  return <button ref={ref} type="button" className={cx("bui-table-icon", className)} {...props} />;
});
```

**In an app**

```tsx
import * as React from "react";
import { Table, TableEmpty, TableSort } from "@/components/bui/table";

type Order = { id: string; total: number };

export function Orders({ orders }: { orders: Order[] }) {
  const [order, setOrder] = React.useState<"asc" | "desc">("desc");
  const rows = orders.toSorted((a, b) => (order === "asc" ? a.total - b.total : b.total - a.total));
  return (
    <Table caption="Orders" density="compact" striped>
      <thead>
        <tr>
          <th scope="col">Order</th>
          <th scope="col" data-align="end" aria-sort={order === "asc" ? "ascending" : "descending"}>
            <TableSort sorted={order} onClick={() => setOrder(order === "asc" ? "desc" : "asc")}>Total</TableSort>
          </th>
        </tr>
      </thead>
      <tbody>
        {rows.map(({ id, total }) => <tr key={id}><th scope="row">{id}</th><td data-align="end">{total}</td></tr>)}
        {rows.length === 0 && <tr><TableEmpty colSpan={2}>No orders yet.</TableEmpty></tr>}
      </tbody>
    </Table>
  );
}
```

**In the studio's showcase**, `components/examples/table.tsx`

`Plain` is the showcase's own helper with its invoices:

```tsx
export const Default = () => <Plain />;

export const Striped = () => <Plain striped />;

export const Compact = () => <Plain density="compact" />;

export const ColumnLines = () => <Plain lines="both" />;

export const CaptionAndTotal = () => <Plain caption="Invoices from December" footer />;

export const StickyHeader = () => <Plain rows={invoices} box={{ style: { maxHeight: 190 } }} sticky="header" />;

export const PinnedFirstColumn = () => <Plain sticky="column" style={{ minWidth: 760 }} />;
```

**Files installed:** `table.tsx`, `cx.ts`. With `--examples` also `examples/table.tsx` and the components it shows, and the CLI then names `@tanstack/react-table`.

**Imports:** `react`. Nothing else, not even Base UI.

**Behavior and accessibility**

- Without `"use client"`, so a table of server data needs no JavaScript in the browser. This was built with Next.js. With handlers it is imported from a client file and works the same.
- A `caption` is required. It names the table and the box that scrolls, which has to be a focus stop.
- `thead`, `tr`, `th` and `td` stay native: HTML is their API already, and TanStack Table, a `map` or a server query can fill them. A cell takes `data-align="end"` or `data-fit=""`, a row `data-selected`.
- `TableSort` shows the state and does not sort. The app sets `aria-sort` on the `th`.
- One difference from today: while `aria-busy`, the box is a named region and a focus stop as well.
