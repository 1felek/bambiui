# bambiui — Headless styling studio roadmap

Updated 2026-12-04. This roadmap supersedes the System-first roadmap at [5a1c45f](https://github.com/1felek/bambiui/blob/5a1c45fbc1a85262f199000e6485c27bd553e281/docs/roadmap.md). Scope: [product contract](product-contract.md). Implementation state: migration planned, not completed. Issue status is authoritative; no item is checked off by writing this roadmap.

## Sprint 1 — Product reset

- #1 Freeze product contract and active docs.
- #2 Legacy dependency/data/release inventory.
- #3 Retire the CLI, all registry releases/endpoints, and legacy source delivery without a compatibility service (after #1/#2). Keep published npm packages and existing license grants.
- #4 Retire owned component product and inactive authoring (after #1/#2).
- #5 Integration, native CI and removal verification (after #1–#4).

Exit: clean build, reusable foundations retained, no obsolete active owned-component/distribution surface, no loss of legacy user data or previously granted license rights. During migration clearly identify unavailable functionality.

## Sprint 2 — Foundation and adapter pilots

- #6 Independent foundation schema/engine (after #5).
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
- #20 Independent MVP acceptance (after #16–#19).

Exit: proposed ten component families per library where supported; native integration examples, clean consumer tests, honest manual acceptance status, release recommendation. Deployment/publication require separate authorization.

## Coordination

A: foundation/data/consumer; B: Base UI/inspector; C: Radix/playground; D: export/docs; coordinator: shared shell, integration and CI. These are proposed work lanes, not GitHub account assignments. Independent reviewer cannot approve their own implementation. Each agent owns bounded write paths; coordinator resolves shared files (package manifests, lockfiles, routes, docs) before parallel edits. Do not start dependent work before its contract is accepted. Close issues only after merge and evidence on main. See [issues](https://github.com/1felek/bambiui/issues).

## Documentation lifecycle

Active: this roadmap, product-contract.md, README.md, AGENTS.md, current library references and issue acceptance. Legacy API, CLI, source-delivery, page-document, composer, Figma and System-first contracts are superseded for new product work. Preserve their historical evidence during retirement; #2 inventories and #3/#4 remove obsolete live docs alongside the code. Licensing docs and notices remain authoritative for previously distributed software until reviewed. Update acceptance/accessibility docs for native adapters, retaining reusable test principles. No old acceptance counts are transferred to the new product.
