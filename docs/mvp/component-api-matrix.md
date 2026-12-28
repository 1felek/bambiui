# Component API: matrix of the 52 families

Status: **approved by the owner on 2026-12-27 for [#110](https://github.com/1felek/bambiui/issues/110), all nine [decisions](component-api.md#decisions) included. All 52 families are built; package g accepts them together.** This matrix is the approved specification: a correction needs evidence and is recorded here, and no export is added for symmetry alone. Rules and reasons: [component-api.md](component-api.md). Code of seven families: [component-api-proposals.md](component-api-proposals.md). This is not [component-matrix.md](component-matrix.md), which records how the CSS and examples of today did in the audit.

Written against main with the merges of Sprint 7 and `@base-ui/react` 1.8.0. 303 exports, 50 of them Base UI's own, unchanged. 13 families need no `"use client"`; Input group turned out not to.

## What holds for all

Said once here; a family's section has only what differs.

- **Files.** `components/<id>.tsx`, `components/examples/<id>.tsx`, and `cx.ts`. "Imports" in the overview are other families' files, which `add` brings along, so that what it installs is [enough to use the family](component-api.md#between-families). CSS `needs` are today's and stay: they cover the examples too. No cycles.
- **External packages.** `react` and `@base-ui/react`. Only the examples of Table use another one.
- **Props.** Every prop of the Base UI part or native element passes through with its own type, events and `style` included. Each wrapped part `X` exports `XProps`. Parts re-exported unchanged keep Base UI's types: `Dialog.Trigger.Props`.
- **Values.** The app may control them or not: `value` or `defaultValue`. Base UI's change events also pass details with the reason and `cancel()`.
- **Children** replace what a part would draw by default, such as "×", unless its row names a prop for that.
- **Ref.** To the element in brackets. *element* is Base UI's own type, `HTMLElement` or `Element`, whatever is rendered.
- **`className`.** Ours first, then the app's. On Base UI parts it may be a function of the state; on native parts it is text.
- **`render`.** Every Base UI part has it. On native parts only those listed.
- **State.** Base UI sets the attributes that the CSS reads. Native parts get `data-disabled` or `aria-disabled` from the app. Attributes set by `variant`, `size` and `tone` are not listed again.
- **Popups.** `XPopup` takes `side`, `align`, `sideOffset` and `alignOffset`, plus `positioner` and `portal` for the rest. It is portaled to `body`; `portal={{ container }}` moves it, into a scope with its own mode for example.
- **Accessibility.** Base UI does roles, keys, focus and links between parts. A family's section says what we add and what the app owes. Forced colors and reduced motion are in the CSS.
- **Showcases** keep today's markup. Where one puts a control in Base UI's `Field.Root` without a class, only to show it invalid, it goes on doing so: our `Field` would add a look, and CSS that the family's `needs` do not name.
- **Compatibility.** React 18 and 19, TypeScript strict. Every class and attribute stays, so apps that use Base UI with `bui-*` classes keep working.
- **Tests for each family:** its exports; types right and wrong; markup of every showcase equal to today's; ref, `className` in both forms, `style`, an extra attribute, a handler and `render` on every wrapped part; for families with a value, controlled and uncontrolled; for interactive ones, the keys. "Also test" comes on top.

**Reading the tables.** WP is the [work package](component-api.md#work-packages). ° is Base UI's part, unchanged. ² comes from the family it is imported from. Look lists every value the CSS has; the part is in brackets when it is not the root. "–" means none.

## Overview

### Simple: 8

One element with one job; a label or a fixed inside at most.

| Family | WP | Exports | Imports | CSS `needs` | Look | Value and events | Root ref | Client |
|---|---|---|---|---|---|---|---|---|
| [button](#button) | a | 1 | – | – | `variant` soft, outline, ghost | `onClick` | `element` | yes |
| [toggle](#toggle) | d | 1 | – | – | – | `pressed`, `defaultPressed` → `onPressedChange`; `value` in a group | `button` | yes |
| [input](#input) | a | 1 | – | – | – | `value`, `defaultValue` → `onValueChange`, `onChange` | `element` | yes |
| [checkbox](#checkbox) | c1 | 2 | – | – | – | `checked`, `defaultChecked`, `indeterminate` → `onCheckedChange` | `element` | yes |
| [switch](#switch) | d | 2 | – | – | – | `checked`, `defaultChecked` → `onCheckedChange` | `element` | yes |
| [scroll-area](#scroll-area) | f | 1 | – | – | `fade` | – | `div` | yes |
| [separator](#separator) | f | 1 | – | – | – | – | `div` | yes |
| [form](#form) | d | 1 | – | field, button | – | `onSubmit`, `onFormSubmit` (values as an object); `errors`, `validationMode`, `actionsRef` | `form` | yes |

### Compound: 29

Several parts that the app puts together over Base UI.

| Family | WP | Exports | Imports | CSS `needs` | Look | Value and events | Root ref | Client |
|---|---|---|---|---|---|---|---|---|
| [toggle-group](#toggle-group) | d | 2 | – | – | – | `value`, `defaultValue` (arrays), `multiple` → `onValueChange` | `div` | yes |
| [toolbar](#toolbar) | d | 8 | – | – | – | Per item: `onClick`; `ToolbarToggle` `pressed`; `ToolbarToggleGroup` `value` → `onValueChange` | `div` | yes |
| [field](#field) | a | 6 | `input` | input | – | `invalid`, `dirty`, `touched`, `validate`, `validationMode` | `div` | yes |
| [fieldset](#fieldset) | d | 2 | – | field | – | `disabled` disables the fields inside | `element` | yes |
| [number-field](#number-field) | d | 6 | – | – | – | `value`, `defaultValue` → `onValueChange`, `onValueCommitted` | `div` | yes |
| [otp-field](#otp-field) | d | 3 | – | field | – | `value`, `defaultValue` → `onValueChange`, `onValueComplete`, `onValueInvalid` | `div` | yes |
| [checkbox-group](#checkbox-group) | d | 2 | `checkbox` | checkbox | – | `value`, `defaultValue`, `allValues` → `onValueChange` | `div` | yes |
| [radio-group](#radio-group) | d | 3 | – | – | `orientation` horizontal | `value`, `defaultValue` → `onValueChange` | `div` | yes |
| [slider](#slider) | d | 6 | – | – | – | `value`, `defaultValue` (number or array) → `onValueChange`, `onValueCommitted` | `div` | yes |
| [select](#select) | c2 | 8 | – | – | – | `value`, `defaultValue`, `multiple` → `onValueChange`; `open`, `defaultOpen` → `onOpenChange`, `onOpenChangeComplete` | – | yes |
| [combobox](#combobox) | c2 | 20 | – | – | – | `value`, `defaultValue`, `multiple` → `onValueChange`; `inputValue` → `onInputValueChange`; `open`, `defaultOpen` → `onOpenChange`, `onOpenChangeComplete` | – | yes |
| [autocomplete](#autocomplete) | e | 11 | – | – | – | `value`, `defaultValue` (text) → `onValueChange`; `open`, `defaultOpen` → `onOpenChange`, `onOpenChangeComplete` | – | yes |
| [menu](#menu) | c1 | 15 | – | button | `tone` danger (Item, LinkItem) | `onClick` per item; `checked` → `onCheckedChange`; group `value` → `onValueChange`; `open`, `defaultOpen` → `onOpenChange`, `onOpenChangeComplete` | – | yes |
| [context-menu](#context-menu) | e | 15 | `menu` | menu | `tone` danger (Item, LinkItem) | As Menu | – | yes |
| [menubar](#menubar) | e | 15 | `menu` | menu | `tone` danger (Item, LinkItem) | As Menu, per menu | `div` | yes |
| [dialog](#dialog) | c1 | 8 | – | button | – | `open`, `defaultOpen` → `onOpenChange`, `onOpenChangeComplete` | – | yes |
| [alert-dialog](#alert-dialog) | e | 9 | `button` | button | – | `open`, `defaultOpen` → `onOpenChange`, `onOpenChangeComplete` | – | yes |
| [drawer](#drawer) | e | 8 | – | button | – | `open`, `defaultOpen` → `onOpenChange`, `onOpenChangeComplete`; `onSnapPointChange` | – | yes |
| [popover](#popover) | e | 7 | – | button | – | `open`, `defaultOpen` → `onOpenChange`, `onOpenChangeComplete` | – | yes |
| [preview-card](#preview-card) | e | 6 | – | – | – | `open`, `defaultOpen` → `onOpenChange`, `onOpenChangeComplete` | – | yes |
| [tooltip](#tooltip) | c1 | 5 | – | button | – | `open`, `defaultOpen` → `onOpenChange`, `onOpenChangeComplete`; `trackCursorAxis`, `disabled` | – | yes |
| [navigation-menu](#navigation-menu) | e | 10 | – | – | – | `value`, `defaultValue` → `onValueChange`, `onOpenChangeComplete` | `element` | yes |
| [toast](#toast) | e | 10 | – | button | – | `useToastManager()` or `createToastManager()`: `add`, `update`, `promise`, `close` | `div` | yes |
| [tabs](#tabs) | c2 | 4 | – | – | – | `value`, `defaultValue` → `onValueChange` | `div` | yes |
| [accordion](#accordion) | f | 4 | – | – | – | `value`, `defaultValue` (arrays), `multiple` → `onValueChange`; per item `onOpenChange` | `div` | yes |
| [collapsible](#collapsible) | f | 3 | – | – | – | `open`, `defaultOpen` → `onOpenChange` | `div` | yes |
| [avatar](#avatar) | f | 3 | – | – | – | `onLoadingStatusChange` on the image | `span` | yes |
| [progress](#progress) | f | 4 | – | – | – | `value` is required; `null` is indeterminate | `div` | yes |
| [meter](#meter) | f | 4 | – | – | – | `value` is required | `div` | yes |

### Native HTML: 14

No behavior of Base UI, or only its `Input` around a native control.

| Family | WP | Exports | Imports | CSS `needs` | Look | Value and events | Root ref | Client |
|---|---|---|---|---|---|---|---|---|
| [button-group](#button-group) | d | 4 | `button` | button, input, menu | `size` small, large; `orientation` vertical; `variant` soft, outline, ghost (Button); `iconOnly` (Button) | – | `div` | no |
| [input-group](#input-group) | d | 4 | `button`, `input` | input, button, kbd, spinner, menu | `align` block (Addon); `variant` filled (Addon); `variant` soft, outline, ghost (Button); `iconOnly` (Button); `end` (Button) | On `InputGroupInput`, as Input | `div` | no |
| [textarea](#textarea) | d | 3 | – | field | `resize` none; `autosize`; `over` (Count) | `value`, `defaultValue` → `onValueChange`, `onChange` | `textarea` | yes |
| [native-select](#native-select) | c1 | 1 | – | field | `size` small | `value`, `defaultValue` → `onChange` | `select` | yes |
| [card](#card) | f | 10 | – | button, field | `size` small; `orientation` horizontal; `variant` elevated, filled; `divided` | – | `element` | no |
| [item](#item) | f | 11 | – | avatar, menu | `size` small; `variant` outline, filled; `variant` icon (Media); `divided` (Group) | – | `div` | no |
| [badge](#badge) | f | 5 | – | spinner | `size` small, large; `variant` soft, outline, ghost; `tone` info, success, warning, danger, neutral, secondary | `onClick` on `BadgeRemove` | `span` | no |
| [kbd](#kbd) | c1 | 3 | – | button, tooltip | `size` small, large; `variant` raised, plain | – | `element` | no |
| [alert](#alert) | f | 7 | – | – | `shape` banner; `variant` soft, solid; `tone` info, success, warning, danger | `onClick` on `AlertAction` and `AlertClose` | `div` | no |
| [empty](#empty) | f | 6 | – | avatar, button | `size` small; `variant` outline, filled; `variant` icon (Media) | – | `div` | no |
| [skeleton](#skeleton) | f | 4 | – | – | `shape` circle, text; `animation` none, wave | – | `span` | no |
| [spinner](#spinner) | c1 | 3 | – | button | `size` small, large; `tone` current; `orientation` vertical (Status) | – | `span` | no |
| [breadcrumb](#breadcrumb) | f | 8 | – | menu | – | – | `element` | no |
| [pagination](#pagination) | f | 7 | – | native-select | `size` small; `variant` outline; `iconOnly` (Link) | The app's `href`s or `onClick`; page number and count are the app's | `element` | no |

### Extra library: 1

Native HTML as well, but its interactive examples need a package.

| Family | WP | Exports | Imports | CSS `needs` | Look | Value and events | Root ref | Client |
|---|---|---|---|---|---|---|---|---|
| [table](#table) | c2 | 10 | – | checkbox, input, menu, button | `density` compact; `lines` both; `sticky` header, column; `striped` | `onClick` on `TableSort`; everything else is the app's | `table` | no |

## Simple

### button

- **Exports:** `Button` (element; `variant`).
- **State in the CSS:** `aria-disabled`, `data-disabled`, `data-popup-open`, `data-readonly`.
- **Content:** Children: text, icon or both. `render` and `nativeButton` are Base UI's, for elements other than a link.
- **Accessibility:** ours: nothing extra. `aria-disabled` has the disabled look too. The app's: **a link is not a `Button`**: put the class `bui-button` and `data-variant` on the link itself. A name when it holds only an icon. `type="submit"` in a form.
- **Also test:** `focusableWhenDisabled` keeps focus and blocks the click; `render={<div />}` with `nativeButton={false}` works by keyboard; every trigger of the popup families can render it.
- **Note:** No `iconOnly`: the CSS gives `data-icon` a rule only inside a Button group and an Input group. `ButtonGroupButton` and `InputGroupButton` have it.

### toggle

- **Exports:** `Toggle` (button).
- **State in the CSS:** `aria-disabled`, `data-disabled`, `data-pressed`, `data-readonly`.
- **Content:** Children.
- **Accessibility:** ours: nothing extra. The app's: a name that stays the same when pressed.
- **Also test:** controlled and uncontrolled `pressed`; generic `value` keeps its type.

### input

- **Exports:** `Input` (element).
- **State in the CSS:** `data-disabled`, `data-invalid`, `readonly`.
- **Content:** None. `type` covers password, number and date.
- **Accessibility:** ours: nothing extra. The app's: a name: `FieldLabel`, a `label` or `aria-label`. A placeholder is not one.
- **Also test:** inside and outside `Field`; the ref is the `input`; native validation reaches `FieldError`.
- **Note:** Base UI types the ref as `HTMLElement`. `useRef<HTMLInputElement>` and a callback with an `HTMLInputElement` parameter compile; a callback without a type gets an `HTMLElement`. See [Refs](component-api-proposals.md#refs).

### checkbox

- **Exports:** `Checkbox` (element; `indicator`), `CheckboxLabel` (label).
- **State in the CSS:** `aria-disabled`, `data-checked`, `data-disabled`, `data-indeterminate`, `data-invalid`, `data-readonly`, `data-unchecked`.
- **Content:** The mark is ours: a tick, or a dash when indeterminate. `indicator` replaces both. `CheckboxLabel` holds the box and its text.
- **Accessibility:** ours: the mark is hidden from screen readers. The app's: a name: put it in `CheckboxLabel`, or `aria-label`.
- **Also test:** mark for each of the three states; a click on the label toggles once; `name`, `value` and `required` in a form.
- **`id` and ref:** `id` goes to Base UI's hidden `input`, so `<label htmlFor>` works; the ref is the visible box.
- **Note:** `CheckboxLabel` is a native `label`, because Base UI's `Field.Label` throws outside a `Field`. In a `Field` with one checkbox, `FieldLabel` works as well.
- **Built in c1:** `children` is not a prop, so nothing is dropped in silence. The dash follows Base UI's state, not the prop, so the checkbox for a whole `CheckboxGroup` has it too. After a form's `reset()` the box goes on showing the last choice while the form sends the first value: Base UI 1.8.0 does that, and its own checkbox is the same. [Form](#form) says what an app does: [#126](https://github.com/1felek/bambiui/issues/126).

### switch

- **Exports:** `Switch` (element), `SwitchLabel` (label).
- **State in the CSS:** `aria-disabled`, `data-checked`, `data-disabled`, `data-invalid`, `data-readonly`, `dir`.
- **Content:** The thumb is included. `SwitchLabel` holds the switch and its text.
- **Accessibility:** ours: nothing extra. The app's: a name, as for Checkbox.
- **Also test:** click on the label toggles once; right to left moves the thumb the other way; form value.
- **Built in d:** a form's `reset()` does not change what it shows. [Form](#form) says what an app does.

### scroll-area

- **Exports:** `ScrollArea` (div; `viewport`, `scrollbars`, `fade`).
- **State in the CSS:** `data-fade`, `data-orientation` (horizontal).
- **Content:** Children are the content; viewport, content, scrollbars, thumbs and corner are included. `scrollbars` chooses which bars exist (both, when left out), `viewport` takes that part's props.
- **Accessibility:** ours: nothing extra; Base UI makes the viewport a Tab stop while it scrolls. The app's: a size (`style` or `className`), and a name for the region when its content is not self-explaining: `viewport={{ role: "region", "aria-label": … }}`.
- **Also test:** Tab reaches it only when it scrolls; the ref is the root, `viewport.ref` the scrolling element.
- **Note:** `bui-scroll-area-text` has CSS but is text of the showcase. It is not exported; the example keeps the class.

### separator

- **Exports:** `Separator` (div).
- **State in the CSS:** `data-orientation` (vertical).
- **Content:** None. `orientation` is Base UI's.
- **Accessibility:** ours: nothing extra. The app's: `aria-hidden` when the line only decorates.
- **Also test:** vertical in a flex row.

### form

- **Exports:** `Form` (form).
- **State in the CSS:** none.
- **Content:** Children: the app's `Field`s and `Button`.
- **Accessibility:** ours: nothing extra; Base UI moves focus to the first invalid field. The app's: field names, and `errors` keyed by them.
- **Also test:** server `errors` appear in the right `FieldError`; generic form values keep their type; focus goes to the first invalid field.
- **Note:** The showcases hold a fake request with a delay. It stays in the example.
- **Built in d:** with a native `select multiple` in a `Field`, `onFormSubmit` gives only the first value: see [Native select](#native-select).
- **A form's `reset()`**, in Base UI 1.8.0 as here, [#126](https://github.com/1felek/bambiui/issues/126): Switch, Radio group and Checkbox group go on showing the last choice while the form sends the first value, as Checkbox does. Number field, OTP field and Slider do not reset at all: they show and send the last value. This is so with a value that the app holds, too. In `onReset` an app calls `preventDefault()`, sets the values it holds back, and gives a new `key` to a `Fragment` around the fields: [example](../../cli/README.md#forms-reset-and-multiple-native-selects). React resets a `<form action>` after a failed save too, so an app whose save can fail does it in `onSubmit`, after success. A new `key` alone does not set held values back, and without `preventDefault()` a `NativeSelect` with a held value can show the wrong option even when both are done. The held value alone fails there too, and for a Number field while someone is still typing in it: the typed value comes back when it loses focus.

## Compound

### toggle-group

- **Exports:** `ToggleGroup` (div), `ToggleGroupItem` (button).
- **State in the CSS:** `aria-disabled`, `data-disabled`, `data-orientation` (vertical), `data-pressed`, `data-readonly`.
- **Content:** `ToggleGroupItem`s with the app's `value`s.
- **Accessibility:** ours: nothing extra. The app's: a name for the group and for icon-only items.
- **Also test:** one and several values; arrow keys; vertical.
- **Note:** `ToggleGroupItem` is Base UI's `Toggle` with another class, not our `Toggle`: the two looks do not share CSS.

### toolbar

- **Exports:** `Toolbar` (div), `ToolbarGroup` (div), `ToolbarButton` (button), `ToolbarLink` (a), `ToolbarInput` (input), `ToolbarSeparator` (div), `ToolbarToggleGroup` (div), `ToolbarToggle` (button).
- **State in the CSS:** `aria-disabled`, `data-disabled`, `data-orientation` (horizontal, vertical), `data-pressed`, `data-readonly`.
- **Content:** The app's items in groups.
- **Accessibility:** ours: nothing extra. The app's: a name for the toolbar and for icon-only items.
- **Also test:** arrow keys pass over every kind of item, toggles and the input included; one Tab stop.
- **Note:** A pressed button needs two Base UI parts at once: `Toolbar.Button` rendering `Toggle`. `ToolbarToggle` does that. A menu in a toolbar is `<MenuTrigger render={<ToolbarButton />}>`. [#106](https://github.com/1felek/bambiui/issues/106) is about the input's look, not its API.
- **Built in d:** `className`, `style` and `render` of `ToolbarToggle` go to Base UI's `Toggle`, so a function gets `pressed`. One that is `disabled`, by itself or by a `ToolbarGroup` or the toolbar, keeps its place for the arrow keys and has `aria-disabled`. In a `ToolbarToggleGroup` that is `disabled` as a whole the toggles are natively disabled and the arrow keys pass over them, as with Base UI's own. `ToolbarToggleGroup` does not learn the direction from the toolbar: in a vertical one it needs `orientation="vertical"` too. Home and End do nothing in a toolbar, which is Base UI's choice.

### field

- **Exports:** `Field` (div), `FieldControl`² (element), `FieldLabel` (element), `FieldDescription` (p), `FieldError` (div), `FieldItem`° (div).
- **State in the CSS:** none.
- **Content:** Any one control between label, description and error. `FieldControl` is `Input` under Base UI's name.
- **Accessibility:** ours: nothing extra; Base UI links label, description and error to the control. The app's: the label text and useful error texts.
- **Also test:** links for Input, Textarea, Native select, Select and Checkbox inside; `match` and custom `validate`; two options in `FieldItem`s have two names.
- **Not exported:** `Validity`.
- **Note:** `FieldItem` is needed for a radio or checkbox with a label of its own in a `Field`; without it both options get one name (BF-17).

### fieldset

- **Exports:** `Fieldset` (element), `FieldsetLegend` (div).
- **State in the CSS:** none.
- **Content:** `FieldsetLegend`, then the app's `Field`s.
- **Accessibility:** ours: nothing extra. The app's: the legend text.
- **Also test:** the legend names the group; `disabled` reaches the controls.

### number-field

- **Exports:** `NumberField`° (div), `NumberFieldGroup` (div), `NumberFieldDecrement` (button), `NumberFieldIncrement` (button), `NumberFieldInput` (input), `NumberFieldScrubArea` (span; `cursor`).
- **State in the CSS:** `aria-disabled`, `data-disabled`, `data-invalid`, `data-readonly`.
- **Content:** The app places the parts. Glyphs − and + are replaced by children. The scrub area holds the app's label and includes its cursor, `cursor` replaces the glyph.
- **Accessibility:** ours: glyphs are hidden or named: Base UI names the buttons "Decrease" and "Increase". The app's: a name for the input. `aria-label` on the buttons in another language.
- **Also test:** arrow keys, minimum and maximum, `format` as currency and percent, commit on blur.
- **Note:** The root has no class of ours, so it is re-exported. The scrub area is for pointers only: its text has to be a label of the input as well.
- **Built in d:** a form's `reset()` does nothing. [Form](#form) says what an app does.

### otp-field

- **Exports:** `OTPField` (div; `length` required), `OTPFieldInput` (input), `OTPFieldSeparator` (div).
- **State in the CSS:** `data-disabled`, `data-filled`, `data-invalid`, `data-readonly`.
- **Content:** The app writes one `OTPFieldInput` per character and separators where it wants them. `length` is required by Base UI and must match.
- **Accessibility:** ours: nothing extra. The app's: the label names the first box. **Every other box needs an `aria-label`**, such as "Character 2 of 6".
- **Also test:** paste fills all boxes; Backspace goes back; all boxes have different names; `mask`.
- **Note:** The inputs are not generated from `length`: with a separator only the app knows the groups, and the names are text. Base UI ignores `aria-label` on the first box.
- **Built in d:** a form's `reset()` does nothing. [Form](#form) says what an app does.

### checkbox-group

- **Exports:** `CheckboxGroup` (div), `CheckboxGroupItem` (label).
- **State in the CSS:** none.
- **Content:** The app's `Checkbox`es, each in a label. `parent` on one of them makes it the "all" box.
- **Accessibility:** ours: nothing extra. The app's: a name for the group.
- **Also test:** the parent goes through all three states; a disabled child keeps its value.
- **Note:** `CheckboxGroupItem` is `CheckboxLabel` with the class that indents it.
- **Built in d:** a form's `reset()` does not change what the boxes show. [Form](#form) says what an app does. **Difference to the showcases:** the mark is Checkbox's own and has no `width` and `height` of 16. The CSS gives it its size, so the look is the same.

### radio-group

- **Exports:** `RadioGroup` (div; `orientation`), `Radio` (span; `indicator`), `RadioLabel` (label).
- **State in the CSS:** `aria-disabled`, `data-checked`, `data-disabled`, `data-invalid`, `data-orientation` (horizontal), `data-readonly`, `data-unchecked`.
- **Content:** `Radio`s in `RadioLabel`s. `indicator` replaces the dot.
- **Accessibility:** ours: nothing extra. The app's: a name for the group. In a `Field`, each option in a `FieldItem` with `FieldLabel` (BF-17).
- **Also test:** arrow keys; inside a `Field` every option keeps its own name; generic `value`.
- **Note:** Base UI's group has no `orientation`. The CSS reads `data-orientation="horizontal"`, so the prop is ours and changes the look only: arrow keys work in all four directions anyway. `Radio` keeps Base UI's name instead of `RadioGroupItem`.
- **Built in d:** `RadioLabel` in a `FieldItem` names each option by itself, so no `FieldLabel` is needed. Without the `FieldItem` all options get one name. `children` is not a prop of `Radio`, as for Checkbox. A form's `reset()` does not change what it shows. [Form](#form) says what an app does.

### slider

- **Exports:** `Slider` (div), `SliderHeader` (div), `SliderLabel`° (div), `SliderValue`° (output), `SliderControl` (div), `SliderThumb` (div).
- **State in the CSS:** `data-disabled`, `data-dragging`, `data-invalid`, `data-orientation` (vertical).
- **Content:** `SliderHeader` with label and value, then `SliderControl` with one `SliderThumb` per value. Track and filled part are included in the control.
- **Accessibility:** ours: nothing extra. The app's: `SliderLabel` or `aria-label`; with two thumbs a name for each, through `getAriaLabel` or `aria-label` on the thumb.
- **Also test:** one and two values keep their type; vertical; keys on each thumb; the thumbs have different names.
- **Note:** The thumbs are not generated from the value, because each needs its own name and `index`.
- **Built in d:** a form's `reset()` does nothing. [Form](#form) says what an app does.

### select

- **Exports:** `Select`°, `SelectValue`° (span), `SelectGroup`° (div), `SelectTrigger` (button; `icon`), `SelectPopup` (div; `portal`, `positioner`), `SelectItem` (element; `indicator`), `SelectGroupLabel` (div), `SelectSeparator` (div).
- **State in the CSS:** `aria-disabled`, `data-disabled`, `data-ending-style`, `data-highlighted`, `data-invalid`, `data-placeholder`, `data-readonly`, `data-side` (none), `data-starting-style`.
- **Content:** See the [code](component-api-proposals.md#select). `alignItemWithTrigger` is a prop of the popup too.
- **Accessibility:** ours: arrow and check mark are hidden. `aria-label` on the popup goes to the list. The app's: a name for the trigger.
- **Also test:** objects as values with `isItemEqualToValue`; typing finds an item; form value; `alignItemWithTrigger`.
- **Not exported:** `Label`, `Backdrop`, `Arrow`, `ScrollDownArrow`, `ScrollUpArrow`.
- **Note:** The scroll arrows of Base UI have no CSS, so they are not in the popup.
- **Built in c2:** Base UI's portal has no `keepMounted` here. Once the trigger had focus, Base UI keeps the closed list in the page, `hidden`. After a form's `reset()` the choice stays, shown and sent alike: Base UI 1.8.0 does that, and its own select is the same. A new `key` brings back only a value that the app does not hold; one that it holds, the app sets back. [Form](#form) says how for a whole form.

### combobox

- **Exports:** `Combobox`°, `ComboboxValue`°, `ComboboxList`° (div), `ComboboxGroup`° (div), `ComboboxCollection`°, `useComboboxFilter`°, `ComboboxInputGroup` (div), `ComboboxInput` (input), `ComboboxClear` (button), `ComboboxTrigger` (button), `ComboboxValueTrigger` (button), `ComboboxSearch` (input), `ComboboxPopup` (div; `portal`, `positioner`), `ComboboxEmpty` (div), `ComboboxItem` (div; `indicator`), `ComboboxGroupLabel` (div), `ComboboxChips` (div), `ComboboxChip` (div), `ComboboxChipRemove` (button; `aria-label` required), `ComboboxSeparator` (div).
- **State in the CSS:** `aria-disabled`, `data-disabled`, `data-ending-style`, `data-highlighted`, `data-invalid`, `data-readonly`, `data-side` (none), `data-starting-style`.
- **Content:** See the [code](component-api-proposals.md#combobox).
- **Accessibility:** ours: clear and open buttons have names, which `aria-label` replaces. `ComboboxChipRemove` requires `aria-label`. The app's: a name for the input, text of the empty state, an `aria-label` per removable chip.
- **Also test:** one, several and object values; filter; search inside the popup; Backspace removes a chip.
- **Not exported:** `Label`, `Status`, `Backdrop`, `Arrow`, `Icon`, `Row`, `useFilteredItems`, `createItems`.
- **Note:** **Two classes share one part and one part has two looks**: the input alone or inside the popup (`ComboboxInput`, `ComboboxSearch`), the trigger as an icon or as a field (`ComboboxTrigger`, `ComboboxValueTrigger`). `bui-combobox-separator` has CSS that no showcase uses; `ComboboxSeparator` exports it.
- **Built in c2:** `ComboboxValueTrigger` and `ComboboxSearch` have types of their own, `ComboboxValueTriggerProps` and `ComboboxSearchProps`. The type of the value comes from `value` or `defaultValue`; with `items` alone Base UI leaves it open, whatever the `filter`. `reset()` leaves the choice, as in Select, and Escape on a closed combobox clears it: both are Base UI's.

### autocomplete

- **Exports:** `Autocomplete`°, `AutocompleteList`° (div), `AutocompleteGroup`° (div), `AutocompleteCollection`°, `useAutocompleteFilter`°, `AutocompleteInput` (input), `AutocompletePopup` (div; `portal`, `positioner`), `AutocompleteEmpty` (div), `AutocompleteItem` (div), `AutocompleteGroupLabel` (div), `AutocompleteSeparator` (div).
- **State in the CSS:** `aria-disabled`, `data-disabled`, `data-ending-style`, `data-highlighted`, `data-invalid`, `data-readonly`, `data-side` (none), `data-starting-style`.
- **Content:** The app's `items`, and a function as child of `AutocompleteList`.
- **Accessibility:** ours: nothing extra. The app's: a name for the input, text of the empty state.
- **Also test:** `mode`, `autoHighlight`, `limit`, grouped items; Enter takes the highlighted text.
- **Not exported:** `Value`, `Trigger`, `InputGroup`, `Icon`, `Clear`, `Status`, `Backdrop`, `Arrow`, `Row`, `useFilteredItems`.
- **Note:** The value is always text, so there is no `onItemChange`; for a choice from a list, use Combobox. `bui-autocomplete-separator` has CSS that no showcase uses.
- **Built in e:** distance 6; no default `align`, so Base UI's holds, centered, and the showcases ask for `start`. `cancel()` in `onValueChange` does not keep the old text, since Base UI 1.8.0 takes the new one before it asks; an app that refuses a change holds the `value`. `AutocompleteEmpty` passes `ref`, `className` and the rest to the outer part, which stays in the page so that the text is announced; `bui-autocomplete-empty` is on a `div` in it.

### menu

- **Exports:** `Menu`°, `MenuTrigger`° (button), `MenuGroup`° (div), `MenuRadioGroup`° (div), `MenuSubmenu`°, `createMenuHandle`°, `MenuPopup` (div; `portal`, `positioner`, `arrow`), `MenuSubmenuPopup` (div; `portal`, `positioner`, `arrow`), `MenuItem` (element; `tone`), `MenuLinkItem` (element; `tone`), `MenuCheckboxItem` (element; `indicator`), `MenuRadioItem` (element; `indicator`), `MenuSubmenuTrigger` (element; `icon`), `MenuGroupLabel` (div), `MenuSeparator` (div).
- **State in the CSS:** `aria-disabled`, `data-disabled`, `data-ending-style`, `data-highlighted`, `data-popup-open`, `data-readonly`, `data-side` (bottom, left, none, right, top), `data-starting-style`.
- **Content:** Trigger look, content and the element the popup belongs to are the app's. Check marks are included, and `MenuSubmenuTrigger` draws "›"; `indicator` and `icon` replace them.
- **Accessibility:** ours: icons are hidden. The app's: a name for an icon-only trigger. `closeOnClick` for items that should close or stay.
- **Also test:** arrow keys, typing, submenu by key and by pointer; focus returns to a `Button` used as trigger; distances 6, 10 with arrow, 2 for a submenu.
- **Not exported:** `Backdrop`, `Viewport`, `Handle`.
- **Note:** An item with `tone="danger"` is not only red: its text has to say what it does.
- **Built in c1:** no default `side` or `align`, so Base UI's hold: below and centered, a submenu beside its item. The showcases ask for `align="start"`. A submenu with an `arrow` also has the distance 10.

### context-menu

- **Exports:** `ContextMenu`°, `ContextMenuCheckboxItem`² (element; `indicator`), `ContextMenuGroup`² (div), `ContextMenuGroupLabel`² (div), `ContextMenuItem`² (element; `tone`), `ContextMenuLinkItem`² (element; `tone`), `ContextMenuRadioGroup`² (div), `ContextMenuRadioItem`² (element; `indicator`), `ContextMenuSeparator`² (div), `ContextMenuSubmenu`², `ContextMenuSubmenuPopup`² (div; `portal`, `positioner`, `arrow`), `ContextMenuSubmenuTrigger`² (element; `icon`), `ContextMenuTrigger`° (div), `ContextMenuArea` (div), `ContextMenuPopup` (div; `portal`, `positioner`).
- **State in the CSS:** `data-popup-open`.
- **Content:** `ContextMenuTrigger` wraps any content; `ContextMenuArea` is the same part with the dashed look of the showcase.
- **Accessibility:** ours: nothing extra. The app's: **Another way to the same actions**: the area cannot be reached by keyboard (BF-52). A name for the popup.
- **Also test:** right click and long press open at the pointer; `ContextMenuItem` is the same function as `MenuItem`.
- **Not exported:** `Backdrop`, `Arrow`.
- **Note:** Eleven of its exports come from `./menu`. The popup is its own, because Base UI places it by the pointer: no default `side`, `align` or offset is set. `add context-menu` therefore also installs `menu.tsx`.
- **Built in e:** without an offset of the app the popup is 2 beside and 5 above the pointer, which Base UI sets.

### menubar

- **Exports:** `Menubar` (div), `MenubarTrigger` (button), `MenubarMenu`², `MenubarGroup`² (div), `MenubarRadioGroup`² (div), `MenubarSubmenu`², `MenubarPopup`² (div; `portal`, `positioner`, `arrow`), `MenubarSubmenuPopup`² (div; `portal`, `positioner`, `arrow`), `MenubarItem`² (element; `tone`), `MenubarLinkItem`² (element; `tone`), `MenubarCheckboxItem`² (element; `indicator`), `MenubarRadioItem`² (element; `indicator`), `MenubarSubmenuTrigger`² (element; `icon`), `MenubarGroupLabel`² (div), `MenubarSeparator`² (div).
- **State in the CSS:** `aria-disabled`, `data-disabled`, `data-orientation` (vertical), `data-popup-open`, `data-readonly`.
- **Content:** One `MenubarMenu` per menu, with a `MenubarTrigger` and a `MenubarPopup`.
- **Accessibility:** ours: nothing extra. The app's: a name for the bar.
- **Also test:** arrow keys move between open menus; vertical opens to the side; `modal={false}`; `MenubarItem` is the same function as `MenuItem`; a use that imports only `./menubar`.
- **Note:** All but the bar and its trigger come from `./menu`, so `add menubar` also installs `menu.tsx`. `Menu`'s own names work in it as well. In a vertical bar Base UI opens the popup to the side by itself; the showcase does not set it.
- **Built in e:** with an arrow key from one open menu to the next, focus is on the new menu, not yet on an item; the next arrow lights the first. Base UI does that.

### dialog

- **Exports:** `Dialog`°, `DialogTrigger`° (button), `DialogClose`° (button), `createDialogHandle`°, `DialogPopup` (div; `backdrop`, `portal`), `DialogTitle` (heading), `DialogDescription` (p), `DialogActions` (div).
- **State in the CSS:** `data-ending-style`, `data-starting-style`.
- **Content:** See the [code](component-api-proposals.md#dialog).
- **Accessibility:** ours: nothing extra. The app's: `DialogTitle`, or `aria-label` on the popup.
- **Also test:** focus goes in and returns; Escape; nested; long content scrolls; `backdrop={false}`; `createDialogHandle` with a detached trigger.
- **Not exported:** `Viewport`, `Handle`.

### alert-dialog

- **Exports:** `AlertDialog`°, `AlertDialogTrigger`° (button), `AlertDialogClose`° (button), `createAlertDialogHandle`°, `AlertDialogPopup` (div; `backdrop`, `portal`), `AlertDialogTitle` (heading), `AlertDialogDescription` (p), `AlertDialogActions` (div), `AlertDialogConfirm` (button).
- **State in the CSS:** `aria-disabled`, `data-disabled`, `data-ending-style`, `data-readonly`, `data-starting-style`.
- **Content:** Title, description and actions are the app's. `AlertDialogConfirm` is `AlertDialogClose` with the red button.
- **Accessibility:** ours: nothing extra; Base UI does not close it by a click outside. The app's: title and description, the verb on the confirm button, and what happens on `onClick`.
- **Also test:** a click outside does not close; focus starts on an action; Confirm runs `onClick`, then closes; it stays open after `preventBaseUIHandler()`.
- **Not exported:** `Viewport`, `Handle`.
- **Note:** `AlertDialogConfirm` closes at once. **For a request that can fail**, control `open` on the root, call `event.preventBaseUIHandler()` in `onClick`, and set `open` to `false` when the request has succeeded; show the error in the dialog otherwise. The part itself has no waiting state. It imports `./button`.
- **Built in e:** `AlertDialogConfirm` gives `render` and `nativeButton` to its `Button`, so another element, such as a `div`, can take its place; not a link. The `Button` writes `tabindex="0"`, as in the showcase today.

### drawer

- **Exports:** `Drawer`, `DrawerTrigger`° (button), `DrawerClose`° (button), `createDrawerHandle`°, `DrawerPopup` (div; `backdrop`, `portal`, `viewport`), `DrawerTitle` (heading), `DrawerDescription` (p), `DrawerActions` (div).
- **State in the CSS:** `data-ending-style`, `data-starting-style`, `data-swipe-direction` (down, left, up), `data-swiping`.
- **Content:** Title, description and actions are the app's. The popup includes backdrop, viewport and content; `viewport` takes that part's props.
- **Accessibility:** ours: nothing extra. The app's: `DrawerTitle` or `aria-label`; a visible way to close, since a swipe is not one for everyone.
- **Also test:** four directions; swipe closes; the button and Escape do too; `backdrop={false}` with `modal={false}`; `data-side` in all four directions, `down` when left out, and no `data-side` with `DrawerPopup` under Base UI's own `Drawer.Root`.
- **Not exported:** `Indent`, `IndentBackground`, `Provider`, `SwipeArea`, `VirtualKeyboardProvider`, `Handle`.
- **Note:** The edge is Base UI's `swipeDirection` on the root, not a `side` of the popup; left out, it is `down`. `Drawer` is wrapped only to pass that direction to the viewport, whose `data-side` stays as today although no CSS of ours reads it. The cast keeps the type of `payload`. Snap points, nesting effects and the swipe area have no CSS of ours: use Base UI's parts and props with your own styles. The wrapper:

  ```tsx
  const Side = React.createContext<Base.Root.Props["swipeDirection"]>(undefined);

  export const Drawer = function Drawer({ swipeDirection = "down", ...props }: Base.Root.Props) {
    return <Side.Provider value={swipeDirection}><Base.Root swipeDirection={swipeDirection} {...props} /></Side.Provider>;
  } as typeof Base.Root;
  ```

  `DrawerPopup` reads it: `<Base.Viewport data-side={React.useContext(Side)} …>`.
- **Built in e:** the type `DrawerProps` is exported too, for apps that choose the direction. On opening, focus is on the popup itself. A `DrawerPopup` under Base UI's own `Drawer.Root` that is nested in a `Drawer` of ours gets the outer one's `data-side`; no CSS of ours reads it.

### popover

- **Exports:** `Popover`°, `PopoverTrigger`° (button), `createPopoverHandle`°, `PopoverPopup` (div; `backdrop`, `portal`, `positioner`, `arrow`), `PopoverTitle` (heading), `PopoverDescription` (p), `PopoverClose` (button).
- **State in the CSS:** `data-ending-style`, `data-side` (bottom, left, right, top), `data-starting-style`.
- **Content:** Trigger look, content and the element the popup belongs to are the app's. `backdrop` takes Backdrop props; without it there is none.
- **Accessibility:** ours: nothing extra. The app's: `PopoverTitle` or `aria-label`; a name for `PopoverClose` if it has only an icon.
- **Also test:** all four sides with arrow; `modal`; `openOnHover` on the trigger; focus returns.
- **Not exported:** `Viewport`, `Handle`.
- **Note:** In Dialog the backdrop is on unless `false`; here it is off unless given. Both match today.

### preview-card

- **Exports:** `PreviewCard`°, `createPreviewCardHandle`°, `PreviewCardTrigger` (a), `PreviewCardPopup` (div; `portal`, `positioner`, `arrow`), `PreviewCardTitle` (element), `PreviewCardDescription` (span).
- **State in the CSS:** `aria-disabled`, `data-disabled`, `data-ending-style`, `data-readonly`, `data-side` (bottom, left, right, top), `data-starting-style`.
- **Content:** The trigger is a link with the app's text and `href`.
- **Accessibility:** ours: nothing extra. The app's: the page behind the link says everything the card shows: touch and screen reader users may never see the card.
- **Also test:** hover and keyboard focus open it; the link still works; arrow.
- **Not exported:** `Backdrop`, `Viewport`, `Handle`.
- **Note:** Title and description are plain text of ours (`strong`, `span`); Base UI has no such parts and links nothing.
- **Built in e:** distance 8, with an `arrow` 12, as in Popover; no default `side` or `align` in either.

### tooltip

- **Exports:** `Tooltip`°, `TooltipProvider`°, `TooltipTrigger`° (button), `createTooltipHandle`°, `TooltipPopup` (div; `portal`, `positioner`, `arrow`).
- **State in the CSS:** `data-ending-style`, `data-side` (bottom, left, right, top), `data-starting-style`.
- **Content:** Trigger look and text are the app's. One `TooltipProvider` around the app shares the delay.
- **Accessibility:** ours: nothing extra. The app's: **The trigger's own name.** Base UI does not connect the tooltip to it, so an icon button needs `aria-label` as well.
- **Also test:** hover and focus open, Escape closes; arrow; a second tooltip opens without delay in one provider.
- **Not exported:** `Viewport`, `Handle`.
- **Note:** No `Provider` is hidden in `Tooltip`: each would have its own delay.
- **Built in c1. Difference to the showcases**, also in the one of Kbd: the trigger is a `Button` now, which writes `tabindex="0"`, as the triggers of Dialog and Menu do. A native button is a tab stop with or without it.

### navigation-menu

- **Exports:** `NavigationMenu` (element), `NavigationMenuList` (ul), `NavigationMenuItem`° (li), `NavigationMenuTrigger` (button; `icon`), `NavigationMenuTriggerLink` (a), `NavigationMenuContent` (div), `NavigationMenuLink` (a), `NavigationMenuLinkTitle` (span), `NavigationMenuLinkDescription` (span), `NavigationMenuPopup` (element; `portal`, `positioner`).
- **State in the CSS:** `aria-disabled`, `aria-orientation`, `data-active`, `data-disabled`, `data-ending-style`, `data-orientation` (vertical), `data-popup-open`, `data-readonly`, `data-starting-style`.
- **Content:** The app's items. Content and links are the app's; `icon` replaces the arrow of the trigger. The popup is placed once, after the list.
- **Accessibility:** ours: the arrow is hidden. `data-orientation` on the root, which the CSS reads and Base UI does not set. The app's: a name when the page has more than one `nav`. `active` on the current link.
- **Also test:** Tab order through open content; the popup changes size between items; vertical is a column and opens to the side; `render` with a router link.
- **Not exported:** `Backdrop`, `Arrow`.
- **Note:** **One class, two parts:** `bui-navigation-menu-trigger` is on the trigger and on a plain link in the bar. The second is `NavigationMenuTriggerLink`. For the vertical bar the app sets `side` on the popup. Base UI's nested `Root` works with the same parts, without a look of ours.

### toast

- **Exports:** `Toast` (div), `ToastProvider`°, `useToastManager`°, `createToastManager`°, `ToastText` (div), `ToastTitle` (heading), `ToastDescription` (p), `ToastAction` (button), `ToastClose` (button), `ToastViewport` (div; `children`, `portal`).
- **State in the CSS:** `aria-disabled`, `data-behind`, `data-disabled`, `data-ending-style`, `data-expanded`, `data-limited`, `data-readonly`, `data-starting-style`, `data-swipe-direction` (right), `data-swiping`, `data-type` (error, success).
- **Content:** `ToastProvider` around the app, one `ToastViewport` inside it. Left alone, the viewport draws every toast with title, description, action and close. A function as child draws them another way.
- **Accessibility:** ours: close is "Dismiss". The viewport gives focus back when the last toast in it closes. Base UI names the region "Notifications". The app's: texts, `type`, `priority: "high"` for errors, `timeout` long enough to read. An action is also reachable elsewhere.
- **Also test:** a default and a custom toast; focus returns to where it was; `promise` goes through its three states; F6; swipe.
- **Not exported:** `Positioner`, `Arrow`.
- **Note:** **The family that fits the rules least.** The app calls a hook and does not write the root. `ToastViewport` contains a loop and the 15 lines that return focus, which are in the showcase today; without them each app would have to copy them (BF-51 is the same kind of loss). Its `children` is a function, unlike Base UI's. `ToastAction` draws nothing without an action.
- **Built in e. Difference to the showcases:** the buttons that show a toast are a `Button` now, which writes `tabindex="0"`, as the triggers of Dialog and Menu do. When one of several toasts is closed, focus goes to the next one, as Base UI does it; after the last it goes back to the app.

### tabs

- **Exports:** `Tabs` (div), `TabsList` (div), `TabsTab` (element), `TabsPanel` (div).
- **State in the CSS:** `aria-disabled`, `data-active`, `data-disabled`, `data-orientation` (vertical), `data-readonly`.
- **Content:** See the [code](component-api-proposals.md#tabs).
- **Accessibility:** ours: nothing extra. The app's: a name for the list; the same `value` on tab and panel.
- **Also test:** arrow keys; `activateOnFocus`; the line follows the active tab; vertical.
- **Built in c2:** as planned, no difference to the showcases.

### accordion

- **Exports:** `Accordion` (div), `AccordionItem` (div), `AccordionTrigger` (element; `header`, `icon`), `AccordionPanel` (div).
- **State in the CSS:** `aria-disabled`, `data-disabled`, `data-ending-style`, `data-panel-open`, `data-readonly`, `data-starting-style`.
- **Content:** The app's items. The trigger includes heading and arrow, the panel its padding box.
- **Accessibility:** ours: the arrow is hidden. The app's: the heading level: `header={{ render: <h2 /> }}`; left out, it is `h3`.
- **Also test:** one and several open; `keepMounted` and `hiddenUntilFound`; the ref is the button, `header.ref` the heading.
- **Note:** `className` of `AccordionPanel` goes to the panel that animates its height. Padding belongs on the box inside; the token does that.
- **Built in f:** `AccordionProps<Value>` keeps the type of the values, as Base UI's does: `value={["a"]}` gives `onValueChange` text, a list of numbers gives numbers. An `icon` of the app is drawn as it is, so the app hides it from screen readers.

### collapsible

- **Exports:** `Collapsible` (div), `CollapsibleTrigger` (button; `icon`), `CollapsiblePanel` (div).
- **State in the CSS:** `aria-disabled`, `data-disabled`, `data-ending-style`, `data-panel-open`, `data-readonly`, `data-starting-style`.
- **Content:** The trigger includes its arrow, the panel its padding box.
- **Accessibility:** ours: the arrow is hidden. The app's: text of the trigger that is right open and closed.
- **Also test:** controlled `open`; `keepMounted`; height animation; no motion when reduced.
- **Built in f:** an `icon` of the app is drawn as it is, so the app hides it from screen readers.

### avatar

- **Exports:** `Avatar` (span), `AvatarImage` (img), `AvatarFallback` (span).
- **State in the CSS:** none.
- **Content:** Image and fallback are the app's.
- **Accessibility:** ours: nothing extra. The app's: `alt`: the person's name, or empty beside the name. Initials alone are read as letters; hide them there too.
- **Also test:** the fallback shows until the image is loaded and when it fails; `render` with a framework's image.
- **Note:** BF-49: the token `avatar.lineHeight` has no effect. No API depends on it.
- **Built in f:** a framework's image given with `render` needs `keepMounted`: it loads in its place, hidden from screen readers until it is there. Without it Base UI loads `src` a second time, by itself, before it shows the element.

### progress

- **Exports:** `Progress` (div), `ProgressLabel` (span), `ProgressValue` (span), `ProgressTrack` (div).
- **State in the CSS:** `data-indeterminate`.
- **Content:** `ProgressLabel`, `ProgressValue`, then `ProgressTrack`, which includes the filled part.
- **Accessibility:** ours: nothing extra. The app's: `ProgressLabel` or `aria-label`. Say when it is done.
- **Also test:** `null`, 0 and `max`; `format`; a function as child of the value.
- **Note:** `bui-progress-label` is on the label today without a CSS rule. It stays, so that the markup does not change.

### meter

- **Exports:** `Meter` (div), `MeterLabel` (span), `MeterValue` (span), `MeterTrack` (div).
- **State in the CSS:** none.
- **Content:** As Progress.
- **Accessibility:** ours: nothing extra. The app's: `MeterLabel` or `aria-label`; `getAriaValueText` when the number alone is not clear.
- **Also test:** `min`, `max` and `format`.
- **Note:** `bui-meter-label` has no CSS rule either. The CSS has no tone for a high value, so there is no prop.

## Native HTML

### button-group

- **Exports:** `ButtonGroup` (div; `size`, `orientation`), `ButtonGroupButton` (element; `variant`, `iconOnly`), `ButtonGroupDivider` (span), `ButtonGroupText` (span).
- **`render`:** `ButtonGroupButton`.
- **State in the CSS:** `data-icon`, `data-orientation` (vertical), `data-popup-open`.
- **Content:** `ButtonGroupButton`s or plain `Button`s, the app's `Input`s or menus, `ButtonGroupDivider`, `ButtonGroupText`, another `ButtonGroup`.
- **Accessibility:** ours: `role="group"`. The divider is hidden. The app's: a name for the group and for icon-only buttons.
- **Also test:** corners of first and last child with a menu trigger and an input; nested groups; vertical.
- **Note:** Size is set on the group and reaches its buttons through CSS; `Button` alone has none. `ButtonGroupButton` is `Button` from `./button` with `iconOnly`; the group's own file needs no `"use client"`, but its buttons run in the browser. The CSS places children directly inside: a wrapper `div` around a button breaks the joined corners.

### input-group

- **Exports:** `InputGroup` (div), `InputGroupInput`² (element), `InputGroupAddon` (span; `align`, `variant`), `InputGroupButton` (element; `end`, `variant`, `iconOnly`).
- **State in the CSS:** `data-align` (block), `data-disabled`, `data-icon`, `data-invalid`, `readonly`.
- **Content:** One `InputGroupInput`, or the app's `Textarea`, with `InputGroupAddon`s and `InputGroupButton`s around it. Default addon is a `span`; `align="block"` makes a row of its own and a `div`.
- **Accessibility:** ours: nothing extra. The app's: the name of the input; `aria-hidden` on decorative addons; names of icon-only buttons; focus after Clear (BF-51).
- **Also test:** states of the inner control reach the frame: disabled, invalid, read-only; a click on text in the addon; Textarea.
- **Note:** `InputGroupButton` is `Button` from `./button` with one or two more classes. The second, `bui-input-group-end`, is a **modifier written as a class**, not as an attribute; the flag `end` sets it. The frame reads its state from the control through CSS, so the group itself has no `disabled` or `invalid`.
- **Built in d:** the file needs no `"use client"`, against the first version of this matrix: like Button group it imports only its siblings and native markup, and those have the directive. A server page can render it, and is sent the code of Button and Input only. Nothing changes for accessibility or for apps.

### textarea

- **Exports:** `Textarea` (textarea; `autosize`, `resize`), `TextareaFooter` (div), `TextareaCount` (p; `over`).
- **State in the CSS:** `data-autosize`, `data-over`, `data-resize`.
- **Content:** `TextareaFooter` holds help text and `TextareaCount`; the app counts.
- **Accessibility:** ours: `TextareaCount` is a `Field.Description`, so it is linked to the control. The app's: a name; the text of the count; not only color when it is over.
- **Also test:** `rows`, `maxLength` and the ref reach the `textarea`; `autosize` where the browser supports `field-sizing`; error and description links.
- **Note:** Native element, Base UI's Input around it, so that `Field` works. `TextareaCount` throws outside a `Field`: that is Base UI's rule.
- **Built in d:** it is Base UI's `Field.Control` with a `textarea` in it, so `className` and `style` also take a function of the state; there is no `render`. A form's `reset()` works. **Difference to the showcases:** outside a `Field` it now has the id that Base UI generates, and `data-disabled` when disabled, as Native select. Nothing refers to that id, and the look does not change.

### native-select

- **Exports:** `NativeSelect` (select; `size`, `htmlSize`, `icon`, `wrapper`).
- **State in the CSS:** `multiple`.
- **Content:** The app's `option`s and `optgroup`s. `icon` replaces the arrow; none with `multiple`.
- **Accessibility:** ours: the arrow is hidden. The app's: a name.
- **Also test:** `Field` links; `multiple`; the ref is the `select`; keys are the browser's.
- **Note:** **`className` goes to the `select`, `wrapper` to the `span` around it**, which carries `bui-native-select` and the size. `size` is ours, the native number is `htmlSize`. There is no `onValueChange`: with `multiple`, Base UI would pass only the first value.
- **Built in c1:** it is Base UI's `Field.Control` with a `select` in it, so `className` and `style` also take a function of the state; there is no `render`. `icon` has to be an `svg`, which the CSS places. **Difference to the showcases:** outside a `Field` six of eight variants were a plain `select`; now each has the id that Base UI generates, and `data-disabled` when disabled. Nothing refers to that id, and the rule for `data-disabled` says the same as the one for `:disabled`, so the look does not change.
- **With `multiple` in a `Field`**, `onFormSubmit` of `Form` and `validate` of the `Field` get only the first value, since Base UI reads `value` of the element. `new FormData(form).getAll(name)` has them all: [#132](https://github.com/1felek/bambiui/issues/132), and [what an app does](../../cli/README.md#forms-reset-and-multiple-native-selects).

### card

- **Exports:** `Card` (element; `size`, `orientation`, `variant`, `divided`), `CardHeader` (element), `CardTitle` (heading), `CardDescription` (p), `CardAction` (div), `CardContent` (div), `CardFooter` (element), `CardMedia` (img; `alt` required), `CardBody` (div), `CardLink` (a).
- **`render`:** `Card`, `CardTitle`, `CardAction`, `CardMedia`, `CardLink`.
- **State in the CSS:** `data-divided`, `data-orientation` (horizontal).
- **Content:** The app's parts in any order; `CardBody` groups the parts beside the picture of a horizontal card.
- **Accessibility:** ours: `alt` is required on `CardMedia`; empty is allowed. The app's: heading level through `render` on `CardTitle` (left out: `h3`). In a link card, one `CardLink` in the title and no other link under it.
- **Also test:** the whole link card reacts, with one link in the tab order; `render` as `form`, router link and framework image.
- **Note:** `Card` takes `render`, because one showcase is a `form`. `CardAction` takes it so that the class can sit on the `Button` itself, as today.

### item

- **Exports:** `Item` (div; `size`, `variant`), `ItemMedia` (span; `variant`), `ItemImage` (img; `alt` required), `ItemContent` (div), `ItemTitle` (span), `ItemDescription` (span), `ItemActions` (div), `ItemHeader` (div), `ItemFooter` (div), `ItemGroup` (ul; `divided`), `ItemChevron` (svg).
- **`render`:** `Item`, `ItemImage`, `ItemContent`, `ItemTitle`, `ItemActions`, `ItemHeader`, `ItemFooter`.
- **State in the CSS:** `aria-disabled`, `data-disabled`, `data-divided`, `data-readonly`, `dir`.
- **Content:** Media, content and actions are the app's; `ItemGroup` is a `ul` and the app writes its `li`s.
- **Accessibility:** ours: `alt` is required on `ItemImage`. The chevron is hidden. The app's: for a row that is a link or button, `render` on `Item`, and no other control inside it.
- **Also test:** `render` as `a` and `button`; phrasing content inside both; focus ring; divided group.
- **Note:** Inside a link or button only `span`-like elements are valid HTML. So `ItemTitle` and `ItemDescription` are `span`s, and the `div` parts take `render={<span />}`.
- **Built in f:** an `ItemTitle` that is a heading has the browser's size for headings in a page without a CSS reset; the CSS sets only its weight. The app sets the size there.

### badge

- **Exports:** `Badge` (span; `size`, `variant`, `tone`), `BadgeDot` (span), `BadgeText` (span), `BadgeHidden` (span), `BadgeRemove` (button; `aria-label` required).
- **`render`:** `Badge`.
- **State in the CSS:** `aria-disabled`, `data-disabled`, `data-readonly`.
- **Content:** Text, `BadgeDot`, the app's icon or `Spinner`. `BadgeText` shortens a long text.
- **Accessibility:** ours: the dot is hidden. `aria-label` is required on `BadgeRemove`. The app's: what a bare number counts, in `BadgeHidden`. **Where focus goes after a badge is removed** (BF-51).
- **Also test:** All 4 looks with all 7 tones, the unnamed ones included; `render` as link.
- **Note:** No variant or tone is the solid primary look. It has no name in the CSS, so none in the type.
- **Built in f. Difference to the showcases:** `BadgeDot` has `aria-hidden="true"`, as listed above; the stored dot has none. It holds nothing to read, so nothing changes for the user.

### kbd

- **Exports:** `Kbd` (element; `size`, `variant`), `KbdGroup` (element), `KbdHidden` (span).
- **`render`:** `KbdGroup`.
- **State in the CSS:** none.
- **Content:** The key, or several `Kbd`s in a `KbdGroup`.
- **Accessibility:** ours: nothing extra. The app's: the spoken name of a symbol: the sign in an `aria-hidden` `span`, the word in `KbdHidden`.
- **Also test:** in text, a `Button` and a tooltip.
- **Note:** No table of key names or platform check: that is behavior the showcases do not have. `KbdGroup` takes `render` because a sequence is a `span`, a combination a `kbd`.

### alert

- **Exports:** `Alert` (div; `icon`, `shape`, `variant`, `tone`), `AlertContent` (div), `AlertTitle` (p), `AlertDescription` (p), `AlertActions` (div), `AlertAction` (button), `AlertClose` (button).
- **`render`:** `AlertTitle`, `AlertDescription`, `AlertAction`.
- **State in the CSS:** `aria-disabled`, `data-disabled`, `data-readonly`, `data-shape` (banner).
- **Content:** The icon follows the tone; `icon` replaces it, `false` removes it. Title, text and actions are the app's.
- **Accessibility:** ours: the icon is hidden. Close is "Dismiss". The app's: `role="alert"` or `"status"` when it appears later: not a default, since most alerts are there from the start. Focus after closing (BF-51). `render` on `AlertTitle` for a heading.
- **Also test:** icon per tone; `icon={false}`; the app's role; a list inside `AlertDescription render={<div />}`.
- **Built in f:** `icon={null}` removes the icon too. An `AlertTitle` that is a heading has the browser's size for headings in a page without a CSS reset; the CSS sets only its weight. The app sets the size there.

### empty

- **Exports:** `Empty` (div; `size`, `variant`), `EmptyMedia` (div; `variant`), `EmptyHeader` (div), `EmptyTitle` (heading), `EmptyDescription` (p), `EmptyActions` (div).
- **`render`:** `EmptyTitle`.
- **State in the CSS:** none.
- **Content:** All content is the app's; `EmptyMedia variant="icon"` puts a tile behind an icon.
- **Accessibility:** ours: nothing extra. The app's: `aria-hidden` on the picture; heading level through `render` (left out: `h3`); a live region if it replaces results.
- **Also test:** with an icon and with avatars.
- **Note:** Its CSS has a rule for `bui-avatar` inside the media, which is why `needs` names Avatar; the component does not import it.

### skeleton

- **Exports:** `Skeleton` (span; `shape`, `animation`), `SkeletonStack` (div), `SkeletonRow` (div), `SkeletonHidden` (span).
- **`render`:** no part.
- **State in the CSS:** `data-animation` (none, wave), `data-shape` (circle, text).
- **Content:** Size through `style` or `className`; the app builds the shape of its content.
- **Accessibility:** ours: `aria-hidden` on every `Skeleton`. The app's: `aria-busy` on the region and a text in `SkeletonHidden`. The same size as the real content.
- **Also test:** nothing but the hidden text is read; no motion when reduced.
- **Built in f. Difference to the showcases:** each `Skeleton` has `aria-hidden="true"`, as listed above. The stored ones inside a hidden stack or row have it only through that. What is read is the same.

### spinner

- **Exports:** `Spinner` (span; `size`, `tone`), `SpinnerStatus` (span; `orientation`), `SpinnerHidden` (span).
- **`render`:** no part.
- **State in the CSS:** `data-orientation` (vertical).
- **Content:** `SpinnerStatus` holds the spinner and a text, visible or in `SpinnerHidden`.
- **Accessibility:** ours: `aria-hidden` on the spinner, `role="status"` on `SpinnerStatus`. The app's: the text. In a button, keep its name and use `focusableWhenDisabled`.
- **Also test:** in `Button` with `tone="current"`; label below.
- **Note:** A bare `<Spinner />` says nothing to a screen reader, on purpose: most stand beside a text.
- **Built in c1. Difference to the showcases:** `LabelBelow` was a `div`, the only one of eight. `SpinnerStatus` is a `span` without `render`, as listed above, so it is a `span` there too. The CSS gives both `display: flex`, and the look is the same.

### breadcrumb

- **Exports:** `Breadcrumb` (element), `BreadcrumbList` (ol), `BreadcrumbItem` (li), `BreadcrumbLink` (a), `BreadcrumbPage` (span), `BreadcrumbText` (span), `BreadcrumbSeparator` (li), `BreadcrumbMenuButton` (button).
- **`render`:** `BreadcrumbLink`.
- **State in the CSS:** `aria-disabled`, `data-disabled`, `data-popup-open`, `data-readonly`, `dir`.
- **Content:** The app writes items and separators, and decides what to leave out of a long path. The separator is a chevron; children replace it.
- **Accessibility:** ours: the landmark is "Breadcrumb". Separators are hidden. `BreadcrumbPage` has `aria-current="page"`. The app's: names for icon-only links and the menu of hidden steps.
- **Also test:** `BreadcrumbMenuButton` as `render` of `MenuTrigger`; `render` with a router link; right to left turns the chevron.
- **Note:** The menu needs `menu.tsx`, but only in apps that use one. `BreadcrumbMenuButton` is a native `button` and not a `Menu.Trigger`, so that the file works on the server without JavaScript.

### pagination

- **Exports:** `Pagination` (element; `size`, `variant`), `PaginationList` (ul), `PaginationLink` (a; `disabled`, `iconOnly`, `current`), `PaginationGap` (span), `PaginationText` (span), `PaginationStatus` (span), `PaginationSize` (label).
- **`render`:** `PaginationLink`.
- **State in the CSS:** `aria-current`, `aria-disabled`, `data-disabled`, `data-icon`, `data-readonly`, `dir`.
- **Content:** The app writes one `li` per page and decides the gaps. `PaginationSize` is a `label` for the app's `NativeSelect`.
- **Accessibility:** ours: the landmark is "Pagination". `current` sets `aria-current="page"`; `disabled` sets `aria-disabled` and removes the `href`. The app's: names such as "Page 3" and "Next page"; `role="status"` on the text if it changes in place.
- **Also test:** first and last page; a disabled step is no link and no Tab stop; `render` as router link and as `button`.
- **Note:** No list of pages is computed: `[1, …, 5, 6]` is app logic and stays in the example. With `render`, `disabled` cannot remove a router's `to`: leave the `render` out for a disabled step.
- **Built in f:** `disabled` also removes `onClick`: a click on a disabled step would otherwise go on past the last page. Handlers on the `render` element itself stay, like a router's address. It adds `role="link"`, which a link without an address does not have, but not with `render`, since a `button` has a role of its own and stays a Tab stop, so that focus is not lost on the last page. **Difference to the showcases:** the select in `RowsPerPage` is a `NativeSelect` and has the id that Base UI generates, as described under [native-select](#native-select).

## Extra library

### table

- **Exports:** `Table` (table; `caption` required, `striped`, `density`, `lines`, `sticky`, `box`), `TableLayout` (div), `TableBar` (div), `TableStatus` (span), `TableHidden` (span), `TableSkeleton` (span), `TableEmpty` (td), `TableDetail` (td), `TableSort` (button; `sorted`), `TableIconButton` (button; `aria-label` required).
- **`render`:** no part.
- **State in the CSS:** `aria-disabled`, `aria-expanded`, `data-align` (end), `data-density`, `data-disabled`, `data-fit`, `data-lines`, `data-part`, `data-popup-open`, `data-readonly`, `data-selected`, `data-sorted`, `data-sticky` (column, header), `data-striped`.
- **Content:** See the [code](component-api-proposals.md#table). Rows and cells are native `thead`, `tr`, `th` and `td`. `data-align="end"`, `data-fit` and `data-selected` go on them by hand.
- **Accessibility:** ours: the caption is required and names the table and its scrolling box, which is a Tab stop. The sort icon is hidden. `aria-label` is required on `TableIconButton`. The app's: `scope` on heads, `aria-sort` on the sorted one, `role="status"` on a changing count, `aria-busy` while loading, names of row checkboxes and menus.
- **Also test:** the component compiles in a project without `@tanstack/react-table`; each example with it; sticky header and column; box named and scrollable by key.
- **Note:** **Extra library in the examples only.** The component imports nothing but React; `add table` must not ask for TanStack Table, `add table --examples` must. The three attributes on native cells are the one place without type checking; three tiny cell components would add nothing else. `bui-table-search` is a class on the app's `Input`, in the example. The sort icon keeps its class and its `data-part`s, which the CSS for forced colors reads.
- **Built in c2:** the only one of the four without `"use client"`. The example uses the sources of Button, Checkbox, Input and Menu, so `add table --examples` brings these along and `add table` names them. **Differences to the showcases:** the box while loading, [below](#markup-that-changes), and the marks of the row checkboxes, whose `svg` has no `width` and `height` in our `Checkbox`; the CSS sizes it, and the look is the same.

## Where the rules fit badly

| Family | What differs | Why it is still right |
|---|---|---|
| toast | The root is a loop inside the viewport, `children` is a function, and focus is returned by our code | The app would otherwise copy those lines |
| combobox | Two names for one Base UI part, twice | One name with a mode prop would allow wrong pairs |
| navigation-menu | One class on two parts, and an attribute we set for the CSS | Trigger and link look the same in the bar |
| menubar | Two parts of its own, the rest are Menu's under new names | `add menubar` alone has to be enough; a re-export is one line and no copy |
| context-menu | The same, but with a popup of its own | Base UI places it by the pointer |
| textarea, native-select | Native element with Base UI around it; classes of two families | `Field` works only this way |
| radio-group | `orientation` is ours and only visual | The CSS has it, Base UI does not |
| input-group | A modifier that is a class, not an attribute | Changing the CSS is out of scope |
| table | Three `data-*` attributes by hand | See [the rejected `TableRow`](component-api.md#rejected) |
| badge, table, kbd, skeleton, spinner | A `*Hidden` part each, with the same rule | Each family's CSS stands alone; a shared one would be a new component |

## Markup that changes

For acceptance 3, this is the one difference known so far. Everything else has to be equal.

- **Table, Loading:** the scrolling box gets a name and is a Tab stop, as the others are.

Showcases that use Base UI's `Field.Root` without a class keep it, so nothing changes there.

## How this was checked, and what was not

A throwaway folder outside the repository held all 52 files, on 2026-12-27. After that run Menubar got its 13 borrowed parts, `ButtonGroupButton` and `InputGroupInput` were added, and `iconOnly` left `Button`; these were compiled apart from it, with 7 of the 13, and rendered once on the server. `Drawer` got its `data-side` back, compiled and compared with today's five showcases:

- **What it was:** a spike whose files used small helper functions to make the wrapped parts, which the plan [rejects](component-api.md#rejected) for the real source. So its result carries over for names and types, not for the source, which is written part by part in packages a to f.
- **Types:** one real use of every family, and wrong values that must fail, compile as intended under strict TypeScript with `exactOptionalPropertyTypes` and `noUncheckedIndexedAccess`, with the types of React 19 and of React 18. Exports, refs, own props and values in this document are printed from those types, not typed by hand.
- **Rendering:** each of the 52 uses was mounted in jsdom on React 19.2.8 and 18.3.1 without an error or warning. The 11 families besides Table that need no `"use client"` were also rendered with React's server build.
- **Names:** a script compared this document with the catalog: the same 52 ids, each once; every `bui-*` class and `data-*` attribute exists in the CSS; imports lie within `needs`.

**Not checked:** the markup of the showcases of the 45 families outside the seven in code, their look, keys, focus and screen readers in a browser, and builds in Next.js or Vite. "Also test" is a list of work to do, not of results.
