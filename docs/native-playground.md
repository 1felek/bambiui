# Native component playground (#13)

The Native playground in `/studio` configures the **live** specimen. The Base UI-only workspace has five preview-ready families, 32 discovered-only, and none fully accepted. No forced states or synthetic visual fixtures are shipped.

## Supported controls

| Family | Native props exposed | Specimen defaults |
| --- | --- | --- |
| Switch | `Root.disabled`, `Root.readOnly`, `Root.name` (interactive Notifications switch only) | `false`, `false`, `notifications` |
| Accordion | `Root.disabled`, `Root.multiple` | `false`, `false` |
| Dialog | `Root.disablePointerDismissal` | `false` |
| Radio Group | `RadioGroup.disabled`, `RadioGroup.readOnly` | `false`, `false` |
| Tabs | `Root.orientation`, `List.activateOnFocus` | `horizontal`, `false` |

These are documented APIs in `@base-ui/react@1.8.0` and checked against installed declarations by the catalog pipeline. The form name accepts 1–64 ASCII letters, digits, underscores or hyphens. It applies on submission; Escape drops the draft. Native state-bearing props (`checked`, `open`, selected `value`, and their initial-only counterparts), event handlers, render props, arbitrary JSX and portal containers are not controls. The five compositions remain uncontrolled: the native engine owns checked/open/selected state and focus, including after live prop changes. The inspector still only selects a styling target, not a native state.

## Validation and extension

A verified native prop can opt in with `control: { label, default }`. Existing `kind` determines the generated checkbox, text field, or enum select. Enum choices are constrained to verified values and the default must be a member. A prop without control metadata stays descriptive. The binding explicitly allowlists the `(part, prop)` keys it consumes; the host validates the intersection and never spreads a configuration object into a component. Each binding maps validated scalar values to named native props. No shared code branches by component or library. A unit fixture uses a new enum descriptor and binding without changing the shared controls; it does not claim native support.

## Lifetime and #14 handoff

Controls are local to the active workspace specimen and reset when switching families or reloading. Reset also remounts only the native composition to restore its initial interaction state; the styled host, portal container and scope stay stable. Live changes do not remount the composition. No playground state enters the workspace session, history, storage or canonical JSON. Foundation edits, style edits, import, undo and redo do not reset the playground. The internal architecture previews still use their existing specimens without the playground.

The [standalone exporter](export-contract.md) uses authored foundations and style overrides through the existing style resolver and scoped emitter. Native examples use explicitly reviewed composition defaults, never user playground values, current native state or control drafts.
