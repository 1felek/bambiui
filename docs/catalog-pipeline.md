# Native library catalog pipeline (#8)

[#7 / PR #28](https://github.com/1felek/bambiui/pull/28) merged at `d3c18f6368ef318997f208b5b92ee5e4af533a72`; its tree matches reviewed head `b660801ba4fd20fa9e8a3cf79cbc53587e374111`. [Native CI passed on the merged push](https://github.com/1felek/bambiui/actions/runs/47578503908) before #8 implementation. The [native adapter contract](native-adapter-contract.md) and foundation engine are unchanged.

## What is inventoried

The inventory is an architecture artifact, not a support list. The MVP targets the 37 eligible Base UI families only. Radix inventory and its three preview-ready fixtures remain internal; they do not contribute to Base UI release coverage.

| Pinned package | Inventoried | Eligible stable families | Excluded | Discovered | Metadata verified | Preview ready | Fully accepted |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Base UI `@base-ui/react@1.8.0` | 43 | 37 | 6 | 32 | 0 | 5 | 0 |
| Radix Primitives `radix-ui@1.8.2` | 35 | 28 | 7 | 25 | 0 | 3 | 0 |

Inventoried counts are the reviewed public family/API rows, including excluded public utilities and types, not a count of DOM elements, import aliases or React components. Base UI additionally records `Radio` as a companion to Radio Group, not a second family: the [official example](https://base-ui.com/react/components/radio-group.md) imports `RadioGroup` and composes `Radio.Root` and `Radio.Indicator` from the other import. Base UI has 34 `internals/*` entries tracked as an internal group. Radix additionally accounts for its wildcard `internal` aggregate, which is deliberately not in the public family total. Root barrels and `package.json` are not families. No owner-approved exclusions of eligible families were needed.

- Base UI inventory reconciles the [official component and utility index](https://base-ui.com/llms.txt), [v1.8.0 release](https://base-ui.com/react/overview/releases/v1-8-0.md), manifest exports and installed declarations. It excludes two providers, a utility, a hook, the unstable media-query hook entry, and the type-only entry. Checkboxes, Checkbox Group, Field, Fieldset and Form stay eligible: they provide documented, independently styleable native surfaces, even when they also coordinate state.
- Radix inventory reconciles the [official Primitives index](https://www.radix-ui.com/primitives/docs/overview/introduction) and [release notes](https://www.radix-ui.com/primitives/docs/overview/releases) with the installed stable umbrella names, declaration forwarding and actual wildcard ESM entry points. It excludes four utilities (Accessible Icon, Portal, Slot, Visually Hidden), Direction Provider and the two `unstable_*` families. Form and Aspect Ratio remain eligible. Radix Themes and individually installed packages outside this pin are not the target. Deprecated namespace exports such as `Dialog.WarningProvider` are recorded as declaration facts, not promoted to independent families or editable targets.
- The recorded docs are reviewed evidence, not a guarantee that upstream rolling pages will stay unchanged. The package and lockfile pin the sources used for automatic extraction. The [official probe pages and installed declaration paths](native-adapter-contract.md#baseline-and-exact-packages), plus the [Base UI Radio Group API](https://base-ui.com/react/components/radio-group.md), ground the reviewed state/part evidence.

## Inputs, generator and outputs

1. `app/studio/catalog/pins.ts` declares exact versions. `scripts/catalog/extract.mjs` checks both the app manifest and installed package metadata before extracting. Base UI uses explicit subpath exports; Radix expands the known wildcard by reconciling installed `.mjs` and `.d.mts` files and matches umbrella namespaces to their subpaths. TypeScript's compiler API reads installed declarations without loading the native packages. Runtime-declared exports, type-only exports, aliases, callable candidates, declaration references, prop flags and simple scalar/enum candidates remain discovery facts.
2. `scripts/catalog/reviewed.mjs` is the offline, human-reviewed inventory classification and probe evidence. Every reviewed family links an official page; exclusions record why. The separate `app/studio/catalog/architecture-probes.ts` contains the actual reviewed `NativeMetadataDocument` descriptors: class targets, states, field eligibility, CSS variables, portal, composition and structural requirements already use the accepted #7 schema. Reviewed evidence connects these descriptors to documented selectors and parts; for Base UI it also checks the installed part attribute/CSS variable declarations. Radix's state attribute values and variables come from reviewed official API tables; the installed declaration checks cover the namespace, parts, props and portal, not proof of emitted DOM attributes.
3. `scripts/catalog/pipeline.mjs` reconciles inputs and validates descriptors with `validateNativeMetadata()`, `findNativeComponent()` and `getStyleCapabilities()`. Unexpected entries, stale pin/evidence, missing paths, duplicate classifications, unknown parents, mismatched anatomy, incompatible prop declarations and malformed descriptors fail generation. New entries arrive through data: no per-component style resolver changes. The generator emits only after all checks pass.
4. `app/studio/catalog/generated/inventory.json` (`bambiui.native-inventory` v1) records exact versions, public surfaces, stable IDs, reasons, limitations, discovered export facts and coverage counts. Each inventory row is on its own line so changes are scoped to the affected family. `app/studio/catalog/generated/metadata.json` is the accepted `bambiui.native-metadata` v1 document containing only validated reviewed descriptors. It does not contain executable bindings, and neither artifact is a published registry or copied into `public/`.

```sh
pnpm install --frozen-lockfile
pnpm catalog:generate
pnpm catalog:check
pnpm exec node --test --test-reporter=spec scripts/catalog/catalog.test.mjs
```

Generate and check require no network after installation. Check recomputes both files in memory, compares the bytes and fails on missing or stale output; it never writes files. CI runs it separately and runs the catalog tests in the standard Node suite. The generator omits clock times, install paths and environment-derived values. Do not hand-edit generated files.

## Coverage and changes

- **Discovered:** reconciled eligible family; extracted facts are candidates, not validated editable controls.
- **Metadata verified:** reviewed descriptor plus matching installed declarations and review evidence. Counts show each family's highest attained stage.
- **Preview ready:** verified metadata plus an explicit native specimen and browser evidence reference. **Fully accepted:** also requires full acceptance evidence. The generator checks evidence references are supplied, not that prose alone proves acceptance. #9 recorded seven preview-ready bindings; #15 adds Tabs and native browser evidence. Excluded entries have no coverage stage.

To add a family/descriptor, reconcile the exact package and official docs, update the reviewed classification if needed, and add one #7 descriptor for the eligible row with separate evidence. Test its native import/parts, constrained states, props/classes, variables and portal claims. Regenerate, inspect both artifact diffs and run drift checks. For a version change, review and approve the upgrade separately; changing only the pin or only the inventory review is a mismatch.

**Limits:** Discovery lists callable declaration candidates (including logical context parts), not a DOM tree. Helpers and type aliases are not standalone families. Prop extraction omits inherited React/host noise except class targeting or a specific descriptor check; complex types may be tagged `complex`, with no attempt to parse arbitrary TypeScript into UI controls. Enum values summarize declared unions and do not establish defaults, valid combinations, runtime behavior or styling eligibility. Offline checks cannot tell when a live documentation page changes or prove native focus/portal behavior. #9 extends v1 metadata with bounded companion imports for Base UI Radio Group. Companion imports are reconciled with the same pinned package exports and reviewed family anatomy.

## Consuming the catalog

Load `generated/metadata.json` and pass it through `validateNativeMetadata()` before using it with `createStyleEngine()` or `findNativeComponent()`. Use `generated/inventory.json` for status/accounting, not as renderer or editor input. The MVP product lists only Base UI entries; the generic catalog and internal regression view retain both libraries. Bind a reviewed `(library.id, component.binding)` to native executable composition. Use actual `nativePartAttributes()` and the same scoped `emitScopedCss()` path as export, including both Dialogs' explicit portal containers and mode markers. Leave unverified entries unavailable as live specimens. Promote coverage only after recording native/browser evidence. See the [#9 host and handoff](native-preview-engine.md) and [Sprint 3 evidence](sprint-3-acceptance.md#tabs-extension) for the current bindings.
