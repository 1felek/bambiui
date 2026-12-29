# Roadmap

Status: the plan was approved in principle by the owner on 2026-12-26. It continues the numbering of Sprints 1 to 4. Versions are targets, not commitments. Issue details: [issue-drafts.md](issue-drafts.md).

## Review

**APPROVE**, 2026-12-26, by an independent review agent that took no part in the audit or the writing. Its first pass asked for two changes, to the acceptance lines of BF-05 and BF-06; it approved after rereading them.

It approves the plan, not any fix. It read the code behind the six mandatory findings, repeated the counts and the dependency graph with its own script, and ran the evidence for the CLI, the MCP server, the engine, BF-01, BF-02 and BF-20. It did not check Windows, Linux, the live site, GitHub settings, the historical claims, licenses of the SDK's indirect dependencies, or the remaining evidence sections.

## Sprints

| Sprint | Drafts | Ends when | Release target |
| --- | --- | --- | --- |
| 5 Architecture Reconciliation & Security | S5-01 to S5-06 | The 0.5.1 gate passes | 0.5.1 |
| 6 Component & Design Engine Acceptance | S6-01 to S6-05 | No FAIL in the matrix; CI catches such defects | |
| 7 Studio Experience & Accessibility | S7-01 to S7-04 | Studio P2 findings are closed | |
| 8 CLI & Consumer Acceptance | S8-00, S8-01, S8-02 | `add` installs reusable components, and real consumers use them in CI | 0.6.0 |
| 8.5 Stabilization | #157 and its ten existing issues | Actionable backlog accepted or explicitly dispositioned; separate constraints reviewed | No new release authorized |
| 9 MCP Acceptance | S9-01 to S9-03 | SDK and named agents pass | 0.7.0-beta.1, published after #83 is fixed and before S9-03 |
| 10 Pilot & MVP Release | S10-01 to S10-03 | All gates pass | 0.7.0 |

1.0.0 is a separate decision after the MVP.

