# Metadata-driven architecture — product decision, 2026-12-05

Status: approved direction; planned implementation, not shipped functionality. Baseline [#6 merged](https://github.com/1felek/bambiui/pull/26). This decision supersedes the former ten-family MVP and library-by-library pilot implementation plan in the [previous roadmap](https://github.com/1felek/bambiui/blob/4f56044f016f91fee88c8b3df9b72921ffd0b2be/docs/roadmap.md). Existing foundation v1 remains the accepted boundary.

## Architecture and ownership

| Layer | Responsibility | Issue |
| --- | --- | --- |
| Foundation | Authored Color, Spacing, Shape, Typography and typed resolution; already implemented | #6 |
| Style engine / metadata contract | Typed CSS fields, token compatibility, part/state capabilities, overrides, precedence, safe deterministic scoped CSS, reset | #7 |
| Catalog extraction | Pinned library inventories, evidence, reviewed descriptors, reproducible extraction/generation, coverage validation | #8 |
| Native specimen engine | Metadata-driven selection and rendering of real native compositions, fixture and interaction state boundaries, structural CSS and portal integration | #9 |
| Architecture acceptance | Prove reuse and extensibility across both libraries, without duplicating editor or resolver code | #10 |
| Generic Studio | Metadata-driven workspace, inspector, matrix, playground and user-facing export | #11–#15 |
| Catalog completion | Every eligible stable visual component in the pinned Base UI and Radix Primitives sets, consumer validation and release acceptance | #16–#20 |

Foundation depends on no other layer. The pure style engine consumes the foundation resolver and validated metadata, not React or library implementations. Library catalog definitions are data; native specimens are a separate, explicitly bound composition layer. Studio selects entries and consumes the same resolved style representation and CSS emitter as export. A component may need native composition or functional layout CSS; these live beside its catalog definition rather than forking the common inspector, matrix, resolver or exporter. No dynamically evaluated code, arbitrary JSX generation at runtime, or undocumented selector invention. No distributable wrapper/runtime.

## Catalog scope and evidence

The MVP target is **all eligible public stable visual component families in both pinned library versions**, not just ten preselected families. Exclude utilities, hooks, providers, non-visual infrastructure, experimental or deprecated APIs from the visual catalog, recording reasons. Internal parts are not separate component families; compound components keep their real anatomy. A stable family with a difficult anatomy must not be silently omitted: record a limitation, remediation and explicit owner-approved exception if full support cannot be delivered. Pin exact versions in #7 after checking official docs and peer compatibility. Do not claim a final count before #8 reconciles the official component lists, installed exports, type declarations and stability evidence. Do not treat all exports as visual components or all parts as DOM elements.

#8 produces deterministic, offline-reproducible checked-in catalog artifacts from pinned packages and explicitly maintained evidence/descriptor inputs. Package exports and types can identify names/parts/props, but native states, CSS variables, portal semantics, class targets and safe editable properties require documentation and review. Preserve provenance, deterministic ordering, schema validation, drift checks and coverage accounting for every inventoried family. Distinguish discovered, metadata-verified, preview-ready, and fully accepted status. Generated candidates are not proof of support. No external service, public registry, runtime scraping or CLI; internal build/test tooling is allowed. A future library version update is a separately reviewed catalog diff.

## Shared style and preview contract

#7 establishes typed field capabilities and literal/reference validation, explicit eligible part/state/mode targets, independent library overrides, deterministic overlapping-state precedence, reset semantics and safe class/selector/CSS serialization. Use resolveFoundation(authored).get(ref, mode) and tokenToCss(); do not read authored internals or duplicate foundation algorithms. Structural CSS and library-owned behavior are distinct from editable appearance. Only expose supported fields actually consumed by styles; arbitrary CSS and arbitrary user selectors are out of scope. Scope classes, multiple instances, modes and portal roots explicitly; preserve native focus, form semantics, SSR/hydration and accessibility. Do not invent common component props.

#9 validates the generic native specimen host with Switch, Accordion and Dialog in both libraries as **architecture probes**, not as the MVP catalog limit. These exercise compound parts, native state and portals/focus. Add a representative different family (for example a collection, selection, range or positioning primitive, selected from the pinned inventory) via descriptor/composition inputs without changing shared engine code, or document and correct a concrete contract gap before acceptance. A generic host does not synthesize native interactions; typed native compositions and necessary structural styles remain per family. Synthetic visual fixtures are labeled and distinct from real interactive native state. Do not simulate native attributes on live components. The proof is extensibility and shared resolution, not automatic identical appearance.

## Release accounting

#16/#17 batch-complete eligible catalog entries for each library through the accepted pipeline. For each supported entry require validated metadata, actual native composition, necessary structural defaults, automatically derived inspector/matrix fields, state/part styling, native example and browser/consumer evidence. Record explicit limitations and coverage; #20 must reconcile every inventory entry with accepted support or an owner-approved exclusion. #18 tests standalone Vite/React and Next consumers and portal, keyboard, scope and computed-style parity. #20 retains deferred production and comprehensive manual acceptance gates. No release, publication, or production configuration change is authorized here.
