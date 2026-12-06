# Native metadata and style engine (#7)

## Baseline and exact packages

PR [#27](https://github.com/1felek/bambiui/pull/27) merged at `fed352be9ac87b44cd189fddaf9bba612a4845cd`; [native CI passed on that merged push](https://github.com/1felek/bambiui/actions/runs/47549098909/job/145764427563) before #7 started. See the [architecture decision](metadata-driven-architecture.md) for scope. Only Base UI is targeted for MVP. Radix Primitives stays pinned for internal regression verification, not editor or export support; #17 is post-MVP.

| Library ID | Exact pin | Decision and evidence |
| --- | --- | --- |
| `base-ui` | `@base-ui/react@1.8.0` | Preserve the already installed version. Its package exports expose the documented component subpaths and ESM/CJS declarations. React and React DOM peers include `^19`. See the [1.8.0 release](https://base-ui.com/react/overview/releases/v1-8-0.md) and [Switch](https://base-ui.com/react/components/switch.md), [Accordion](https://base-ui.com/react/components/accordion.md), [Dialog](https://base-ui.com/react/components/dialog.md). |
| `radix-primitives` | `radix-ui@1.8.2` | Use the official Primitives umbrella package, not Themes, for reproducible family inventory and named namespace imports. The ESM/CJS declaration exports and peers include React and React DOM `^19.0`. Its probe subpackages resolve to Switch `1.4.2`, Accordion `1.3.2`, and Dialog `1.3.2`. See [Radix installation](https://www.radix-ui.com/primitives/docs/overview/installation), [releases](https://www.radix-ui.com/primitives/docs/overview/releases), [Switch](https://www.radix-ui.com/primitives/docs/components/switch), [Accordion](https://www.radix-ui.com/primitives/docs/components/accordion), and [Dialog](https://www.radix-ui.com/primitives/docs/components/dialog). |

React and React DOM stay at `19.2.8`. Installed exports, declaration files, native state attributes and CSS-variable evidence were checked against the docs; the docs are rolling references, not substitutes for the pin. `app/studio/catalog/pins.ts` is the inventory input, and tests compare it with the manifest, installed versions and descriptor evidence. The [#9 architecture preview route](native-preview-engine.md) verifies seven native specimens; compatible peer ranges alone do not establish runtime compatibility.

## Module and data boundary

`app/studio/style/` is TypeScript without React, DOM, Next.js, catalog data, runtime native imports, or browser storage. `fields.ts` owns typed field/value policies; `metadata.ts` and `overrides.ts` validate input; `resolve.ts` produces ordered declarations; `css.ts` shares those declarations between future preview and export. The engine accepts a [FoundationResolver](foundation-engine.md#handoff-to-7), asks `get(ref, mode)`, and uses `tokenToCss()`. It does not read authored foundation data or change the palette. `app/studio/catalog/architecture-probes.ts` collects the seven preview descriptors. It does not contain executable bindings or define the complete eligible inventory.

### `bambiui.native-metadata` version 1

`validateNativeMetadata(unknown)` checks and detaches a JSON-shaped document into a frozen runtime-validated snapshot. Serialized or cloned snapshots must be validated again. Unknown fields, missing entries, invalid names, duplicate identities, cyclic/unresolved parents, incompatible defaults and malformed selector conditions are rejected. IDs are 1–48 ASCII characters, begin with a lowercase letter and contain lowercase letters, digits or hyphens. Library IDs and package names are unique; components and binding IDs are unique per library. Each library supplies its exact stable version and package. Each family supplies:

- Identity, display name, category, named native import and stable binding ID. A binding ID is a lookup key for explicitly registered code, never a module path to evaluate. No executable metadata.
- A single rooted native anatomy. An optional list of up to eight companion `imports` allows a part to select another verified import by `importId`; without it, the primary `import` applies. Each part names its native export (or `null` for a direct, single-part import), logical parent, render role (`element`, `context`, `portal`), and `className` attachment eligibility. Logical anatomy need not match the DOM tree. `portal` describes a composition boundary: Base UI Dialog Portal creates a wrapper, while Radix Dialog Portal does not expose a class target. Neither is editable here. An `element` may also be structural-only, such as Base UI Dialog Viewport.
- Each part has a `fields` map for implicit `base`, and an ordered `states` list. Each state has an ID, a conjunction of up to four same-target conditions, and its own field map. A key is an eligible field in both modes; its value is an optional default (`null` means no declaration), not a capability inherited from `base`. Empty maps record anatomy/states without editing controls. `findNativeComponent()` and `getStyleCapabilities()` expose selection and inspection.
- A bounded list of named native props for preview controls (`boolean`, `string`, or a string enum), documented CSS-variable names/purposes, optional single scoped portal policy (`part`, `containerProp`), structural CSS requirements, example requirements, explicit unsupported capabilities and official docs/installed declaration references. Props without an optional `control` descriptor are descriptive. See the [native playground contract](native-playground.md) for the validated opt-in and explicit binding allowlist. Neither props nor variables authorize arbitrary JSX spreading or editable declarations. Bindings must enforce native prop combinations and types; preview controls do not persist in authored styles.

Validation checks data and structure, not truth of library claims. #8 must reconcile these descriptors and additional candidates with actual exports/types/docs, version checks and coverage status. #9 owns the live bindings, actual DOM attachment and browser evidence. States are never simulated by setting native attributes on an interactive specimen.

## Field policies

`styleFields`, `StyleField`, `StyleValue<F>` and `FieldCapabilities` are the typed registry. A `token` value is `{ kind: "token", ref }`; a `literal` is `{ kind: "literal", value }` with `unit` for lengths. All numbers must be finite, bounds are inclusive, and negative zero becomes zero. Apart from font weight, fractions are allowed. No unit coercion or clamping, shorthands that overlap other editable fields, URLs, CSS variables as authored values, `calc()`, arbitrary `var()`, custom declarations, `!important` or arbitrary CSS strings.

| Fields | Accepted literal values | Token references |
| --- | --- | --- |
| `background-color`, `color`, `border-color` | Opaque six-digit hex (canonical lowercase), or `transparent` | `color.*`, `colorScale.*` |
| `border-width` / `border-style` | 0–16 px / `none`, `solid`, `dashed`, `dotted`, `double` | None |
| `border-radius` | 0–256 px or 0–100% | `shape.*` |
| Width/height and min/max versions | 0–2048 px or 0–100% | `spacing.*` |
| `padding-inline`, `padding-block`, `margin-inline`, `margin-block`, `gap` | 0–256 px | `spacing.*` |
| `font-family` | `system`, `serif`, `mono` foundation presets | `typography.fontFamily` |
| `font-size`, `font-weight` | 10–96 px / integer 100–900 | Corresponding `typography` field |
| `line-height`, `letter-spacing` | Unitless 0.8–3 / −5–10 px | Corresponding `typography` field |
| `outline-color`, `outline-width`, `outline-offset` | Opaque six-digit hex / 1–8 px / 0–16 px | Color references for `outline-color` only |
| `opacity` | Unitless 0–1 | None |

An outline field requires a state containing `:focus-visible`; it cannot turn the outline off. Bindings/structural CSS must provide a visible outline style, without an overriding shorthand, and test focus contrast and forced colors rather than relying on validation alone. Only offer fields explicitly declared on a part/state. For example, `gap` needs a consuming layout; width on a hidden helper is not editable. Structural concerns (display/mounting, positioning, stacking, scroll, native motion, hit areas) stay outside the registry. Authored choices do not imply accessible contrast or safe layout; those are verified against the actual specimen.

## Style overrides and precedence

`bambiui.style-overrides` version 1 is a sparse JSON list of `{ target, value }`. `target` is `{ library, component, part, state, mode, field }`. `mode` is `all`, `light`, or `dark`. Targets must point to eligible capabilities. `validateStyleOverrides()` rejects duplicates and incompatible values and produces a detached, lexically ordered snapshot. `setStyleOverride()` replaces one exact target; `resetStyleOverride()` removes exactly that entry, so the next applicable value is revealed. Neither changes foundation data, neighboring targets, nor another library. There is no persistence, import UI or migration in #7.

For each field within a single part/state, precedence is **mode override → all-mode override → metadata default → no declaration**. Resolve references for the actual requested mode even in an `all` entry. States emit only their own declarations; an absent declaration falls through to earlier matching rules for that property and then native/CSS defaults. Base emits first; overlapping states of equal specificity follow the descriptor's state order (last matching declaration wins). Mode precedence is local to a part/state: a matching state default can beat a base mode override. `resolveComponent()` returns ordered rules and per-declaration provenance. It does not predict native state, computed styles, inherited values or what the browser will lay out.

## Class, scope and CSS contract

- `nativePartAttributes(engine, { library, component, scope }, part, mode)` returns the deterministic `bui-<library>_<component>_<part>` class and `data-bui-scope` / `data-bui-mode` keys. Attach all three directly to the native class target, including portal children. Class names don't contain the instance ID. A scope ID is owner-assigned, unique across independently styled instances in the same document, and stable from SSR to hydration. Do not pass raw React `useId()` output into the restricted ID grammar. Update both regular and portaled targets when changing mode. CSS is emitted for both modes; there is no media-query theme guessing.
- `emitScopedCss()` emits `.part-class:where([data-bui-scope="…"][data-bui-mode="…"]…)` rules. Direct guards avoid accidentally matching a nested instance through another scope's wrapper. Normal CSS inheritance still applies; native composition must not assume a new inheritance boundary. The part class has the only specificity; state conditions are inside `:where()`. Put editable CSS after any equal-specificity structural declarations, and do not override editable fields in higher-specificity structural rules or inline styles. Avoid loading competing style sheets under the same scope ID.
- State conditions permit documented `data-*` and `aria-*` presence/equality and fixed `:hover`, `:active`, `:focus-visible`, `:disabled`, `:checked` pseudo-classes. Values are ASCII identifiers (letters, digits, `_`, `-`); attribute names cannot use the reserved `data-bui-*` prefix. Unsafe characters, arbitrary selectors, combinators, pseudo-elements, arbitrary pseudo-functions and cross-target queries are rejected before emission, not interpolated or heuristically escaped. Rule ordering is stable: Light then Dark, part ID order, base then authored state order, fields in lexical order. Native attribute names/values must match the part's pinned API.
- The binding owns the actual native portal container and lifecycle. For either Dialog, pass the scoped container via its native `container` prop. Do not use global `body` defaults for a scoped specimen. Keep containers within the document/theme and stacking context intended by the host; preserve native focus trap, accessible names and restoration. Ensure the container exists before mounting the portal children so they cannot fall back to `body` while hydration is pending. Mark actual portaled parts with the same scope/mode as the source instance. Browser and SSR behavior of live bindings is tested in #9; this contract does not simulate it.

```ts
import { architectureProbeMetadata } from "./app/studio/catalog/architecture-probes.ts";
import { createFoundation } from "./app/studio/foundation/schema.ts";
import { resolveFoundation } from "./app/studio/foundation/resolve.ts";
import { validateNativeMetadata } from "./app/studio/style/metadata.ts";
import { createStyleOverrides, setStyleOverride } from "./app/studio/style/overrides.ts";
import { createStyleEngine } from "./app/studio/style/resolve.ts";
import { emitScopedCss, nativePartAttributes } from "./app/studio/style/css.ts";

const metadata = validateNativeMetadata(architectureProbeMetadata);
const styles = setStyleOverride(metadata, createStyleOverrides(), {
  target: { library: "base-ui", component: "switch", part: "root", state: "checked", mode: "dark", field: "background-color" },
  value: { kind: "token", ref: "color.success" },
});
const engine = createStyleEngine(metadata, styles, resolveFoundation(createFoundation()));
const specimen = { library: "base-ui", component: "switch", scope: "example-1" };
const editableCss = emitScopedCss(engine, specimen); // use the same emitter for preview and export
const rootProps = nativePartAttributes(engine, specimen, "root", "dark"); // attach to Switch.Root
```

## Downstream handoff

The [#8 catalog pipeline](catalog-pipeline.md) uses `nativeLibraryPins`, `NativeMetadataDocument` and `validateNativeMetadata` to generate separate discovery and reviewed metadata artifacts. The [#9 preview host](native-preview-engine.md) binds `(library, binding)` to explicit native compositions. Four Base UI specimens and three internal Radix regressions are preview-ready; this is not full catalog acceptance. #12 derives the Base UI inspector and matrix from `parts`, `states` and `getStyleCapabilities`; #14 reuses `createStyleEngine` and `emitScopedCss` for Base UI export, adding structural CSS and authored native examples outside the engine. A synthetic descriptor in the tests exercises a new library/family identity with no resolver changes.

V1 intentionally leaves cross-element state selectors, multiple portal channels per family, custom-property authoring, complex prop schema/control dependencies, animation, responsive styles, and wrappers out of the engine. If inventory or native probes reveal a supported family needing more, record the concrete requirement and extend the common contract with verification; do not silently drop a stable family or ship a bespoke inspector/export path.
