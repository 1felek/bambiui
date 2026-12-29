# MVP acceptance

Status: the plan is approved in principle (2026-12-26); the reviewer verdict is recorded in [roadmap.md](roadmap.md). The column "Now" describes main after Sprint 7, 2026-12-27. At the audited commit `3706f4a` it named 2 P1 and 33 P2 open, 3 FAIL in the matrix and a failing CLI gate.

0.7.0 is accepted when the 0.5.1 gate and every gate in the table pass. The owner may waive a gate or a P2 finding in writing with a reason, but never P0, P1, the mandatory findings below or their tests. P3 findings need neither a fix nor a waiver. A closed issue is not evidence.

Automated gates pass on the release commit. Manual and pilot results from the beta count if the changes since then are only version, release notes and others that the reviewer lists as not affecting them.

## Release gate for 0.5.1

**Mandatory, no waiver:** BF-01 and BF-02 (P1); BF-04, BF-05, BF-06 and BF-07 (P2). Every acceptance line in [findings.md](findings.md) holds, and the stated limits are in the release notes or docs.

**Other findings in the Sprint 5 drafts:** each P2 is closed or has a written waiver. P3 does not block.

**Regression rule:** passing the existing tests proves nothing here. Each of the six has a test that fails on `3706f4a` and passes on the fix. The pull request records both runs. The failure must be the defect, not a missing function or a changed message. BF-01 uses real key and pointer events in Chromium. The link, write and lock tests also run on Windows, junctions included.

**Publishing checks**, in this order:
1. The commit is on main through a pull request with green CI, and the version is new.
2. The studio with the BF-02 change is live, and published 0.5.0 works with it.
3. `npm publish --dry-run` from `cli/` refuses a dirty tree and a failing test, and passes on that commit. The tarball holds only LICENSE, README, `package.json` and `dist/bambiui.mjs`.
4. The release notes say that links leading outside the project are now refused, and suggest `--cwd`.
5. The owner publishes and tags the commit. The published tarball equals a rebuild of the tag from `cli/`.

**Independent review:** someone, or an agent, who did not write the changes checks the release commit against this section, reruns the six regression tests, and records commit, evidence and verdict in the pull request. This is a development gate. GitHub requires a pull request and CI, not a number of approvals.

## Release gate for 0.6.0

