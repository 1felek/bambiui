# Issue drafts

Status: the plan was approved in principle by the owner on 2026-12-26; the reviewer verdict is recorded in [roadmap.md](roadmap.md#review). No GitHub issue exists yet: `S5-01` and so on are draft labels, not issue numbers. Findings: [findings.md](findings.md).

**Rules for every issue**
- One reviewable pull request with green CI. For owner actions, manual checks and the pilot, the pull request holds the dated record.
- Someone who did not write the change reviews it and records the result. This is a development gate; GitHub does not enforce it.
- "Accept" names the essential criteria. The acceptance line of each finding listed applies too.
- Out of scope everywhere: new packages, component families, frameworks, hosted services, refactoring without need, publishing, clearing user data. The one approved package is the MCP SDK in S9-03, for tests only.
- P1 findings, and BF-04, BF-05, BF-06 and BF-07, cannot be waived. Every other P2 finding is fixed, or waived in writing by the owner, before the release its draft blocks. P3 findings may move without a waiver, and unfinished P3 work does not hold up a draft that depends on this one.
- "Depends on" lists direct predecessors only. Nothing is published before S5-01 is done.
- Docs change in the same pull request as behavior.
- Work is assigned by role: Owner is the product owner; CLI, MCP, Engine, Studio and Release are workstreams that one person or agent can hold, with a different one reviewing.
- `ts/` is short for `app/token-studio/`.

## Sprint 5: Architecture Reconciliation & Security

### S5-01 Gate main and publishing
- **Objective:** everything after this lands and is published through a gate.
- **Scope:** a ruleset on `main` that requires a pull request and the CI check `Build and browser acceptance`, with zero required approvals and no bypass; cancel superseded CI runs for pull requests only; before publishing, refuse a dirty tree and run the tests; tag each published commit; update `next` and `eslint-config-next` to 16.4.5 or later.
- **Out of scope:** other dependency updates; a required approval count; the build-folder hash, changelog and rollback note (S10-01).
- **Findings:** BF-32 (P2); BF-35 (P3); BF-41 (P3), part of: clean-tree check, tests before publishing, tags.
- **History:** #5, #15, #20.
- **Depends on:** nothing; the owner applies the ruleset once the workflow change is merged.
- **Accept:** the public rules API lists the pull request rule and the check, and no required approval; a trial pull request with a failing check cannot merge, and a direct push is refused; two quick pushes to one pull request cancel the first run, three quick merges to `main` all finish; `npm publish --dry-run` in `cli/` fails on a dirty tree and on a failing test, and passes on a clean one; the release steps in `docs/token-studio.md` include the tag and the publishing checks of the 0.5.1 gate; `pnpm audit --prod` shows no critical or high entry without a written reason. The recorded review of each release commit is checked when it is released.
- **Tests:** the full existing suite on the updated Next.js; publishing dry runs from a clean tree, a dirty tree and a tree with a failing test; the trial pull request, closed without merging.
- **Review:** Release does the work; Owner reviews. The reviewer reads the ruleset from the public API and repeats the dirty-tree dry run.
- **Release:** blocks 0.5.1, because the publishing checks must exist before it. The checks from BF-41 are P3 but are needed for 0.5.1 for that reason. BF-35 is P3 and may move.
- **Labels:** `area:release`, `priority:p2`, `release-blocker`

### S5-02 Freeze the design format
- **Objective:** later catalog work cannot break or restyle designs people already have.
- **Scope:** fixtures and a snapshot of all token defaults; refuse unknown fields inside a code's foundation; a test for the largest design; write the approved policy into `docs/token-studio.md`: defaults and compatibility hold within format version 1, and an unavoidable change needs a migration strategy and the owner's approval, case by case.
- **Out of scope:** format version 2; changing any default; unknown fields in `bambiui.json` (S5-04).
- **Findings:** BF-14 (P2); BF-15 (P2); BF-08 (P2), part of: design codes and `normalize` in `ts/core.ts`; BF-69 (P3).
- **History:** #6, #14.
- **Depends on:** nothing.
- **Accept:** one design code and one `bambiui.json` made by each of the published 0.3.0, 0.4.0 and 0.5.0 packages, with every token set, are committed and load with equal values; renaming `button.softBg` or changing any default makes a test fail, and the default test names the policy; a code with an unknown foundation domain is refused by name; extra top-level keys in a `bambiui.json`, such as `output`, still load; a test fails when the largest design exceeds 49,000 characters as a code or a file.
- **Tests:** `ts/core.test.mjs`: fixtures, defaults snapshot, unknown fields, largest design.
- **Review:** Engine does the work; CLI reviews. The reviewer makes one fixture again from the npm package and tries the rename and a changed default in a copy.
- **Release:** blocks 0.5.1 for its P2 findings. BF-69 is P3 and may move.
- **Labels:** `area:engine`, `priority:p2`, `release-blocker`

### S5-03 Keep CLI output safe and inside the project
- **Objective:** no write outside the project and no output that destroys another.
- **Scope:** in `cli/run.ts`, compare real paths before any output is read or written, for symlinks and Windows junctions alike and for `bambiui.json` too; one check for colliding outputs on those paths; a Windows CI job in `.github/workflows/ci.yml` that builds the CLI and runs the link and collision tests; document `--cwd` for monorepos in `cli/README.md` and on the docs page: run the CLI in the package that owns the files.
- **Out of scope:** an option to allow links that leave the project; other terminal output (S8-01).
- **Findings:** BF-04 (P2); BF-05 (P2); BF-36 (P3), part of: control characters in output paths.
- **History:** #3.
- **Depends on:** nothing; the owner adds the Windows job to the required checks once it is on `main`.
- **Accept:** every output that leaves the project through a linked folder, linked file, dangling link, linked `bambiui.json` or junction exits 1, names the real target, suggests `--cwd` and writes nothing inside or outside, also with `--dry-run`, with `--overwrite` and through the MCP tools that write to the project; a link loop exits 1 with one line; links and junctions that stay inside, and a project folder reached through a link, still work; outputs that are the same file by letter case, Unicode form, hard link or a link inside the project, that are or lie inside `bambiui.json` or `package.json`, or that lie inside another output file, exit 1 with nothing written, on every system and with `--overwrite`; CSS inside the components folder, under a name that is not an example of the same run, still works; an output path with control characters is refused; the 0.5.1 notes say that outside links are refused, suggest `--cwd` and state the limits in BF-04 and BF-05.
- **Tests:** `cli/cli.test.mjs`: each link and collision case, checking the outside folder too; `cli/mcp.test.mjs`: one outside link for each tool that writes to the project. The folder cases use `fs.symlinkSync(target, path, "junction")`, which makes a real junction on Windows and a plain link elsewhere, so the new Windows job checks junctions.
- **Review:** CLI does the work; MCP reviews. The reviewer reproduces the defect on `3706f4a` and confirms that the new regression test fails there and passes on the fix, for BF-04 and BF-05 separately. For junctions, both runs are in the Windows job, and its log shows that no link test was skipped.
- **Release:** blocks 0.5.1. BF-04 and BF-05 are mandatory and cannot be waived. The part of BF-36 is P3 and may move.
- **Labels:** `area:cli`, `priority:p2`, `release-blocker`

### S5-04 Make project writes reliable
- **Objective:** each file is old or new, never cut; a failed run can be finished; parallel runs lose nothing.
- **Scope:** in `cli/run.ts` and `cli/index.ts`: check access, write temporary files, then rename them with the configuration first; a lock from before `bambiui.json` is read until the last rename; unknown top-level and `output` fields kept; one-line file system errors. In `cli/mcp.ts`: project calls run one after another, and the lock covers the read in `update_design` (`cli/mcp.ts:215`), but is not held while waiting for the studio. The write and lock tests join the Windows job from S5-03.
- **Out of scope:** replacing several files in one atomic step, which no file system call offers; merging conflicting edits; locks in the studio.
- **Findings:** BF-06 (P2); BF-07 (P2); BF-08 (P2), part of: `bambiui.json`; BF-38 (P3).
- **History:** none.
- **Depends on:** S5-03; same function, a rename replaces links, and its Windows job runs these tests.
- **Accept:** with a failure forced at the access check, at each temporary write and at each rename, every output is byte for byte old or new; before the first rename nothing has changed, and after it `update`, or the same command again for examples and `--overwrite` (`update --overwrite` after `init --overwrite`), finishes the run; no temporary file remains and links and permission bits are kept; a killed process leaves `bambiui.json` whole; in 50 trials of two simultaneous `add` runs, and of `add` beside a server that keeps calling `update_design`, every run that exits 0 is in the configuration and the CSS, and every other run exits 1 and wrote nothing; a `create_design` from the studio and an `update_design`, sent together for the project, both take effect; a lock left by a killed run is never removed by the next one, which exits 1 and says which file to delete and when; `$schema`, `notes` and unknown `output` keys survive `update`; file system errors print one line with path and reason, also with `--dry-run`.
- **Tests:** `cli/cli.test.mjs`: a failure at each step, read-only files, a killed run, 50 parallel `add` trials with a partial `include`, a stale lock, unknown fields. `cli/mcp.test.mjs`: parallel project calls, and `add` beside a busy server. All of them run on Linux and Windows.
- **Review:** CLI does the work; Engine reviews. The reviewer reproduces the defect on `3706f4a` and confirms that the new regression test fails there and passes on the fix, for BF-06 and BF-07 separately; the parallel runs must start at the same moment.
- **Release:** blocks 0.5.1. BF-06 and BF-07 are mandatory and cannot be waived. BF-38 is P3 and may move.
- **Labels:** `area:cli`, `priority:p2`, `release-blocker`

### S5-05 Apply agent commands only where and when intended
- **Objective:** a command changes the system it was meant for, or nothing.
- **Scope:** system id in replies, patches and copies to the project; queued commands rejected on takeover; expiry; cancellation; consent per tab. Files: `cli/bridge.ts`, `cli/mcp.ts`, `ts/agent.tsx`, `ts/store.ts`. BF-03 may ship first by itself.
- **Out of scope:** several agents on one system; a bridge version handshake.
- **Findings:** BF-02 (P1); BF-03 (P2); BF-10 (P2); BF-11 (P2); BF-47 (P3).
- **History:** none.
- **Depends on:** nothing; the studio is deployed before the CLI is published.
- **Accept:** after the user switches systems, or the system that was read is deleted in another tab, a patch and a copy to the project are refused, change no record or file, and stay refused until the agent reads again; a patch or copy before any read is refused; three parallel patches after one read of a starter reach one copy; `get_component` names the system; creating a system after a switch works; a takeover fails sent and queued commands, and the new tab receives neither; a command that timed out changes nothing when the tab wakes; a cancelled call that is still queued changes nothing and writes no file; a copied tab asks before connecting, a reload does not; new fields are optional between CLI and studio only, so published 0.5.0 still connects, reads, patches and creates, and the new CLI refuses patches and copies while the connected tab has not shown that it sends ids, also when an old tab takes over from a new one. The 0.5.1 notes say that agents still running 0.5.0 keep the defect.
- **Tests:** `cli/mcp.test.mjs`: switch between read and patch, copy to the project after a switch, repeated refused patch, parallel patches on a starter, an old studio tab without ids, connected first and taking over from a new one, takeover, expiry, cancel. `scripts/browser-smoke.mjs`: switch systems between read and patch; reload, in-app navigation and a copied tab.
- **Review:** MCP does the work; Studio reviews. The reviewer reproduces the defect on `3706f4a` and confirms that the new regression test fails there and passes on the fix for BF-02, including the copy to the project, and runs published 0.5.0 against the new studio.
- **Release:** blocks 0.5.1. BF-02 is P1 and cannot be waived. BF-47 is P3 and may move.
- **Labels:** `area:mcp`, `priority:p1`, `release-blocker`

### S5-06 Make the first edit on a starter work
- **Objective:** the first action of a new visitor succeeds. It is in this sprint because the defect is live.
- **Scope:** keep the property panel mounted when the id changes only because the edit made a copy (`ts/property-panel.tsx`, `ts/store.ts`).
- **Out of scope:** changing how starters are copied.
- **Findings:** BF-01 (P1).
- **History:** #11.
- **Depends on:** nothing.
- **Accept:** on a starter, typing 16 in spacing md stores 16, five Right arrows add five steps, and a slider drag, Enter in the hex field and repeated color input give the same result as on a copy, with focus kept; switching to another system still drops unfinished drafts.
- **Tests:** `scripts/browser-smoke.mjs` with real keys and a drag, on a starter and on a copy, and one real switch.
- **Review:** Studio does the work; Engine reviews. The reviewer reproduces the defect on `3706f4a` and confirms that the new regression test fails there and passes on the fix, with real key events rather than jsdom.
- **Release:** blocks 0.5.1. BF-01 is P1 and cannot be waived.
- **Labels:** `area:studio`, `priority:p1`, `release-blocker`

## Sprint 6: Component & Design Engine Acceptance

### S6-01 Repair the examples
- **Objective:** no example has a known defect that users copy.
- **Scope:** the Radio group, Navigation menu, Breadcrumb, Badge, Alert, Input group, Toast, Combobox, Table, Tabs, Context menu, Pagination, Item and Select files in `ts/examples/`.
- **Out of scope:** new variants, except where a finding asks.
- **Findings:** BF-17 (P2); BF-18 (P2); BF-19 (P2); BF-51 (P2); BF-50 (P3); BF-52 (P3); BF-68 (P3).
- **History:** #16.
- **Depends on:** nothing.
- **Accept:** the Invalid radio group has two different names and no duplicate id; the vertical Navigation menu computes to a column; the highlighted Breadcrumb item reaches 4.5:1 in all six starter modes; focus goes to the next badge, to the content after a closed alert, and stays on the send button; every dialog, tablist, listbox and table has a name; the Context menu example says or shows another route to its actions; no row of `docs/mvp/component-matrix.md` is FAIL.
- **Tests:** `cli/cli.test.mjs`: the example typecheck also with `exactOptionalPropertyTypes` and `noUncheckedIndexedAccess`. Names, ids and selectors are checked in CI by S6-05.
- **Review:** Engine does the work; Studio reviews. The reviewer repeats the focus cases by keyboard and reads the names in the accessibility tree.
- **Release:** blocks 0.7.0 for its P2 findings. BF-50, BF-52 and BF-68 are P3 and may move.
- **Labels:** `area:engine`, `priority:p2`, `release-blocker`

### S6-02 Make component states visible
- **Objective:** state never depends on a faint color or a removed background.
- **Scope:** CSS rules in `ts/catalog.ts`: one block for forced colors, an outline for the active list option (approved by the owner), a mark of the same kind for the pressed Toolbar button, the current Navigation menu link and the active tab, invalid rules for Combobox, Autocomplete and Slider with an Invalid example for the first two; pressed, read-only and reduced-motion gaps.
- **Out of scope:** changing token defaults.
- **Findings:** BF-20 (P2); BF-21 (P2); BF-22 (P2); BF-54 (P3).
- **History:** #16.
- **Depends on:** S5-02; its snapshot shows that no default changes. For BF-54 the owner approves the table of variants and pressed styles.
- **Accept:** with emulated forced colors, every on and off, current and highlighted pair differs in pixels, and progress, meter and slider tracks and Skeleton are visible; the mark reaches 3:1 for the active option, the pressed Toolbar button, the current Navigation menu link and the active tab in all six starter modes, and keyboard focus on such an item can still be told apart; an invalid `Field.Root` shows the danger color on all three controls; no transition runs under reduced motion; the defaults snapshot is unchanged.
- **Tests:** `scripts/browser-smoke.mjs` with emulated forced colors and reduced motion; computed contrast of the marks. Real Windows High Contrast is on the manual list (S10-02).
- **Review:** Engine does the work; Studio reviews. The reviewer compares screenshots of each state pair, not only the test result.
- **Release:** blocks 0.7.0 for its P2 findings. BF-54 is P3 and may move.
- **Labels:** `area:engine`, `priority:p2`, `release-blocker`

### S6-03 Correct the exports
- **Objective:** other tools read the output as meant.
- **Scope:** in `ts/core.ts`: durations in `tokens.json`, font names such as `constructor`, and `dark:` inside a light part of a dark page. **On hold:** BF-49 changes a token default and has no approval yet; that part starts only when the owner approves it with a stated migration strategy.
- **Out of scope:** new export formats; any default change without that approval.
- **Findings:** BF-23 (P2); BF-37 (P3); BF-53 (P3); BF-49 (P3), on hold.
- **History:** #14.
- **Depends on:** S5-02; its fixtures and snapshot guard the same file. BF-49 only: the owner's decision.
- **Accept:** all four duration entries in `tokens.json` have type `duration` and unit `ms`; a font named `constructor` comes out quoted and `tokens.json` does not throw; no `dark:` style applies inside a part whose nearest mode is light; the defaults snapshot is unchanged. The issue can close without BF-49, which then stays open as P3.
- **Tests:** `ts/core.test.mjs`: durations, odd font names, the selector for nested modes.
- **Review:** Engine does the work; CLI reviews. The reviewer checks the durations against the Design Tokens Format Module 2025.10.
- **Release:** blocks 0.7.0 for BF-23. BF-37 and BF-53 are P3 and may move; BF-49 is P3, on hold, and blocks nothing.
- **Labels:** `area:engine`, `priority:p2`, `release-blocker`

### S6-04 Move contrast pairs into the catalog
- **Objective:** studio and agent give the same, correct answer.
- **Scope:** text, icon and background pairs next to the tokens in `ts/catalog.ts`, read by `cli/mcp.ts` and `ts/property-panel.tsx`; foundation limits read from `ts/foundation/units.ts` only; dead code in `ts/foundation/` removed.
- **Out of scope:** correcting colors automatically.
- **Findings:** BF-16 (P2); BF-62 (P3).
- **History:** #6.
- **Depends on:** S6-02; the pairs describe the final CSS.
- **Accept:** a near-black `table.selectedBg` and a pale `toast.error` give a warning, white text on a black `tabs.tabBg` does not, in the studio and through the agent; the three starters give none; a test fails when the CSS has a text and background pair that is neither listed nor excluded; no foundation limit is typed outside `units.ts`.
- **Tests:** `ts/core.test.mjs`: pairs derived from the CSS. `cli/mcp.test.mjs`: the wrong and missed cases as fixtures.
- **Review:** Engine does the work; MCP reviews. The reviewer adds an unlisted pair in a copy and sees the test fail.
- **Release:** blocks 0.7.0 for BF-16. BF-62 is P3 and may move.
- **Labels:** `area:engine`, `priority:p2`, `release-blocker`

### S6-05 Check components in the browser smoke
- **Objective:** defects like BF-17 and BF-18 fail CI.
- **Scope:** checks in `scripts/browser-smoke.mjs` for duplicate ids, accessible names, selectors that never match, and the main keyboard pattern of each interactive family.
- **Out of scope:** packages such as axe-core without permission; rendering outside the studio (S8-02).
- **Findings:** BF-34 (P2), part of: ids, names, selectors and keyboard in the browser smoke.
- **History:** #15, #16.
- **Depends on:** S6-01, S6-02.
- **Accept:** the checks fail on `3706f4a` for BF-17 and BF-18 and pass on the current branch; a table in the test file gives the key sequence and the expected focus or state for each interactive family; the browser smoke step takes at most 60 s in CI.
- **Tests:** these are the tests, in `scripts/browser-smoke.mjs`.
- **Review:** Engine does the work; Release reviews. The reviewer runs the new checks against `3706f4a` and reads the step time in CI.
- **Release:** blocks 0.7.0 for its part of BF-34. No P3 part.
- **Labels:** `area:engine`, `priority:p2`, `release-blocker`

## Sprint 7: Studio Experience & Accessibility

### S7-01 Say when work is not saved
- **Objective:** nobody loses work without having been told.
- **Scope:** saving state per system, shown in the header; notes for changes from another tab; what an agent is told about undo and saving; unreadable old records. Files: `ts/store.ts`, `ts/system-switcher.tsx`, `ts/agent.tsx`.
- **Out of scope:** sync; Web Locks.
- **Findings:** BF-25 (P2); BF-30 (P2); BF-46 (P3); BF-61 (P3).
- **History:** #11, #15.
- **Depends on:** S5-05, S5-06; BF-46 changes the reply that S5-05 defines, and S5-06 changes the same store code.
- **Accept:** with failing storage, a visible and announced message appears after the first edit with the menu closed, and saving another system does not clear it; a change and a deletion from another tab each show a status note in the tab that did not act; an agent's reply says when its change was not saved; the menu mentions an unreadable record of the first version.
- **Tests:** `ts/studio.test.mjs`: failing storage, two systems, a second tab, an agent command while storage fails, an unreadable record.
- **Review:** Studio does the work; MCP reviews. The reviewer fills the storage quota in a real browser.
- **Release:** blocks 0.7.0 for its P2 findings. BF-46 and BF-61 are P3 and may move.
- **Labels:** `area:studio`, `priority:p2`, `release-blocker`

### S7-02 Fit small screens and high zoom
- **Objective:** every control is reachable.
- **Scope:** header, page scroll and menu in `ts/studio.module.css` and `ts/system-switcher.tsx`; height of the palette steps.
- **Out of scope:** a separate mobile interface.
- **Findings:** BF-26 (P2); BF-55 (P3); BF-60 (P3), part of: the open system in view in long menus.
- **History:** #15, #18.
- **Depends on:** S7-01; both change the header.
- **Accept:** at 320x256, 320x640, 640x512, 844x390 and 360x640 every control is reachable by pointer and keyboard, and the preview is at least 120 px high or reached by scrolling; no palette step is under 24 x 24 px; with 200 systems the open one is in view when the menu opens.
- **Tests:** `scripts/browser-smoke.mjs` at those sizes, and a menu with 200 systems.
- **Review:** Studio does the work; Engine reviews. The reviewer looks at the screenshots of each size.
- **Release:** blocks 0.7.0 for BF-26. BF-55 and the part of BF-60 are P3 and may move.
- **Labels:** `area:studio`, `priority:p2`, `release-blocker`

### S7-03 Keep focus and explain errors
- **Objective:** the studio can be used by keyboard without losing place.
- **Scope:** focus after a control disappears, agent edits while a field has focus, invalid values, a skip link, undo inside email fields. Files: `ts/property-panel.tsx`, `ts/agent.tsx`, `ts/store.ts`, `ts/controls.tsx`, `ts/studio.tsx`.
- **Out of scope:** new shortcuts.
- **Findings:** BF-27 (P2); BF-28 (P2); BF-29 (P2); BF-57 (P3); BF-58 (P3).
- **History:** #15.
- **Depends on:** S5-05, S5-06; BF-28 changes the patch function that S5-05 changes, and S5-06 changes the same panel.
- **Accept:** after "×" the field has focus, after "Reset …" the panel heading, after "Not now" the header's agent button, after "Connect" the bar and then the agent button; an agent's patch leaves focus, draft and page alone while a panel field has focus, and the page still follows without one; 999 as button height shows a visible sign and an announced sentence with the limits; the first property control is within 3 Tab stops; Cmd/Ctrl+Z in an email example does not change the design.
- **Tests:** `scripts/browser-smoke.mjs` with real keys for each case; the patch while typing through the real server.
- **Review:** Studio does the work; MCP reviews. The reviewer repeats each focus case by keyboard.
- **Release:** blocks 0.7.0 for its P2 findings. BF-57 and BF-58 are P3 and may move.
- **Labels:** `area:studio`, `priority:p2`, `release-blocker`

### S7-04 Finish export and landing details
- **Objective:** the way in and the way out always work.
- **Scope:** a selectable text when copying fails (`ts/export-view.tsx`, `ts/studio.tsx`, `ts/code.tsx`); one copy per pick on the landing page; numbered names on rename.
- **Out of scope:** slow component edits (BF-56, after the MVP).
- **Findings:** BF-31 (P2); BF-59 (P3); BF-60 (P3), part of: equal names on rename.
- **History:** #14, #19.
- **Depends on:** nothing.
- **Accept:** with a rejected and with a missing clipboard, the text to copy is visible and selectable and no error is uncaught; Cmd-clicking landing links after one pick makes at most one copy; renaming to a taken name adds a number.
- **Tests:** `ts/studio.test.mjs`: a rejected and a missing clipboard on every copy button, repeated landing links, a rename to a taken name.
- **Review:** Studio does the work; CLI reviews.
- **Release:** blocks 0.7.0 for BF-31. BF-59 and the part of BF-60 are P3 and may move.
- **Labels:** `area:studio`, `priority:p2`, `release-blocker`

## Sprint 8: CLI & Consumer Acceptance

### S8-00 Ship reusable components, not showcases
- **Objective:** `add button` gives a `Button` that an app imports and uses.
- **Scope:** [component-api.md](component-api.md), in the work packages a to h listed there, one pull request each: source layout, CLI and MCP, five groups of families (c1, c2, d, e, f), docs of the CLI and acceptance, and, after 0.6.0 is published, the site.
- **Out of scope:** new families, variants, tokens or packages; a runtime package; changes to defaults, design codes or `bambiui.json`; replacing user files unasked; publishing.
- **Findings:** none; owner decision of 2026-12-27.
- **History:** issue #110.
- **Depends on:** the last merge of Sprint 7, because package a moves every example. The owner approved component-api.md on 2026-12-27. Package h also on 0.6.0, published by the owner and verified by someone else.
- **Accept:** lines 1 to 11 of [its acceptance](component-api.md#acceptance) on one commit, before S8-01 is accepted; line 16 after 0.6.0.
- **Tests:** as named in those lines. Existing tests stay, and none is weakened.
- **Review:** Engine does a, c1, c2, d, e and f, CLI does b and g, Studio does h; someone else reviews each. The reviewer uses three components of the package in an empty project, only with what the CLI wrote.
- **Release:** a to g block 0.6.0, h blocks 0.7.0. #110 is the umbrella: it stays open until h is accepted, and the 0.6.0 gate needs a to g accepted, not the issue closed.
- **Labels:** `area:cli`, `area:engine`, `priority:p2`, `release-blocker`

### S8-01 Detect the project and tell users what they need
- **Objective:** a user ends with working versions and styles, or a clear message.
- **Scope:** versions, Tailwind, package manager and line endings in `cli/run.ts`; printed steps; escaped terminal output; the matching docs page, landing copy and `cli/README.md`.
- **Out of scope:** installing packages; layering the CSS for everyone.
- **Findings:** BF-09 (P2); BF-24 (P2); BF-36 (P3), part of: all other terminal output; BF-39 (P3); BF-40 (P3); BF-63 (P3); BF-67 (P3).
- **History:** #18, #19.
- **Depends on:** S5-04; same file. For its acceptance, S8-00 (packages a to g). It may be built before; the merge order with package b is in [component-api.md](component-api.md#work-packages). What the docs and landing page say of output that is not published yet waits for package h.
- **Accept:** with Base UI 1.0.0 and TanStack Table 8, `add table --examples` names both packages with found and needed versions, `add table` only Base UI, and both exit 0, while Base UI 1.8.0 and newer 1.x print nothing; coverage is stated as "all 37 families of Base UI 1.8"; following the printed step in a new Tailwind v4 project, a utility changes a `bui-button`; `catalog:`, `workspace:*` and `latest` are detected, and a workspace member gets the right package manager; a BOM or CRLF alone counts as unchanged; no control character from a design or path is printed; `/docs` states coverage, limits, browser-only storage, license and where to report problems.
- **Tests:** `cli/cli.test.mjs`: versions, ranges, lockfiles in a parent folder, line endings, control characters, printed steps.
- **Review:** CLI does the work; Release reviews. The reviewer follows the printed steps in a new Tailwind v4 project.
- **Release:** blocks 0.6.0 and 0.7.0 for BF-09 and BF-24. The other findings are P3 and may move.
- **Labels:** `area:cli`, `priority:p2`, `release-blocker`

### S8-02 Prove consumer projects in CI
- **Objective:** what users receive is rendered, not only compiled.
- **Scope:** a CI job that builds Vite and Next.js projects outside the repository, each with plain CSS and Tailwind v4, from the packed CLI; the packed CLI on Node.js 20, 22 and 24, on Linux and Windows, extending the Windows job from S5-03.
- **Out of scope:** publishing; other frameworks; new packages in the repository.
- **Findings:** BF-34 (P2), part of: rendering outside the studio.
- **History:** #15, #18, PR #38.
- **Depends on:** S6-01, S6-02, S8-00 (packages a to g), S8-01.
- **Accept:** lines 12 to 15 of [component-api.md](component-api.md#acceptance): pages of their own use the installed components of all 52 families in the four projects without console errors; background, text color, height, radius and padding of Button, Input, Select popup, Dialog and Tabs equal the studio's in light and dark; Select opens, moves, selects and closes by keyboard; `init`, `add`, `update` and `mcp` of the packed CLI, and `cli/cli.test.mjs`, pass in all six Node.js and system pairs.
- **Tests:** a separate CI job, so the main job stays fast. Scaffolding tools are fetched for the job and not added to the repository.
- **Review:** Release does the work; CLI reviews. The reviewer changes one exported style in a copy and sees the comparison fail.
- **Release:** blocks 0.6.0 and 0.7.0 for its part of BF-34. No P3 part.
- **Labels:** `area:release`, `priority:p2`, `release-blocker`

## Sprint 8.5: Stabilization

Owner-approved scheduling amendment, 2026-12-30: see [roadmap.md](roadmap.md#sprint-85--stabilization-owner-approved-2026-12-30) and [#157](https://github.com/1felek/bambiui/issues/157). Work on the existing issues in the order #71, #111, #103, #80, #107, #106, #105, #113, #141, #93. Their existing scope, priority and acceptance apply; no new implementation issues are required. Separate triage: #126, #132, #144, #79 and #114. No change to the P2 release gates, dependency permissions, format or release order. Sprint 9 implementation starts only after the stabilization checkpoint and the owner's decision.

## Sprint 9: MCP Acceptance

Execution checkpoint (2026-12-30): Sprint 8 is accepted, #110 closed and 0.6.0 published. After the Sprint 8.5 checkpoint (#157) and owner approval, suggested order: #83, S9-01 (#61), optional S9-02 (#62), S9-03 (#63) preparation, owner beta publication, then actual client checks. #83 and S9-01 block beta publication; S9-02 is P3 and may move. If subsequent changes affect the tested runtime, repeat the affected acceptance on a new beta. Owner settings are tracked separately in #155. This is a scheduling clarification, not implementation authorization or a new package approval.

### S9-01 Give agents honest answers across versions
- **Objective:** the agent knows what happened and when to update.
- **Scope:** answers to a newer studio in `cli/mcp.ts`; Disconnect in `ts/agent.tsx` and `cli/bridge.ts`; the limit of one writer per system on the docs page and in `cli/README.md`.
- **Out of scope:** Web Locks.
- **Findings:** BF-12 (P2), the documented limit; BF-13 (P2); BF-42 (P3).
- **History:** none.
- **Depends on:** S5-05; same replies and bridge.
- **Accept:** when a newer studio answers with a component this CLI does not know, the tool returns "Changed in …" and suggests `npx bambiui@latest`, as do unknown component, token and version errors; both documents say one writer per system at a time, person or agent; after Disconnect the next call fails at once and the old key gets 401; the CLI of the previous release works with the current studio build.
- **Tests:** `cli/mcp.test.mjs`: a simulated newer studio, Disconnect followed by a call, the old key. The previous npm release against the current studio build, by hand.
- **Review:** MCP does the work; Studio reviews. The reviewer repeats the run with the previous release.
- **Release:** blocks 0.7.0-beta.1, which S9-03 tests, and 0.7.0 for its P2 findings. BF-42 is P3 and may move.
- **Labels:** `area:mcp`, `priority:p2`, `release-blocker`

### S9-02 Follow the protocol
- **Objective:** no known deviation from the revisions the server claims.
- **Scope:** required fields, batches, removed methods, line splitting, the destructive hint and the sentence about design text, all in `cli/mcp.ts`.
- **Out of scope:** new tools, resources or prompts; dropping the 2025-03-26 revision.
- **Findings:** BF-43 (P3); BF-44 (P3); BF-45 (P3); BF-48 (P3).
- **History:** none.
- **Depends on:** S5-05; same file.
- **Accept:** each deviation in BF-43 is fixed or documented, and a 2025-03-26 client still connects; a call that contains U+2028 or U+2029 is answered; `tools/list` shows `destructiveHint: true` for `update_design`; `instructions` say that design text is data.
- **Tests:** `cli/mcp.test.mjs`: one case for each deviation, U+2028 and U+2029, the hint, the sentence.
- **Review:** MCP does the work; CLI reviews.
- **Release:** does not block a release by itself: all of it is P3 and may move. Best merged before S9-03; if it lands later, the SDK scenario runs again.
- **Labels:** `area:mcp`, `priority:p3`

### S9-03 Accept MCP with real clients
- **Objective:** evidence from the programs people use.
- **Scope:** `@modelcontextprotocol/client` 2.6.0 (Apache-2.0, Node.js 20 or later) as a pinned development dependency in the root `package.json`, added only after its whole resolved dependency tree is checked for licenses, advisories and install scripts, and after it runs on Node.js 20; one test scenario in both protocol modes; a check of the packed CLI; Claude Code, Codex, Cursor and VS Code by hand, following only our docs.
- **Out of scope:** clients beyond those the docs name; the SDK in the CLI at run time; `@modelcontextprotocol/sdk` or any other package.
- **Findings:** none.
- **History:** none.
- **Depends on:** S9-01; #83, before the beta is published; a person with those four agents, and `0.7.0-beta.1` published by the owner under a `beta` tag. Testers use a copy of the docs that says `bambiui@beta`.
- **Accept:** the pull request records the checks of the dependency tree; if one fails, the SDK is not added, and the scenario runs by hand outside the repository and is recorded; the SDK client connects, lists, calls, cancels and closes both with revision 2026-07-28 and with `initialize`; a check fails if the packed CLI contains SDK code or if its `package.json` has any dependency; each of the four agents connects, reads, changes, undoes, cancels and disconnects, with versions recorded; the docs name only clients that passed.
- **Tests:** `cli/mcp.test.mjs`: the SDK scenario. `cli/cli.test.mjs`: the packed files, no dependency fields, and no bundle input from `node_modules`. A dated record for each manual run.
- **Review:** MCP does the work and Owner does the manual runs; CLI reviews. The reviewer repeats the check of the dependency tree and unpacks the CLI package.
- **Release:** blocks 0.7.0 through the MCP gate in `docs/mvp/acceptance.md`. No findings and no P3 part.
- **Labels:** `area:mcp`, `priority:p2`, `release-blocker`

## Sprint 10: Pilot & MVP Release

Release-readiness triage: #126 and #132 retain P2 priority and are assigned to Sprint 10; assess upstream before the pilot and fix/verify or obtain a reasoned written waiver before 0.7.0. #144 stays P3 backlog; #141 is in the Sprint 8.5 queue and retains P3 priority. The #110 production acceptance did not replace manual or pilot gates. #64 already covers build-folder reproducibility and the hosted social origin.

### S10-01 Make releases traceable and the site correct
- **Objective:** any published version leads back to a tested commit, and the live site is the current one.
- **Scope:** the same bundle from any build folder (`scripts/build-cli.mjs`), a changelog and a rollback note; the hosted check after each deploy. Deferred to this sprint, for the owner to decide here: site address, edge cache, `frame-ancestors`, HSTS, the notices file, and npm deprecation notices for versions before 0.3.0.
- **Out of scope:** publishing itself; unpublishing; provenance and a full CSP (after the MVP).
- **Findings:** BF-33 (P2); BF-41 (P3), part of: build-folder hash, changelog, rollback note; BF-64 (P3); BF-65 (P3); BF-66 (P3).
- **History:** #5, #20.
- **Depends on:** S5-01; the owner's hosting and deprecation decisions, and the owner's actions at the host and on npm.
- **Accept:** builds from the repository root and from `cli/` give one hash; the changelog and the rollback note exist; the hosted mode of `scripts/check-static-export.mjs` exits 0 with `EXPECTED_SOCIAL_ORIGIN=https://bambiui.com`, so metadata names that host and removed pages return 404; each deferred item has a recorded decision, and what was approved is done.
- **Tests:** `cli/cli.test.mjs`: equal hashes from both folders. The hosted check after the deploy.
- **Review:** Release does the work; Owner reviews. The reviewer runs the hosted check from another network and compares the live assets with the release build.
- **Release:** blocks 0.7.0 for BF-33, which can be waived only in writing. The part of BF-41, BF-64, BF-65 and BF-66 are P3 and may move.
- **Labels:** `area:release`, `priority:p2`, `release-blocker`

### S10-02 Run the pilot and the manual checks
- **Objective:** people outside the project succeed, and manual gaps are closed or waived in writing.
- **Scope:** the manual list in `docs/mvp/acceptance.md`, and 3 to 5 pilot users on the beta.
- **Out of scope:** new features from feedback.
- **Findings:** none.
- **History:** #18, #20.
- **Depends on:** S6-03, S6-04, S6-05, S7-02, S7-03, S7-04, S8-00 with its package h, S9-03, S10-01; people with the devices on the manual list, 3 to 5 pilot users, and a beta that contains these drafts, published by the owner. `latest` does not move, and each new beta gets a new number.
- **Accept:** each manual item has a result with date, environment and person, or a waiver from the owner; at least 3 pilot users, and at least 4 of 5 when there are 5, take a design from the studio to a running project, with something of their own built from the installed components, without help beyond a copy of the docs in which every command says `bambiui@beta`; version, time and every question are recorded; no P0 or P1 is open.
- **Tests:** none automated; the records are the evidence.
- **Review:** Owner does the work; someone who did not run the checks reviews. The reviewer compares every item of the manual list with its record.
- **Release:** blocks 0.7.0 through the Manual and Pilot gates. No findings; P3 defects found here may move.
- **Labels:** `area:release`, `priority:p2`, `release-blocker`

### S10-03 Accept the release candidate
- **Objective:** an evidence-based decision to publish 0.7.0.
- **Scope:** every gate in `docs/mvp/acceptance.md`, on one commit; release notes.
- **Out of scope:** 1.0.0; new fixes, which go back to their own issue.
- **Findings:** none.
- **History:** #20.
- **Depends on:** S10-02; the owner decides and publishes.
- **Accept:** every gate in `docs/mvp/acceptance.md` passes on the release commit or has a written waiver, and no waiver covers a P1 or BF-04 to BF-07; the commit has a pull request, green CI and a recorded review; an independent reviewer records the commit, the evidence and a recommendation; the owner records the decision.
- **Tests:** the full suite, the consumer job and the hosted check on that commit; the package equals a rebuild from its tag.
- **Review:** Release does the work; a reviewer who wrote none of the changes reviews, and repeats the rebuild.
- **Release:** blocks 0.7.0: it is the last step before publishing. Unfinished P3 work does not block it.
- **Labels:** `area:release`, `priority:p2`, `release-blocker`
