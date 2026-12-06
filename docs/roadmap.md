# bambiui — Headless styling studio roadmap

Updated 2026-12-05. This roadmap supersedes the System-first roadmap at [5a1c45f](https://github.com/1felek/bambiui/blob/5a1c45fbc1a85262f199000e6485c27bd553e281/docs/roadmap.md). Scope: [product contract](product-contract.md). Implementation state: #1–#8 are merged. The transitional Studio, foundation v1, generic style engine, native catalog pipeline and internal specimen host are implemented. Seven entries are preview-ready, not fully accepted. The [metadata-driven architecture decision](metadata-driven-architecture.md) supersedes the former ten-family plan. See the [Sprint 1 acceptance record](sprint-1-acceptance.md) for separate merged-main and candidate evidence and open release gates. Issue status is authoritative. This is not a deployment or acceptance record.

## Sprint 1 — Product reset

- #1 Freeze product contract and active docs.
- #2 Legacy dependency/data/release inventory.
- #3 Retire the CLI, all registry releases/endpoints, and legacy source delivery without a compatibility service (after #1/#2). Keep published npm packages and existing license grants.
- [#4](https://github.com/1felek/bambiui/issues/4) Retire the owned component product and inactive authoring. Keep temporary foundation editing at `/colors`, `/typography` and `/spacing`, raw-only recovery from `/pages` and `/examples/page-editor`, and the landing roadmap board and its local data. No typed legacy reader, Studio persistence, adapters or design export. See [transitional acceptance](studio-acceptance.md).
- [#5](https://github.com/1felek/bambiui/issues/5) Integrate #1–#4. Require native CI, a clean static export with retired artifacts and routes absent, synthetic recovery with no legacy writes, independent exact-head review, preserved license grants, and verification of merged `main`. Hosted and comprehensive manual release checks are deferred to #20, not blockers for #5 or Sprint 2 development. Hosting cutover requires separate authorization.

Exit: clean build, reusable foundations retained, no obsolete active owned-component/distribution surface, no loss of legacy user data or previously granted license rights. During migration clearly identify unavailable functionality.

## Sprint 2 — Foundation, style engine and catalog architecture

- #6 Independent [foundation schema/engine](foundation-engine.md) — merged.
- #7 Generic typed style engine and [native metadata contract and library pins](native-adapter-contract.md) (after #6).
- #8 [Library catalog extraction, generation, evidence and coverage](catalog-pipeline.md) for both libraries (after #7).
- #9 [Generic native preview host](native-preview-engine.md), cross-library probes and Base UI Radio Group extension (after #8).
- #10 Architecture and cross-library acceptance, including an extension proof without per-component shared-engine changes (after #6–#9).

Exit: reusable shared style engine, deterministic validated catalog pipeline, real Switch/Accordion/Dialog specimens on both libraries, demonstrated extension path, verified scope/state/keyboard behavior. Full catalog implementation is not required in this sprint.

## Sprint 3 — Generic Studio and export

- #11 Library selection/foundations workspace using catalog data (after #10).
- #12 Metadata-driven anatomy matrix and style inspector (after #10/#11).
- #13 Generic native playground host with per-library specimen bindings (after #10/#11).
- #14 Deterministic CSS/JSON/native usage export using the shared style engine (after #10/#11).
- #15 Integrated Studio acceptance and extension proof (after #11–#14).

Exit: the generic Studio derives editing controls, matrix and exports from validated descriptors; adding supported entries does not require component-specific Studio editors. Verify preview/consumer parity on representative probes.

## Sprint 4 — Full eligible stable catalogs and MVP release candidate

- #16 Complete the eligible Base UI stable visual catalog using the accepted pipeline (after #15).
- #17 Complete the eligible Radix Primitives stable visual catalog using the accepted pipeline (after #15/#16).
- #18 Clean consumer and accessibility checks (after #15/#16/#17).
- #19 Landing, docs and release checklist, including actual coverage matrix (after #15/#16/#17/#18).
- [#20](https://github.com/1felek/bambiui/issues/20) Independent MVP acceptance (after #16–#19). Reconcile all inventoried families; include deferred production cache/routing remediation, retired endpoint and actual hosted recovery verification, production social metadata, and comprehensive manual accessibility sign-off.

Exit: all eligible public stable visual component families for both pinned libraries, with verified native usage/export, documented limitations and explicit owner-approved exceptions. No fixed ten-family cap or automatic support claim. Deployment/publication require separate authorization.

## Coordination

Agent A is the sole active implementation owner, sequentially #7 → #8 → #9 → #10, then #11 → #12 → #13 → #14 → #15, then #16 → #17 → #18 → #19 → #20. Agents B/C/D are inactive. One bounded PR per issue; independent GitHub Codex review (not self-review), green native CI, coordinator merge and merged-main verification before dependent work. Issue numbers and historical closed issue evidence are preserved. See [issues](https://github.com/1felek/bambiui/issues).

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
