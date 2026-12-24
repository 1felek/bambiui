# bambiui — Headless styling studio roadmap

Updated 2026-12-06. The [product contract](product-contract.md) targets all 37 eligible stable visual families of `@base-ui/react@1.8.0` only; the MVP has no public library selector. #1–#9 are merged: the transitional Studio, foundation v1, generic style engine, native catalog pipeline and internal specimen host are implemented. Four Base UI specimens and three internal Radix regression fixtures are preview-ready, not fully accepted. See [Sprint 1 evidence](sprint-1-acceptance.md) and the [Sprint 2 acceptance candidate](sprint-2-acceptance.md). Issue status is authoritative; this roadmap is not a deployment or acceptance record.

**Owner decision, 2026-12-24:** the [token studio](token-studio.md) is now the landing page and `/studio`. It covers all 37 families plus a Table that Base UI does not have, and [a CLI](token-studio.md#cli) adds its output to a project. Where the text below says no CLI, Base UI only or `/studio` for the metadata-driven workspace (now `/workspace`), this decision wins.

## Sprint 1 — Product reset

- #1 Freeze product contract and active docs.
- #2 Legacy dependency/data/release inventory.
- #3 Retire the CLI, all registry releases/endpoints, and legacy source delivery without a compatibility service (after #1/#2). Keep published npm packages and existing license grants.
- [#4](https://github.com/1felek/bambiui/issues/4) Retire the owned component product and inactive authoring. Keep temporary foundation editing at `/colors`, `/typography` and `/spacing`, raw-only recovery from `/pages` and `/examples/page-editor`, and the landing roadmap board and its local data (`/pages` and the board were later removed by the owner, 2026-12-25). No typed legacy reader, Studio persistence, adapters or design export. See [transitional acceptance](studio-acceptance.md).
- [#5](https://github.com/1felek/bambiui/issues/5) Integrate #1–#4. Require native CI, a clean static export with retired artifacts and routes absent, synthetic recovery with no legacy writes, independent exact-head review, preserved license grants, and verification of merged `main`. Hosted and comprehensive manual release checks are deferred to #20, not blockers for #5 or Sprint 2 development. Hosting cutover requires separate authorization.

Exit: clean build, reusable foundations retained, no obsolete active owned-component/distribution surface, no loss of legacy user data or previously granted license rights. During migration clearly identify unavailable functionality.

## Sprint 2 — Foundation, style engine and catalog architecture

- #6 Independent [foundation schema/engine](foundation-engine.md) — merged.
- #7 Generic typed style engine and [native metadata contract and library pins](native-adapter-contract.md) (after #6).
- #8 [Library catalog extraction, generation, evidence and coverage](catalog-pipeline.md) for both libraries (after #7).
- #9 [Generic native preview host](native-preview-engine.md), cross-library probes and Base UI Radio Group extension (after #8).
- #10 [Architecture acceptance and Base UI MVP alignment](sprint-2-acceptance.md) (after #6–#9).

Exit: verify the reusable engines, deterministic catalog, seven native specimens (including three internal Radix regressions), Base UI Radio Group extension, scope, portals and keyboard behavior. Full catalog implementation is not required in this sprint.

## Sprint 3 — Base UI Studio and export

- #11 [Local-first Base UI foundation workspace](workspace-contract.md) at `/studio`: shared foundation editing, session history, workspace JSON and four native previews. No public library selector or CSS/TSX delivery.
- #12 [Metadata-driven anatomy matrix and style inspector](style-inspector.md) on the four preview-ready Base UI families. The catalog coverage totals are unchanged.
- #13 [Native playground](native-playground.md) using validated temporary prop controls and the existing specimen host for the four preview-ready families.
- #14 [Standalone export](export-contract.md): foundation CSS/JSON and scoped component CSS with native TSX examples for the four preview-ready Base UI families.
- #15 Base UI Studio and export acceptance, including extension proof (after #11–#14).

Exit: derive Base UI editing controls, matrix and exports from validated descriptors. Verify preview/consumer parity on representative specimens without component-specific Studio editors.

## Sprint 4 — Base UI catalog and MVP release candidate

- #16 Complete all 37 eligible Base UI stable visual families using the accepted pipeline (after #15).
- #18 Clean Base UI consumer and accessibility checks (after #15/#16).
- #19 Base UI landing, documentation and coverage (after #15/#16/#18).
- [#20](https://github.com/1felek/bambiui/issues/20) Independent Base UI MVP acceptance (after #16/#18/#19). Reconcile Base UI coverage; verify deferred production cache/routing, retired endpoints, actual hosted recovery and canonical social metadata; complete comprehensive manual accessibility checks.

Exit: verify native usage and export for the 37 eligible Base UI families, with documented limitations and explicit owner-approved exceptions. Radix completion is not a release gate. Deployment and publication require separate authorization.

## Post-MVP — Radix Primitives

- [#17](https://github.com/1felek/bambiui/issues/17) Complete the pinned Radix Primitives catalog only after #20 and separate product-owner authorization. Preserve the inventory and three regression fixtures now; no Radix MVP editor, export or product support.

## Coordination

Agent A is the sole active implementation owner, sequentially #7 → #8 → #9 → #10, then #11 → #12 → #13 → #14 → #15, then #16 → #18 → #19 → #20. #17 is deferred until explicitly authorized after #20. Agents B/C/D are inactive. One bounded PR per issue; independent GitHub Codex review (not self-review), green native CI, coordinator merge and merged-main verification before dependent work. Issue numbers and historical closed issue evidence are preserved. See [issues](https://github.com/1felek/bambiui/issues).

## Documentation lifecycle

Active: this roadmap, the [metadata-driven architecture decision](metadata-driven-architecture.md), the [product contract](product-contract.md), [README](../README.md), [agent instructions](../AGENTS.md), current library references and issue acceptance. The [acceptance protocol](studio-acceptance.md) and [accessibility checklist](accessibility-checklist.md) cover only the transitional Studio. Native adapters will require their own checks; no legacy acceptance results transfer. [Licensing](licensing.md) remains authoritative for previously distributed software.

**Pinned historical references, not active instructions:** The obsolete #4 docs are archived in the merged #3 Git snapshot. Use these links for old schemas, implementation decisions and evidence:

- [`component-api.md`](https://github.com/1felek/bambiui/blob/b4bb6c555d27d2298bcce07f619a7f719b173e61/docs/component-api.md)
- [`direct-editing-execution-plan.md`](https://github.com/1felek/bambiui/blob/b4bb6c555d27d2298bcce07f619a7f719b173e61/docs/direct-editing-execution-plan.md)
- [`figma-kit-contract.md`](https://github.com/1felek/bambiui/blob/b4bb6c555d27d2298bcce07f619a7f719b173e61/docs/figma-kit-contract.md)
- [`interface-composer-plan.md`](https://github.com/1felek/bambiui/blob/b4bb6c555d27d2298bcce07f619a7f719b173e61/docs/interface-composer-plan.md)
- [`page-document.md`](https://github.com/1felek/bambiui/blob/b4bb6c555d27d2298bcce07f619a7f719b173e61/docs/page-document.md)
- [`reusable-components.md`](https://github.com/1felek/bambiui/blob/b4bb6c555d27d2298bcce07f619a7f719b173e61/docs/reusable-components.md)
- [`studio-composer-execution-plan.md`](https://github.com/1felek/bambiui/blob/b4bb6c555d27d2298bcce07f619a7f719b173e61/docs/studio-composer-execution-plan.md)
- [`studio-ux-audit-plan.md`](https://github.com/1felek/bambiui/blob/b4bb6c555d27d2298bcce07f619a7f719b173e61/docs/studio-ux-audit-plan.md)
- [`system-first-execution-plan.md`](https://github.com/1felek/bambiui/blob/b4bb6c555d27d2298bcce07f619a7f719b173e61/docs/system-first-execution-plan.md)
- [`system-first-sf0-contract.md`](https://github.com/1felek/bambiui/blob/b4bb6c555d27d2298bcce07f619a7f719b173e61/docs/system-first-sf0-contract.md)

Dated records retained here: [previous roadmap](roadmap-history-2026-10-16.md), [Project acceptance protocol](studio-acceptance-history-2026-10-16.md), [Studio UX review](studio-ux-review-2026-10-17.md), [landing review](landing-review-2026-10-18.md), and [C1 preparation handoff](retirement-c1-handoff.md).