1. Packages a to g of [#110](https://github.com/1felek/bambiui/issues/110) are accepted: lines 1 to 11 of [component-api.md](component-api.md#acceptance). The issue itself stays open.
2. S8-01 (#59) is accepted, then S8-02 (#60) with lines 12 to 15.
3. The first line of the release notes says that `add` changes in a breaking way: it installs components, not showcases.
4. Package h is written and reviewed, and **not merged**.
5. The commit is on main through a pull request with green CI, and the version is new.
6. The studio of that commit is live, still with the showcases, and published 0.5.1 works with it.
7. `npm publish --dry-run` from `cli/` refuses a dirty tree, a failing test and a family without a component, and passes on that commit. The tarball holds only LICENSE, README, `package.json` and `dist/bambiui.mjs`.
8. Someone who did not write the changes accepts the release commit against 1 to 7 and records commit, evidence and verdict.

The owner then publishes. Someone else verifies the published package: its tarball equals a rebuild of the tag, `npx bambiui@0.6.0 init` and `add button` in a new project give an importable `Button`, and its MCP server works with the deployed studio. Only then is h merged, and #110 closed when line 16 passes.

## Gates for 0.7.0

| Gate | Passes when | Now |
| --- | --- | --- |
| Checks | Every command in [baseline.md](baseline.md) exits 0 in CI on the release commit | Pass |
| Findings | No P0, P1 or mandatory P2 open; every other open P2 has an owner waiver | Re-audit at release. #110 closed after final acceptance; #83, #126 and #132 remain open P2 alongside applicable audit findings: see [findings.md](findings.md). No new waiver granted |
| Format | Fixtures of every release since 0.3.0 load with equal values; the defaults snapshot is unchanged | Pass in CI for 0.3.0, 0.4.0 and 0.5.0, since #68, and for 0.5.1 since package g of #110; the defaults snapshot is unchanged |
| Components | 52 rows without FAIL; each PARTIAL names a finding or manual item | Pass: 41 PASS, 11 PARTIAL, 0 FAIL, in the automated checks |
| Contrast | In three starters and both modes: 4.5:1 for text, 3:1 for the highlighted option, pressed, checked and selected states, and focus. Progress and meter are exempt where the value is also text (the bar is 2.13:1 in Fawn light) | Text and pressed styles pass in Node tests, the marks of BF-21 in Chromium, both in CI. Focus and the other checked and selected states: no 3:1 check in CI |
| CLI | The BF-04 to BF-07 tests pass on Linux and Windows | Pass |
| Component API | Lines 1 to 11 of [component-api.md](component-api.md#acceptance) pass on one commit: all 52 families have reusable exports, on React 18 and 19, one source, safe `add` and migration. Also blocks 0.6.0. Then line 16, the site, after 0.6.0 is published and verified | Approved (#110, 2026-12-27). Lines 1 to 4 pass for all 52 families, each accepted in its package, with React 19 in CI and with 18 in the job `React 18`, a required check. Lines 6 to 10 have their tests, and the examples of the CLI's README are compiled and rendered in one. Lines 1 to 11 were independently accepted on one commit, `d2d9794`, and the owner accepted that on 2026-12-29. Line 16 passed on production at `d6ef26d`; [final acceptance](https://github.com/1felek/bambiui/issues/110#issuecomment-8200680304). Line 3 passed earlier and was retired with its reference; #110 is closed |
| Consumers | Vite and Next.js, plain CSS and Tailwind v4: lines 12 to 15 of [component-api.md](component-api.md#acceptance). Own pages use the components that the packed CLI installed, without console errors. Rendering the examples is not enough. Also blocks 0.6.0. | In CI since #60, for every pull request |
| Node.js | The packed CLI passes on 20, 22 and 24, on Linux and Windows | In CI since #60, all six pairs; macOS by hand |
| MCP | Targeting, takeover, expiry and cancel tests pass; an SDK client passes in both modes; the previous published CLI works with the new studio | Targeting, takeover, expiry and cancel tests pass. 0.5.0 worked with the studio of 0.5.1; published 0.5.1 worked with the 0.6.0 release Studio, and published 0.6.0 worked with the package h deployment. These scripted checks do not replace actual client acceptance. The SDK client is not in CI (#63) |
| Site | Hosted check exits 0 for `https://bambiui.com`; assets equal the release build | BF-33, deferred to Sprint 10 |
| Release | The publishing checks and independent review above, for this version | The gate of S5-01 is in place. Open: the rest of BF-41, and prerelease versions (#83) |
| Licensing | Bundle files equal the list in [licensing](../licensing.md); historical grants unchanged | Pass |
| Manual | Every item below has a result or a waiver | None done |
| Pilot | S10-02 is accepted | Not started |

## Manual checks

Each result records date, version, system, browser or device, and person.

- [ ] VoiceOver with Safari, NVDA with Firefox and Chrome: landing, list, panel, menu, export; are notes announced?
- [ ] The same on Select, Combobox, Dialog, Toast, Radio group and Table
- [ ] Windows High Contrast: every state pair in BF-20, and the studio's own selected states
- [ ] Safari and Firefox: all components in both modes, popups, clipboard, agent connection
- [ ] iOS and Android: sliders, menus, on-screen keyboard, landscape
- [ ] Browser zoom at 200% and 400% in a real window; text spacing
- [ ] The native color picker, dragged on a starter and on a copy
- [ ] Private windows and blocked site data
- [ ] Claude Code, Codex, Cursor and VS Code, set up only from our docs, with `bambiui@beta`
- [ ] CLI in a Windows terminal: `init`, `add`, `update` and the agent connection (junctions are tested in CI)
- [ ] Visual quality of all 52 components in light and dark
- [ ] A person who has not seen the project builds a form with a dialog from the installed components, with only `/docs` (#110, not built)

## Official MCP SDK

Approved for tests only, never in the published CLI. Checked in the npm registry on 2026-12-26; nothing was installed in this repository.

- **Use `@modelcontextprotocol/client` 2.6.0:** Apache-2.0, Node.js 20 or later, no peer dependencies. Its eight direct dependencies are MIT or Apache-2.0, and none excludes Node.js 20. The audit ran it in both protocol modes.
- **`@modelcontextprotocol/sdk` 1.32.3 is not needed as well:** MIT, Node.js 18 or later, `zod` as a required peer. Direct dependencies are MIT, ISC or BSD-2-Clause, but the newest allowed `@hono/node-server` (2.2.0) asks for Node.js 22.12.
- **At installation:** pin the exact version as a dev dependency in the root `package.json`; check licenses and advisories of the whole resolved tree, and any install scripts; run it on Node.js 20; confirm that `cli/package.json` still has no dependencies and the bundle contains no SDK code.
