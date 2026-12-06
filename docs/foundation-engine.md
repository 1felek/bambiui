# Foundation engine (#6)

`app/studio/foundation/` is pure TypeScript. `schema.ts` owns the version, defaults and validation; `operations.ts` edits authored snapshots; `serialization.ts` reads and writes canonical JSON; `resolve.ts` is the token lookup boundary. `color-engine.ts` and `color-math.ts` retain the existing palette and OKLCH calculations. `units.ts` shares numeric rules with the Studio editor. None of these modules depends on Studio UI, a browser, Next.js, native components or adapters.

## Authored document: `bambiui.foundation`, version 1

`createFoundation()` returns a fresh default document. Required top-level fields are `format`, `version`, `color`, `spacing`, `shape`, and `typography`. The document contains only authored values and sparse overrides. Generated scales, resolved tokens, mode selection, text drafts, and undo history are not serialized.

| Domain | Authored fields | Defaults | Inclusive constraints |
| --- | --- | --- | --- |
| Color | `source`; `overrides.light` and `overrides.dark` (both objects, each entry optional) | `#e8673c`; both bags empty | Opaque sRGB `#rrggbb`; uppercase input is accepted and canonicalized to lowercase. No alpha, names, CSS functions or whitespace. |
| Spacing | `sm`, `md`, `lg` | `4`, `8`, `16` | `0`–`64` CSS px per token |
| Shape | `sm`, `md`, `lg` | `4`, `12`, `24` | `0`–`48` CSS px per radius |
| Typography | `fontFamily` | `system` | `system` → `system-ui, sans-serif`; `serif` → `serif`; `mono` → `ui-monospace, monospace` |
| Typography | `fontSize`, `fontWeight`, `lineHeight`, `letterSpacing` | `16`, `400`, `1.5`, `0` | Size: `10`–`32` px; weight: integer `100`–`900`; line height: unitless `0.8`–`3`; letter spacing: `-5`–`10` px |

Numeric inputs are finite JSON numbers, not strings or CSS lengths. Fractions are preserved except for font weight; negative zero is canonicalized to zero. Bounds are enforced, not clamped. Spacing and shape are literal independent values; editing one does not regrade its neighbors or require them to stay ordered. Non-color values are shared by both modes, with no second override layer.

### Color generation and inheritance

One shared seed generates seven OKLCH families (`neutral`, `primary`, `secondary`, `success`, `warning`, `danger`, `info`). The retained generator maps colors to sRGB by reducing chroma when necessary. Its 12 light-to-dark shades are mode-independent under `colorScale.<family>.<stop>`, with stops `50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950, 1000`. These name the existing 12 palette positions, not the separate 11-stop `generateColorScale()` used by the landing demo.

Each mode generates these semantic tokens: `background`, `foreground`, `muted`, `mutedForeground`, `border`, and `primary`, `secondary`, `success`, `warning`, `danger`, `info` with their matching `onPrimary`, `onSecondary`, `onSuccess`, `onWarning`, `onDanger`, `onInfo` ink tokens. References are `color.<token>`. An explicit override replaces exactly one semantic token in exactly one mode. It does not change the seed, scales, other tokens (including matching ink), or the other mode. Overrides stay explicit even when equal to the generated value and survive seed edits until removed. Generated role usage colors in the lower-level palette helper are not part of the v1 reference API.

The retained contrast helper reports ratios for explicitly supplied opaque pairs. For example, generated `foreground` on `background` and `onPrimary` on `primary` are tested in both modes. Recheck the actual pairs after overrides; the engine does not rewrite manual colors or claim WCAG certification.

## Operations and reset

`editFoundation()` returns a new validated authored snapshot without mutating the original. `set-value` replaces a shared literal; `set-color-source` replaces the seed; `set-color-override` applies one explicit color. `remove-color-override` and semantic `reset-token` are equivalent, revealing the current generated value (even if the override was already absent). `reset-token` for `color.source` restores only the seed; resetting a shared token restores only its default. `reset-domain` restores a whole domain, including both override bags for Color. `reset-document` restores all defaults. A caller can commit validated snapshots using `app/studio/editor/snapshot-history.ts` for session-only undo/redo; the engine does not own history.

## Validation, JSON and migration

`validateFoundation()` validates an untrusted JSON-shaped object and returns a detached canonical copy. It rejects unexpected, missing or malformed fields, including unknown override names and accessors or non-JSON object properties. Invalid input reports a field path via `FoundationValidationError`. For a recognized format and an integer version other than 1, it reports `UnsupportedFoundationVersionError` instead of treating the document as v1. A legacy System, Composer, Page, or raw recovery envelope is not a foundation.

`parseFoundation()` takes a JSON string (up to 8,192 JavaScript UTF-16 code units), rejects invalid JSON and duplicate object keys, and applies the same validation. `serializeFoundation()` validates and emits compact JSON in schema order, including both mode bags and only authored override entries. Key order, equivalent hex casing, and negative zero do not affect canonical output. Future versions require an explicit parser and tested migration from a supported version; until then, keep incompatible source data intact and report the error. No automatic legacy import, migration or browser persistence.

## Handoff to #7

The Base UI-only MVP does not change this boundary. Foundations stay library-independent; the [Sprint 2 handoff](sprint-2-acceptance.md#sprint-3-handoff) applies Base UI scope to product selection and export, not to token resolution.

Use `resolveFoundation()` once per authored snapshot. Its `get(ref, mode)` reads a typed value without exposing document internals. `resolve.ts` exports the downstream types `FoundationResolver`, `FoundationMode`, `TokenReference` and `TokenValue<R>`. Pass `light` or `dark` explicitly even for shared tokens. The remaining references are `spacing.<key>`, `shape.<key>`, and `typography.<field>` (see the table). `isTokenReference()` checks external reference strings; the resolver rejects unknown references and invalid modes at runtime. Lookups return tagged values (`color`, `length` in px, unitless `number`, `fontFamily`), and `tokenToCss()` formats a single value. The finite set of references points only to terminal values: there are no aliases, expressions, missing defaults, or cycles. Use the same resolver for preview and export rather than reading raw fields.

```ts
import { createFoundation } from "./app/studio/foundation/schema.ts";
import { editFoundation } from "./app/studio/foundation/operations.ts";
import { resolveFoundation, tokenToCss } from "./app/studio/foundation/resolve.ts";
import { parseFoundation, serializeFoundation } from "./app/studio/foundation/serialization.ts";

const authored = editFoundation(createFoundation(), {
  kind: "set-color-override", mode: "dark", token: "primary", value: "#aabbcc",
});
const foundation = resolveFoundation(parseFoundation(serializeFoundation(authored)));
const fill = foundation.get("color.primary", "dark").value; // "#aabbcc"
const gap = tokenToCss(foundation.get("spacing.md", "dark")); // "8px"
```

The [generic style engine (#7)](native-adapter-contract.md) consumes this resolver and validated adapter metadata. Catalog definitions (#8) own native anatomy, states, eligible targets and documented capabilities; native specimen bindings (#9) own class attachment, functional structure and portal integration. Studio and export consume the same style resolution. See [the architecture decision](metadata-driven-architecture.md). This issue does not implement any of those or expose responsive scales, component or library overrides, border geometry, custom CSS values, font loading, persistence or user-facing import/export. The transitional previews use the engine without changing controls, routes, recovery, or the in-memory lifetime of edits.
