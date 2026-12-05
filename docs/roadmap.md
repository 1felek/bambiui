# bambiui — Headless styling studio roadmap

Updated 2026-12-04. This roadmap supersedes the System-first roadmap at [5a1c45f](https://github.com/1felek/bambiui/blob/5a1c45fbc1a85262f199000e6485c27bd553e281/docs/roadmap.md). Scope: [product contract](product-contract.md). Implementation state: #1–#5 are merged and merged-main CI passed. The transitional Studio below is implemented; Base UI and Radix Primitives adapters are not. See the [Sprint 1 acceptance record](sprint-1-acceptance.md) for separate merged-main and candidate evidence and open release gates. Issue status is authoritative. This is not a deployment or acceptance record.

## Sprint 1 — Product reset

- #1 Freeze product contract and active docs.
- #2 Legacy dependency/data/release inventory.
- #3 Retire the CLI, all registry releases/endpoints, and legacy source delivery without a compatibility service (after #1/#2). Keep published npm packages and existing license grants.
- [#4](https://github.com/1felek/bambiui/issues/4) Retire the owned component product and inactive authoring. Keep temporary foundation editing at `/colors`, `/typography` and `/spacing`, raw-only recovery from `/pages` and `/examples/page-editor`, and the landing roadmap board and its local data. No typed legacy reader, Studio persistence, adapters or design export. See [transitional acceptance](studio-acceptance.md).
- [#5](https://github.com/1felek/bambiui/issues/5) Integrate #1–#4. Require native CI, a clean static export with retired artifacts and routes absent, synthetic recovery with no legacy writes, independent exact-head review, preserved license grants, and verification of merged `main`. Hosted and comprehensive manual release checks are deferred to #20, not blockers for #5 or Sprint 2 development. Hosting cutover requires separate authorization.

Exit: clean build, reusable foundations retained, no obsolete active owned-component/distribution surface, no loss of legacy user data or previously granted license rights. During migration clearly identify unavailable functionality.

## Sprint 2 — Foundation and adapter pilots

- #6 Independent [foundation schema/engine](foundation-engine.md) (after #5).
- #7 Native adapter/style contract and pinned library versions (after #5).
- #8 Base UI native pilots (after #6/#7).
- #9 Radix native pilots (after #6/#7).
- #10 Cross-library acceptance (after #6–#9).

Exit: real Switch, Accordion and Dialog previews on both libraries, shared tokens, explicit differences, verified scope/state/keyboard behavior.

## Sprint 3 — Visual customization and export

- #11 Library selection/foundations workspace (after #10).
- #12 Native anatomy matrix/style inspector (after #10/#11).
- #13 Independent native playground (after #10/#11).
- #14 Deterministic CSS/JSON/native usage export (after #10/#11).
- #15 Integrated Studio acceptance (after #11–#14).

Exit: edit foundations and native component styles, switch libraries without corrupting overrides, export usable styles, verify preview/consumer parity on pilots.

## Sprint 4 — MVP catalog and release candidate

- #16 Expand Base UI catalog (after #15).
- #17 Expand Radix catalog (after #15).
- #18 Clean consumer and accessibility checks (after #15/#16/#17).
- #19 Landing, docs and release checklist (after #15).
- [#20](https://github.com/1felek/bambiui/issues/20) Independent MVP acceptance (after #16–#19). Includes deferred production cache/routing remediation, retired endpoint and actual hosted recovery verification, production social metadata, and comprehensive manual accessibility sign-off.

Exit: proposed ten component families per library where supported; native integration examples, clean consumer tests, honest manual acceptance status, release recommendation. Deployment/publication require separate authorization.

## Coordination

A: foundation/data/consumer; B: Base UI/inspector; C: Radix/playground; D: export/docs; coordinator: shared shell, integration and CI. These are proposed work lanes, not GitHub account assignments. Independent reviewer cannot approve their own implementation. Each agent owns bounded write paths; coordinator resolves shared files (package manifests, lockfiles, routes, docs) before parallel edits. Do not start dependent work before its contract is accepted. Close issues only after merge and evidence on main. See [issues](https://github.com/1felek/bambiui/issues).

## Documentation lifecycle

Active: this roadmap, the [product contract](product-contract.md), [README](../README.md), [agent instructions](../AGENTS.md), current library references and issue acceptance. The [acceptance protocol](studio-acceptance.md) and [accessibility checklist](accessibility-checklist.md) cover only the transitional Studio. Native adapters will require their own checks; no legacy acceptance results transfer. [Licensing](licensing.md) remains authoritative for previously distributed software.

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
