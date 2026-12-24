# bambiui — Headless styling studio product contract

Status: target product contract from #1, revised by the metadata-driven decision of 2026-12-05 and the Base UI-only MVP decision of 2026-12-06 ([#10](https://github.com/1felek/bambiui/issues/10)). See the [architecture decision](metadata-driven-architecture.md). The [Base UI foundation workspace](workspace-contract.md) implements shared foundations, local design data and four native previews. The full native-adapter MVP has not shipped.

**Owner decision, 2026-12-24:** the [token studio](token-studio.md) is now the landing page and `/studio`. It covers all 37 families plus a Table that Base UI does not have, and [a CLI](token-studio.md#cli) adds its output to a project. Where the text below says no CLI, Base UI only or `/studio` for the metadata-driven workspace (now `/workspace`), this decision wins.

## Product boundary

bambiui provides a visual design system and styling workspace for existing headless React UI libraries. The MVP supports only pinned Base UI (`@base-ui/react@1.8.0`), with no public library selector. Users keep Base UI's actual components, anatomy, public API and interaction behavior. bambiui owns the authored tokens and styles, not a replacement component API. The Studio may use internal UI building blocks that are not a distributed library.

Required: Color, Spacing, Shape and Typography foundations; native component previews, editing supported parts/states, and copy/download delivery of tokens and styles with native usage examples. No owned public component catalog, custom component runtime, CLI, active component registry or generated wrapper library in the target product. Page authoring, Figma integration, auth/cloud/team collaboration, additional libraries and monetization are outside this MVP. Retiring inactive authoring code is not consent to delete user records.

## Technical principles

- Pure, library-independent foundation engine with typed, versioned data; Light/Dark color sets and shared non-color values initially retained. Reuse existing color/contrast, validation, editing and history code only after decoupling legacy component assumptions. Define migration and reset/inheritance semantics before implementation. See the [#6 foundation engine contract](foundation-engine.md).
- One generic typed style engine and metadata contract for adapter-specific capabilities, native anatomy, supported documented state selectors, style targets and native examples. Build deterministic catalog extraction/generation and coverage accounting from pinned exports/types plus reviewed official documentation. Derive the generic Studio inspector, matrix and export from validated metadata, not per-component UI implementations. Native compositions and functional structural styles remain component-specific. Pin supported package versions after checking official docs; no invented universal variant/size/tone prop API. A shared foundation does not promise identical anatomy or appearance across libraries.
- Use the real native primitives in interactive specimens. Document synthetic state demonstrations separately; preserve native semantics, keyboard/focus, form behavior and portal scope.
- Shared style resolver for preview and export. Output proposal: foundation CSS/JSON, library-specific component CSS, optional native TSX examples showing class attachment and integration; no bambiui runtime/CLI. Specify scope, portal behavior and escaping in adapter contract #7. Unsupported styling capabilities must be explicit.
- Persist library-specific overrides separately from shared foundations; temporary playground props are never stored in exported design data. Maintain safe import/export, undo/reset and local-first storage; do not silently migrate/drop incompatible data.
- Validate exports with standalone React/Vite and Next consumers, not just the Studio. Contrast checks cover tested color pairs, not WCAG certification.

## Transition and deletion

#2 records the legacy import graph, browser storage, schemas, route behavior, distribution artifacts, licensing and dependency ownership. Merged [#3](https://github.com/1felek/bambiui/issues/3) removed the old CLI, all registry releases and serving, and component-source delivery from the repository, without a compatibility service. Old CLI initialization and installs are unsupported; existing npm packages remain published. Preserve the exact historical license and notice and all existing grants, independently of release availability. [#4](https://github.com/1felek/bambiui/issues/4) retires the owned component product and inactive authoring. Its transitional scope is browser-only, in-memory foundation editing on `/colors`, `/typography` and `/spacing`, with explicit raw-only recovery on `/pages` and `/examples/page-editor`. Those transitional routes do not provide a typed legacy reader, persistence, native adapter, design import/export, or restore/migration flow. The separate `/studio` workspace does not read or migrate legacy records. The landing roadmap board and its separate browser-local data remain. Keep legacy user records intact; retiring an endpoint or editor does not authorize deleting data. See [the transitional acceptance protocol](studio-acceptance.md) for limits and [#5](https://github.com/1felek/bambiui/issues/5) for integrated verification.

Active planning: [roadmap](roadmap.md) and [GitHub issues](https://github.com/1felek/bambiui/issues). Previous behavior and evidence remain in [pinned Git history and dated records](roadmap.md#documentation-lifecycle), not as implementation requirements for new adapters. Historical baseline: [5a1c45f](https://github.com/1felek/bambiui/commit/5a1c45fbc1a85262f199000e6485c27bd553e281).

## MVP catalog scope

Target all 37 eligible public stable visual Base UI families at the exact pin. Inventory and classify each family, with reasons for excluding utilities, providers, non-visual, experimental or deprecated APIs. A difficult eligible family requires an explicit owner-approved exception rather than silent omission. Sprint 4 completes and verifies the Base UI catalog in batches. Do not claim support before actual native preview, styling/export and acceptance evidence.

The generic multi-library architecture remains in place. The pinned Radix Primitives inventory and three native probes remain internal regression evidence only. Radix is not required for MVP release; [#17](https://github.com/1felek/bambiui/issues/17) is post-MVP and requires separate product-owner authorization. See [coverage and architecture rules](metadata-driven-architecture.md).

## Delivery and acceptance

One bounded issue/PR, exact head SHA and test evidence, independent review, resolve findings, green native CI, then merge per repository policy. Sprint integration verifies merged code and records blockers. No automated publish/deploy without explicit authorization. Manual usability, native zoom, screen reader and browser checks are separate from automated results; do not claim they passed without evidence.
