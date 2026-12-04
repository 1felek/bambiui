# bambiui — Headless styling studio product contract

Status: proposed implementation baseline for #1, based on the product decisions of 2026-12-04. The current main application still implements the legacy System-first product until the migration PRs land. No new feature is represented as shipped by this document.

## Product boundary

bambiui provides a visual design system and styling workspace for existing headless React UI libraries. Initial targets are Base UI (@base-ui/react) and Radix Primitives (not Radix Themes). Users keep the chosen library's actual components, anatomy, public API and interaction behavior. bambiui owns the authored tokens and styles, not a replacement component API. The Studio may use internal UI building blocks that are not a distributed library.

Required: Color, Spacing, Shape and Typography foundations; native component previews, editing supported parts/states, and copy/download delivery of tokens and styles with native usage examples. No owned public component catalog, custom component runtime, CLI, active component registry or generated wrapper library in the target product. Page authoring, Figma integration, auth/cloud/team collaboration, additional libraries and monetization are outside this MVP. Retiring inactive authoring code is not consent to delete user records.

## Technical principles

- Pure, library-independent foundation engine with typed, versioned data; Light/Dark color sets and shared non-color values initially retained. Reuse existing color/contrast, validation, editing and history code only after decoupling legacy component assumptions. Define migration and reset/inheritance semantics before implementation.
- Adapter-specific capabilities, native anatomy, supported documented state selectors, style targets and native examples. Pin supported package versions after checking official docs; no invented universal variant/size/tone prop API. A shared foundation does not promise identical anatomy or appearance across libraries.
- Use the real native primitives in interactive specimens. Document synthetic state demonstrations separately; preserve native semantics, keyboard/focus, form behavior and portal scope.
- Shared style resolver for preview and export. Output proposal: foundation CSS/JSON, library-specific component CSS, optional native TSX examples showing class attachment and integration; no bambiui runtime/CLI. Specify scope, portal behavior and escaping in adapter contract #7. Unsupported styling capabilities must be explicit.
- Persist library-specific overrides separately from shared foundations; temporary playground props are never stored in exported design data. Maintain safe import/export, undo/reset and local-first storage; do not silently migrate/drop incompatible data.
- Validate exports with standalone React/Vite and Next consumers, not just the Studio. Contrast checks cover tested color pairs, not WCAG certification.

## Transition and deletion

#2 records the legacy import graph, browser storage, schemas, route behavior, distribution artifacts, licensing and dependency ownership. Per the updated [#3 decision](https://github.com/1felek/bambiui/issues/3), remove the old CLI, all registry releases and serving, and component-source delivery. Old CLI initialization and installs are unsupported; existing npm packages remain published. Preserve the exact historical license and notice and all existing grants, independently of release availability. #4 retires the owned component product and inactive authoring after extracting reusable dependencies. Keep user data and raw recovery intact; retiring a distribution endpoint does not authorize deleting any user records.

Active planning: [roadmap](roadmap.md) and [GitHub issues](https://github.com/1felek/bambiui/issues). Previous behavior/evidence remains in Git history and transitional legacy docs, not an implementation requirement for new adapters. Historical baseline: [5a1c45f](https://github.com/1felek/bambiui/commit/5a1c45fbc1a85262f199000e6485c27bd553e281).

## Proposed MVP slice

Pilots: Switch, Accordion, Dialog on each library. After cross-library contract acceptance, expand to Checkbox, Radio Group, Tabs, Tooltip, Popover, Select and Slider where supported by the pinned versions. These ten component families are the proposed initial catalog, not a claim of full library coverage. Further scope changes require a documented decision.

## Delivery and acceptance

One bounded issue/PR, exact head SHA and test evidence, independent review, resolve findings, green native CI, then merge per repository policy. Sprint integration verifies merged code and records blockers. No automated publish/deploy without explicit authorization. Manual usability, native zoom, screen reader and browser checks are separate from automated results; do not claim they passed without evidence.
