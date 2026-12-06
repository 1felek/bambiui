# Metadata-driven architecture — product decision, 2026-12-05

The generic architecture decision from [PR #27](https://github.com/1felek/bambiui/pull/27) remains in force. The Base UI-only MVP decision of 2026-12-06 ([#10](https://github.com/1felek/bambiui/issues/10)) supersedes that PR's two-library release scope, not its architecture. #6–#9 implemented the foundation, style engine, catalogs and internal host; public native editing and export have not shipped.

## Architecture and ownership

| Layer | Responsibility | Issue |
| --- | --- | --- |
| Foundation | Authored Color, Spacing, Shape, Typography and typed resolution; already implemented | #6 |
| Style engine / metadata contract | Typed CSS fields, token compatibility, part/state capabilities, overrides, precedence, safe deterministic scoped CSS, reset | #7 |
| Catalog extraction | Pinned library inventories, evidence, reviewed descriptors, reproducible extraction/generation, coverage validation | #8 |
| Native specimen engine | Metadata-driven selection and rendering of real native compositions, fixture and interaction state boundaries, structural CSS and portal integration | #9 |
| Architecture acceptance | Verify Base UI and internal Radix regressions through the same generic path, and align product scope | #10 |
| Generic Studio | Base UI workspace, inspector, matrix, playground and user-facing export; no public library selector | #11–#15 |
| MVP completion | All 37 eligible stable visual Base UI families, consumer validation and release acceptance | #16, #18–#20 |
| Radix expansion | Post-MVP only, after #20 and separate authorization | #17 |

Foundation depends on no other layer. The pure style engine consumes the foundation resolver and validated metadata, not React or library implementations. Library catalog definitions are data; native specimens are a separate, explicitly bound composition layer. Studio selects entries and consumes the same resolved style representation and CSS emitter as export. A component may need native composition or functional layout CSS; these live beside its catalog definition rather than forking the common inspector, matrix, resolver or exporter. No dynamically evaluated code, arbitrary JSX generation at runtime, or undocumented selector invention. No distributable wrapper/runtime.

## Catalog scope and evidence

The MVP target is **all 37 eligible public stable visual families of `@base-ui/react@1.8.0`**. Keep the pinned Radix Primitives inventory and three internal probes without presenting them as product support. #8 reconciled both inventory sets against official component lists, exports and installed types. Record reasons for excluding utilities, hooks, providers, non-visual infrastructure, experimental or deprecated APIs. Compound parts are not separate families, and not all parts render DOM. For difficult eligible Base UI families, document limitations and remediation rather than silently omitting a family; any coverage exception requires owner approval.

#8 produces deterministic, offline-reproducible checked-in catalog artifacts from pinned packages and explicitly maintained evidence/descriptor inputs. Package exports and types can identify names/parts/props, but native states, CSS variables, portal semantics, class targets and safe editable properties require documentation and review. Preserve provenance, deterministic ordering, schema validation, drift checks and coverage accounting for every inventoried family. Distinguish discovered, metadata-verified, preview-ready, and fully accepted status. Generated candidates are not proof of support. No external service, public registry, runtime scraping or CLI; internal build/test tooling is allowed. A future library version update is a separately reviewed catalog diff.

## Shared style and preview contract

#7 establishes typed field capabilities and literal/reference validation, explicit eligible part/state/mode targets, independent library overrides, deterministic overlapping-state precedence, reset semantics and safe class/selector/CSS serialization. Use resolveFoundation(authored).get(ref, mode) and tokenToCss(); do not read authored internals or duplicate foundation algorithms. Structural CSS and library-owned behavior are distinct from editable appearance. Only expose supported fields actually consumed by styles; arbitrary CSS and arbitrary user selectors are out of scope. Scope classes, multiple instances, modes and portal roots explicitly; preserve native focus, form semantics, SSR/hydration and accessibility. Do not invent common component props.

#9 implemented live Switch, Accordion and Dialog in both libraries as **architecture probes**, not as the MVP catalog limit. Base UI Radio Group exercised a selection family and demonstrated bounded companion imports through generic metadata validation and a native binding, with no shared resolver or host branching. A generic host does not synthesize native interactions; typed native compositions and necessary structural styles remain per family. Synthetic visual fixtures are labeled and distinct from real interactive native state. Do not simulate native attributes on live components. The proof is extensibility and shared resolution, not automatic identical appearance.

## Release accounting

#16 completes the Base UI catalog through the accepted pipeline. For each supported entry require validated metadata, native composition, necessary structural defaults, generic inspector/matrix fields, state/part styling, a native example and browser/consumer evidence. #20 reconciles all 37 Base UI families with accepted support or an owner-approved exception. #18 tests Base UI in standalone Vite/React and Next consumers for portal, keyboard, scope and computed-style parity. #20 retains deferred production and comprehensive manual gates. #17 is not an MVP dependency. No release, publication, or production configuration change is authorized here.