**The 0.5.1 gate:** BF-01, BF-02 and BF-04 to BF-07 are fixed, without waivers, each with a regression test that fails on `3706f4a`; the publishing checks and an independent review pass. All six drafts block it for their P1 and P2 scope, and S5-01 for its publishing checks. Details: [acceptance.md](acceptance.md#release-gate-for-051).

**Changes from the starting hypothesis.** The broken first edit (BF-01) moves from Sprint 7 to 5, and command targeting (BF-02, with BF-03) from Sprint 9 to 5: BF-01 and BF-02 are the only P1s, and all three are live today. Publishing checks move from Sprint 10 to S5-01, so they cover every release. The format freeze comes before the component work that could otherwise change designs people already have.

**Amendment for #110, approved by the owner on 2026-12-27.** S8-00 makes `add` install reusable components instead of showcases: [component-api.md](component-api.md). It starts after the last merge of Sprint 7 and its packages a to g are finished before S8-02 starts. S8-01 may be built beside it once authorized, and is accepted after g and before S8-02; who merges first on `cli/run.ts` is settled in [the work packages](component-api.md#work-packages). 0.6.0 is not published before a to g, S8-01 and S8-02 are accepted and its [release gate](acceptance.md#release-gate-for-060) passes. The last package, h, switches the site to the components after 0.6.0 is published and independently verified, and before the pilot. Then #110 is accepted and closed; until then it stays open. The review above did not cover this amendment.

## Current execution checkpoint — 2026-12-30

Sprint 8 is accepted: #59, #60 and #110 are closed, 0.6.0 is published and independently verified, and the production site at `d6ef26d` passed all #110 criteria ([final evidence](https://github.com/1felek/bambiui/issues/110#issuecomment-8200680304)). All 52 families agree byte for byte with the published CLI. The old markup comparison (line 3) passed earlier and was retired with the removal of its reference. No later gate is waived.

### Sprint 8.5 — Stabilization (owner approved, 2026-12-30)

Before starting Sprint 9, address the existing actionable defects and test gaps on the accepted 0.6.0 baseline. [#157](https://github.com/1felek/bambiui/issues/157) is the tracking issue, not a second implementation backlog. The dedicated milestone still needs an owner action; issue descriptions record membership and order in the meantime.

| Order | Existing issue | Focus |
| --- | --- | --- |
| 1 | #71 | Reload all accepted design values |
| 2 | #111 | Saving/retry safety and missing checks |
| 3 | #103 | Back navigation after agent link |
| 4 | #80 | Engine defects |
| 5 | #107 | Keyboard focus |
| 6 | #106 | Disabled control styling |
| 7 | #105 | Forced-colors pressed states |
| 8 | #113 | Small-screen behavior |
| 9 | #141 | Timing-dependent tests |
| 10 | #93 | Remaining test limitations |

One issue at a time in the shared owner worktree; reproduce against current main, keep original acceptance criteria and record independent exact-head review, green CI and post-merge evidence. Do not weaken assertions or hide failures with retries. Preserve existing format, safety and version-skew contracts; review published 0.6.0 versus any affected candidate and record the safe release/deployment order before merge. No publication or dependency change is authorized.

Separately review #126/#132 (upstream P2, existing Sprint 10 fix-or-written-waiver gate), #144 (upstream P3), #79 (browser support constraint), and #114 (needs a product decision). They are not part of the ten implementation items. Do not force a workaround, silently downgrade, or close unresolved issues. #155 remains owner settings work in parallel.

Exit: #157 records acceptance of the ten items or explicit owner decisions for genuinely blocked/deferred items, and a disposition for the separate triage. Sprint 9 waits for owner approval at that checkpoint; the existing release gates remain unchanged. Each implementation, merge and release still needs its own authorization.

### Sprint 9 — recommended execution order after the stabilization checkpoint (not implementation authorization):

| Order | Issue | Exit |
| --- | --- | --- |
| 1 | #83 | Prerelease version acceptance; normal versions and mismatch refusal preserved |
| 2 | #61 / S9-01 | Honest cross-version replies, disconnect and writer contract; test previous published 0.6.0 |
| 3 (optional) | #62 / S9-02 | Protocol P3 work, preferably before beta; if later, repeat affected acceptance |
| 4 | #63 / S9-03 preparation | Conditional SDK dependency review, scenario, packed CLI isolation, reviewed candidate |
| 5 | Owner publishes beta | After #83 and #61 acceptance; `beta` tag only, not `latest` |
| 6 | #63 / S9-03 real clients | Claude Code, Codex, Cursor and VS Code checked against the published beta, exact versions recorded |

Serialize edits that share the worktree or files; do not introduce new dependency edges by treating the suggested order as a hard gate. Every implementation still needs bounded owner approval. #62 remains non-blocking. A scripted MCP connection does not count as a real client.

**Parallel owner follow-up:** #155 tracks adding `Consumer projects` to the existing ruleset and enabling private vulnerability reporting; both remain pending. #126 and #132 are P2 release-readiness issues in Sprint 10; triage before the pilot, then fix and verify or obtain a written owner waiver before 0.7.0. #144 remains non-blocking P3 backlog; #141 is now in the stabilization queue with its P3 priority unchanged. The build-folder checksum mismatch and social image origin are already covered by #64. Do not change the MVP scope or the approved post-MVP direction.

## Dependencies

An arrow means "has to be finished first". Only direct predecessors are drawn, as in the drafts.

```mermaid
flowchart LR
  S502[S5-02 Format freeze] --> S602[S6-02 States]
  S502 --> S603[S6-03 Exports]
  S503[S5-03 Safe paths] --> S504[S5-04 Reliable writes] --> S801[S8-01 Detection, merged] --> S801A[S8-01 accepted]
  S505[S5-05 Agent targeting] --> S701[S7-01 Saving]
  S505 --> S703[S7-03 Focus and errors]
  S505 --> S901[S9-01 Honest answers]
  S505 --> S902[S9-02 Protocol, P3 only]
  S506[S5-06 First edit] --> S701 --> S702[S7-02 Small screens]
  S506 --> S703
  S602 --> S604[S6-04 Contrast]
  S601[S6-01 Examples] --> S605[S6-05 Browser checks]
  S602 --> S605
  S601 --> S802[S8-02 Consumers in CI]
  S602 --> S802
  S801A --> S802
  S7[Sprint 7 merged] --> S800a[S8-00a Source layout]
  S800a --> S800b[S8-00b CLI and MCP] --> S800g[S8-00g CLI docs, acceptance]
  S800a --> S800c1[S8-00c1 Families the others use] --> S800c2[S8-00c2 Select, combobox, tabs, table] --> S800g
  S800c1 --> S800d[S8-00d Forms] --> S800g
  S800c1 --> S800e[S8-00e Popups] --> S800g
  S800c1 --> S800f[S8-00f Display] --> S800g
  S800g --> S801A
  S901 --> S903[S9-03 Real clients]
  S501[S5-01 Gate main and publishing] --> S1001[S10-01 Release and site]
  S603 --> S1002[S10-02 Pilot]
  S604 --> S1002
  S605 --> S1002
  S702 --> S1002
  S703 --> S1002
  S704[S7-04 Export details] --> S1002
  S802 --> G060[0.6.0 release accepted] --> P060[Owner publishes 0.6.0] --> V060[Published package verified] --> S800h[S8-00h Site] --> S800[Issue 110 accepted and closed] --> S1002
  S903 --> S1002
  S1001 --> S1002 --> S1003[S10-03 Release candidate]
```

**Critical path, by number of steps, from the end of Sprint 7:** S8-00a → S8-00c1 → S8-00c2, d, e or f → S8-00g → S8-01 accepted → S8-02 → 0.6.0 release accepted → owner publishes 0.6.0 → published package verified → S8-00h → #110 accepted and closed → S10-02 → S10-03, thirteen steps. Before #110 it was S5-03 → S5-04 → S8-01 → S8-02 → S10-02 → S10-03; its first two steps are done. The pilot depends on people and is the least predictable step.

S9-02 holds only P3 work, so nothing waits for it. The audit found no SDK client affected by BF-43.

Sprint numbers order acceptance, not the start of work. Later engine, CLI, MCP and studio drafts can run in parallel along the arrows.

## What Sprint 8 starts with

- **Matrix:** 41 PASS, 11 PARTIAL, 0 FAIL: [component-matrix.md](component-matrix.md). Open besides the audit: #93, #103, #105, #106, #107, #111, #113 and #114, listed in [findings.md](findings.md); none is part of #110.
- **#83** (prerelease versions) is fixed before 0.7.0-beta.1.
- **BF-49** stays on hold, and token defaults stay frozen.
- **Browser suite:** it stays, within 60 s in CI. On main `7acefd2` the step once took 69 s. Later runs passed, which does not show that the risk is gone.
- **Published 0.5.1 is not main:** the agent's answer when the browser could not save, for example, is only on main. Do not describe main's behavior as available.

## Suggested order for Sprint 5

| Order | Draft | Why |
| --- | --- | --- |
| 1 | S5-01 | Covers every later merge. The other drafts can start on branches meanwhile, but nothing is published before it. |
| 2, in parallel | S5-03 | Starts the critical path. It adds the Windows job to `ci.yml`, which S5-01 also changes, so it merges after S5-01. |
| 2, in parallel | S5-06 | Small, live today, and changes `ts/store.ts` before S5-05 does. |
| 2, in parallel | S5-02 | Only `ts/core.ts` and its tests. Merge before S5-04: both split BF-08, and S5-04 needs `normalize` to accept extra top-level fields. |
| 3 | S5-04 | Needs the path check of S5-03. |
| 4 | S5-05 | Can start with step 2. Merges last, because it shares `ts/store.ts` with S5-06, and in `cli/mcp.ts` the project handlers with S5-04. |

Then the studio is deployed, published 0.5.0 is tried against it, and the owner publishes 0.5.1. The order is advice; only the arrows are requirements. Drafts that share a file merge one at a time: `cli/run.ts`, `cli/mcp.ts`, `ts/store.ts`, `ts/agent.tsx`, `ts/core.ts`, `ci.yml` and `scripts/browser-smoke.mjs`.

## People and outside dependencies

| Needed | For |
| --- | --- |
| Owner: apply the ruleset; later add the Windows job to the required checks | S5-01, S5-03 |
| Owner: deploy the studio before the CLI | S5-05 |
| Owner: approve the table of pressed styles (P3) | S6-02 |
| Owner: decide BF-49 (P3) | Its part of S6-03 only |
| Someone other than the publisher: verify the published 0.6.0 | S8-00h |
| Owner: hosting (BF-33, BF-65, BF-66) and npm deprecation (BF-64), in Sprint 10 | S10-01 |
| Owner: publish 0.5.1, 0.6.0, 0.7.0-beta.1 and 0.7.0 | Each release |
| A person with Claude Code, Codex, Cursor and VS Code | S9-03 |
| A person with VoiceOver, NVDA, Windows, Safari, Firefox and phones | S10-02 |
| 3 to 5 pilot users | S10-02 |

## After the MVP

**Product direction agreed by the owner on 2026-12-27:** evolve BambiUI from an agent-native design system studio into an agent-native UI development platform. Prioritize advanced components, then reusable blocks and compositions, then project creation and agent-driven screen and user-flow development.

This is a directional roadmap, not implementation authorization, a delivery schedule, or a commitment to specific release numbers. The phases below are logical milestones; the decision on 1.0.0 remains separate. The 0.7.0 MVP scope, acceptance gates and active sprint order above are unchanged. Each phase needs a reviewed specification, explicit owner approval and a verified exit before its capabilities are claimed as supported.

| Phase | Product outcome | Exit intent |
| --- | --- | --- |
| 1 — Advanced components | Extend the component catalog with application-grade components and a path for project-owned custom components | Advanced components are reusable, configurable through the design system, accessible, documented and proven in real consumer projects |
| 2 — Blocks and compositions | Ship reusable, theme-aware layouts, component compositions and screen templates | Blocks use the same component sources and tokens, install with their dependency closure, and can be independently edited in a consumer project |
| 3 — Project and screen foundation | Create projects and manage pages, layouts, navigation and UI flows with live previews | A developer can scaffold a working application, compose several connected screens, preview them at different viewport sizes, and build the resulting project without the Studio |
| 4 — Agentic UI development | Let the user's own agent plan, create, inspect, edit and validate complete UI flows through MCP | An agent can take a brief to a working, multi-screen application using BambiUI's supported components and blocks, with reviewable changes and repeatable build and UI checks |

### Phase 1 — Advanced components

Candidate families include advanced data tables, date and date-range pickers, charts, tree views, file uploads and rich text editors. The actual list and order depend on pilot feedback, accessibility requirements and dependency review. No new dependency is approved by this roadmap.

Explore a catalog extension mechanism for project-owned components. Preserve the source-owned component architecture, the single source used by Studio and delivery, and the design system compatibility commitments.

### Phase 2 — Blocks and compositions

Candidate blocks include application shells, sidebars, dashboards, authentication screens, CRUD screens, detail views, settings and multi-step forms. Blocks compose the existing typed component APIs and inherit the user's design tokens; they do not introduce a second component system or a mandatory runtime.

Define block metadata, dependency closure, configuration and installation behavior. Prove that installed blocks are ordinary editable React source, with accessible interactions, responsive behavior and safe updates that preserve manual changes.

### Phase 3 — Project and screen foundation

Start with a focused React/Next.js application workflow, subject to a separate framework and architecture decision. Define a project model that describes pages, shared layouts, navigation, screen composition and interaction states. Support project scaffolding, screen previews, responsive inspection and reviewable source generation or edits.

User flows describe UI navigation, form steps, loading, empty, error and success states, and interactions between screens. They do not define authoritative backend business rules or access-control policy. Demonstrate connected screens in a real independently buildable project rather than a preview-only mockup.

### Phase 4 — Agentic UI development

Extend the MCP surface incrementally in every preceding phase, not only at this milestone. Agents should be able to discover component and block APIs, inspect the design system and project structure, plan changes, create or edit screens and flows, preview results, inspect rendered output and validate design consistency, accessibility and functional behavior.

Prefer structured, validated operations with explicit project targeting, preview/diff, consent for consequential changes, conflict detection and recoverable writes. The agent handles composition and project-specific decisions; the toolkit supplies consistent components, contracts and verification. Exact MCP methods and the screen representation require separate design and approval.

The end-to-end acceptance scenario is a user brief becoming a working multi-screen application through an external MCP-compatible agent, with the generated source owned by the user and the project buildable and deployable without an active agent, Studio or BambiUI service.

### Product boundaries and interoperability

- Keep BambiUI local-first and source-owned. Do not require a hosted AI provider, proprietary runtime, account or central control plane to build or run generated applications.
- BambiUI owns the UI layer: tokens, components, blocks, layouts, screens and user-interface flows. Backend APIs, database access, CRUD semantics, business workflows and authoritative authentication/authorization remain outside its core responsibility.
- Frontspan is a complementary, independently usable toolkit for the data and API layer. The two products may be used by the same agent in a project, but neither should require the other. A future interoperability contract needs separate approval.
- Preserve existing design format, CLI/MCP compatibility, project boundaries and source ownership. Any incompatible change needs its own migration strategy and owner approval.
- Radix, additional frameworks, cloud sync, accounts, Figma integration and hosted AI are not priorities in this direction and are not authorized by it.

### Deferred engineering backlog

Retain the previously recorded post-MVP work: BF-56 (option elements), Web Locks for BF-12, npm trusted publishing with provenance (part of BF-41), a full CSP (part of BF-65), and components that need packages. Reassess these against phase prerequisites; security and correctness regressions must not be deferred merely to advance the roadmap.

## Decision record

**Approved by the owner on 2026-12-26**

| # | Decision |
| --- | --- |
| 1 | [contract.md](contract.md) is the MVP product contract |
| 2 | Refuse file paths that leave the project, symlinks and junctions included; document `--cwd` for monorepos |
| 3 | Token defaults and compatibility are preserved within design format version 1. An unavoidable change needs a migration strategy and the owner's approval, case by case |
| 4 | `main` requires a pull request and successful CI, with no required number of approvals. Independent review stays a documented development gate |
| 5 | The active list option is marked with an outline |
| 6 | The official MCP SDK may be a development dependency for tests, after its license and compatibility are checked, and never part of the published CLI. No other package is approved |

**Approved by the owner on 2026-12-27**

The [component API](component-api.md) of #110 with its [nine decisions](component-api.md#decisions). They change the contract and the order of Sprint 8. Approved is the plan; what is built stands at the top of that document.

Two points that were open in it:

- **React 18 in the tests:** an environment of its own with pinned versions, never in the root `package.json` or lock file. The test asserts the versions it used, and its CI run is separate from the browser step. Mandatory for every applicable component before S8-00g is accepted: [details](component-api.md#react-18-in-the-tests).
- **`add cx`:** the shared helper is updated on purpose with `add cx --overwrite`, that file alone. It is no family. S8-00b builds it: [details](component-api.md#changing-a-shared-file).

**Deferred to Sprint 10 (S10-01)**

| # | Decision |
| --- | --- |
| 7 | Hosting: production address, cache purge, `frame-ancestors`, HSTS, notices file (BF-33, BF-65, BF-66). Deploying the studio as usual is not part of this |
| 8 | Deprecation notices on npm versions before 0.3.0 (BF-64) |

**Open**

| Question | State |
| --- | --- |
| BF-49: may the default of `avatar.lineHeight` change? | Not covered by decision 3. On hold until the owner approves it with a stated migration strategy. P3, and it blocks nothing |
