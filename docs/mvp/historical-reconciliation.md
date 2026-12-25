# Historical reconciliation

Status: evidence for the plan the owner approved in principle on 2026-12-26; the reviewer's verdict is recorded in [roadmap.md](roadmap.md).

Issues #1 to #20 and PRs #21 to #42, judged against the code at `3706f4a`, not against their closure. **Issues #1 to #20 stay closed as historical evidence.** What is still missing continues in new issues, drafted in [issue-drafts.md](issue-drafts.md); the active product contract is [contract.md](contract.md).

- GitHub records #1 to #14 as completed and **#15 to #20 as not planned**. The latter were closed within six seconds on 2026-12-24, with PR #38, and without a comment.
- The owner decision of 2026-12-24 in PR #39 (called D39 below) explains the new product. It drops none of the consumer, accessibility, review or release checks of #15, #16 and #18 to #20; about them the PR says only that screen reader use was not checked. Those count as missing, not superseded.
- After PR #42, 22 commits reached main in five direct pushes.

| Issue | Criterion | Status | Evidence or decision |
| --- | --- | --- | --- |
| #1 | Product contract, no obsolete active instructions | Superseded | D39, #42. Between #42 and the approval of [contract.md](contract.md) there was no contract |
| #2 | Inventory and retirement plan | Verified | PR #22; the documents are in Git history |
| #3 | Registry and old CLI retired, MIT grants kept | Verified | Static check, live 404s, license test. "No CLI" is superseded by D39 |
| #4 | Owned components and page authoring retired, recovery kept | Verified | Import graph, recovery tests |
| #5 | CI and clean export | Verified | [baseline.md](baseline.md) |
| #5 | Recovery writes nothing | Implemented but not fully verified | Storage compared before and after only |
| #5 | Hosted recovery check | Missing | Removed in #42 without a mention. Passed once in this audit |
| #6 | Foundation validation, determinism, contrast, round trip | Verified | `foundation/*.test.mjs` |
| #7 | Style engine for two libraries, overrides per state | Superseded | D39 introduced the replacement; #42 removed the code. #10 had kept this architecture |
| #8 | Generated catalog and drift check | Superseded | #42. The family list is still compared with the installed package |
| #9 | Native preview host, Radix probes | Superseded | #42 |
| #10 | Base UI 1.8.0, 37 families | Verified | Catalog test. "Only Base UI" is superseded by D39 |
| #11 | Foundation editors, history, import, local storage | Verified | `studio.test.mjs` |
| #12 | Generic inspector, no editor per component | Verified | Panel is derived from the catalog |
| #12 | Targets by part, state and mode | Superseded | D39, #42. That component overrides per mode went away is stated nowhere |
| #13 | Playground with temporary props | Superseded | #42; variants replace it |
| #14 | CSS, JSON and TSX from the emitter the preview uses | Verified | CLI byte test |
| #14 | Consumer needs only Base UI and React | Verified | Except Table |
| #15 | Computed-style parity of preview and export | Missing | BF-34 |
| #15 | Light and dark, storage, extension without forks | Verified | Tests; a component was added in a copy |
| #15 | Keyboard and responsive | Implemented but not fully verified | BF-26, BF-27 |
| #15 | Independent review at the exact head | Missing | BF-32. The reviewed head was that of PR #38, which was not merged |
| #16 | All 37 families with preview, tokens and example | Verified | Catalog and render tests. Quality: [component-matrix.md](component-matrix.md) |
| #16 | Evidence and limits per family | Missing | First version in this audit |
| #17 | Radix catalog | Not applicable | Deferred in #10, removed in #42 |
| #18 | Clean consumers build | Implemented but not fully verified | CI typechecks and bundles; this audit built four real projects once |
| #18 | Consumers render, SSR | Missing in CI | Passed once in this audit |
| #18 | Safari, Firefox, zoom, screen reader | Missing | [acceptance.md](acceptance.md) |
| #19 | Accurate landing and guides | Implemented but not fully verified | BF-09 |
| #19 | Coverage, limits, privacy and license on the site | Missing | BF-63 |
| #20 | Retired JSON URLs | Verified | All 404 on 2026-12-25 |
| #20 | Social origin, stale routes | Missing | BF-33, deferred to Sprint 10 by the owner |
| #20 | Manual accessibility, or a waiver | Missing | Neither was found |
| #20 | Review and release recommendation | Missing | S10 in [roadmap.md](roadmap.md) |

PR #38 was closed unmerged. Nothing of the current product was lost with it. One idea is worth taking up again: its test compared an exported Tabs component in a separate app with the studio (S8-02).
