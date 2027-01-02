# Findings

Status: the plan is approved in principle (2026-12-26); the reviewer verdict is recorded in [roadmap.md](roadmap.md). All findings are against `3706f4a760642954da105024e7a83513b9852916`, reproduced on macOS arm64 between 2026-12-25 and 2026-12-26. The entries below are kept as they were found: "actual" describes that commit, not today's code.

**State after Sprint 7, 2026-12-27.** The evidence is in the issue of each draft.

| | Fixed | Open |
| --- | --- | --- |
| P1 | BF-01, BF-02 | none |
| P2 | Sprint 5: BF-03 to BF-08, BF-10, BF-11, BF-14, BF-15, BF-32. Sprint 6: BF-16 to BF-23, BF-51. Sprint 7: BF-25 to BF-31 | BF-09, BF-12, BF-13, BF-24, BF-33, and BF-34 until #60 is accepted: its last part, the rendering outside the studio, is in CI |
| P3 | Sprint 5: BF-35, BF-38, BF-47, BF-69. Sprint 6: BF-37, BF-50, BF-52, BF-53, BF-54, BF-62, BF-68. Sprint 7: BF-46, BF-55, BF-57 to BF-61 | all others. BF-36 and BF-41 are fixed in part; BF-49 is on hold |

Open follow-up issues as of the Sprint 8 closeout (2026-12-30): P2 #83 (prerelease versions, before the beta), #126 (form reset) and #132 (native select multiple; current label P2 for silent value loss), the latter two triaged into Sprint 10 with fix or written owner waiver before 0.7.0. P3 backlog: #71, #79, #80, #93, #103, #105, #106, #107, #111 (P2 since 2027-01-01, see below), #113, #114, #141 (timing-dependent tests), #144 (React 18 Menubar). Owner-approved Sprint 8.5 stabilization: #157 tracks #71, #111, #103, #80, #107, #106, #105, #113, #141 and #93 before Sprint 9, without changing their priority or acceptance. #126/#132/#144/#79/#114 receive separate triage. Owner settings follow-up: #155 (Consumer projects required check and private vulnerability reporting). #110 closed after final acceptance on `d6ef26d`; #125 is also closed. Sprint 7 closed #81, #84, #85, #91, #92 and #94. For BF-32 the owner accepted other evidence than three quick merges: see #44. No new waiver was granted.

**#111 is P2, decided by the owner on 2027-01-01** (P3 before). Work that was not saved was lost on every reload, not only within half a second: when another tab freed the space, the tab did not try again by itself. It is not P0, because storage must have failed first and the warning was on screen until the reload. The fix keeps such work in a [recovery record](../token-studio.md#recovery) of its own; what can still be lost is listed there. The position in #157 is unchanged.

- **Severity:** P0 critical security, data loss or fundamental release blocker; P1 significant correctness, security or MVP acceptance blocker; P2 important; P3 minor.
- **Source** gives the audit agent's own finding IDs: A history and architecture, B CLI, C MCP, D components, E studio, F release, R independent review. The same defect found twice is one entry here.
- **Confidence** is "confirmed" unless stated. "Simulated" means a hand-written stand-in, not a real client.
- **Depends** names findings that should be fixed first; none if absent.
- `ts/` is short for `app/token-studio/`.

No P0. 2 P1, 33 P2, 34 P3. Severities include the changes of the independent review. BF-01, BF-02 and BF-04 to BF-07 must be fixed in 0.5.1 and cannot be waived: see the [release gate](acceptance.md#release-gate-for-051).

## P1

### BF-01 The first edit on a starter breaks the control in use
Studio · source E-01
- **Where:** `ts/property-panel.tsx:139` (`key` holds the system id), `ts/store.ts:170-175` (the first change opens a copy with a new id).
- **Expected:** the first edit behaves like every later one. **Actual:** the panel remounts during the edit.
- **Reproduce:** open `/studio` in a fresh profile (Fawn) and use real keys. Typing `16` in spacing md stores 1; five Right arrows add one step; a 140 px slider drag goes 16 to 18 instead of 16 to 47 on a copy. Focus ends on `body`.
- **Impact:** wrong values and lost keyboard position on the first edit of every new visitor who starts from a starter.
- **Fix:** keep the panel mounted when the id change is the copy made by the edit itself; still remount on a real switch.
- **Accept:** typing, arrows, drag, Enter in the hex field and repeated color input give the same result on a starter as on a copy, focus kept; a real switch still drops drafts. Tested in Chromium with real key events.

### BF-02 An agent's studio change lands on whichever system is open
MCP · source C-01
- **Where:** `cli/bridge.ts:11-13` (no system id in command or reply), `cli/mcp.ts:172-176, 213-226`, `ts/agent.tsx:35-46`, `ts/store.ts:250-266`.
- **Expected:** a change based on a read of system X applies to X or is refused. **Actual:** it applies to the system open at that moment.
- **Reproduce:** in Chrome with the real server, the agent reads "Beta", the user opens "Alpha", the agent patches `button.height`. Alpha becomes 60; Beta is unchanged.
- **Worst case, found by the reviewer:** after the same switch, `create_design(project, from: "studio")` replaces `bambiui.json` with Alpha.
- **Impact:** in the studio the answer names the system, and undo works until a reload. A copy to the project replaces its design with the wrong system, does not say which, and has no undo.
- **Fix:**
  - Replies carry the store's system id. The server remembers the id last reported to the agent, and sends it with every patch and with the read behind a copy to the project. Without one it refuses and asks for a read first.
  - The studio compares ids after taking in other tabs' changes and in the same step as the change, and refuses when they differ. The id of a starter also matches the copy this connection just made from it.
  - Every answer that reports an id also names the system, `get_component` included. A copy names its source system. A refusal names the open system but does not change the remembered id; the agent has to read again.
  - Creating a system in the studio needs no id: it only adds.
  - The field is optional only between CLI and studio, so 0.5.0 keeps working. If the connected tab's replies have no id, the server refuses patches and copies and asks the user to reload the studio. This is known per tab: after another tab connects, nothing is changed or copied until that tab has shown that it sends ids.
- **Accept:**
  - After a switch, a patch and a copy to the project are refused, and no record or file changes. The same holds when the read system was deleted in another tab.
  - Repeating a refused patch without a new read is refused again. A patch or copy before any read is refused.
  - Three parallel patches after one read of a starter all reach one copy.
  - `get_component` names the system. Creating a system after a switch still works.
  - A tab without ids gets no patch, also when it takes over from one with ids.
  - Published 0.5.0 still connects, reads, patches and creates.
- **Limit:** 0.5.0 sends no id, so its users keep the defect until their agent starts the new version.

## P2: CLI

### BF-04 Output follows symlinks out of the project
Security · source B-01
- **Where:** `cli/run.ts:47-51` (lexical check), `:99-102`, `:112`. The MCP project target writes through the same code (`cli/mcp.ts:160-171`).
- **Expected:** "Output stays inside the project" (`run.ts:46`). **Actual:** linked folders, dangling links and a linked `bambiui.json` are followed, and the printed path hides it.
- **Reproduce:** `output.css` is `src/theme.css`, a dangling link to `../../outside/new`. `update` exits 0 and creates the outside file.
- **Impact:** running the CLI in a hostile repository can create files outside it. The content is our CSS, example or JSON, and an existing file without our header is refused without `--overwrite`. No code execution was shown. Legitimate monorepo links do the same thing.
- **Fix:** the owner decided to refuse escapes, symlinks and junctions included, and to document `--cwd` for monorepos.
  - Before any output file is read or written, resolve its nearest existing ancestor and its final entry, and compare with the real path of the project folder. Use `lstat` for the final entry, since `existsSync` is false for a dangling link. Use `realpathSync.native` on both sides: the plain version keeps a different spelling of upper and lower case.
  - This covers CSS, theme, examples and `bambiui.json`. The message names the real target and suggests `--cwd`. `--overwrite` does not lift the refusal.
  - Check again just before each write, and create temporary files with `wx`, which does not follow a link.
- **Accept:**
  - A linked folder, a link to an existing outside file, a dangling link and a link loop, for each kind of output where it applies, exit 1 with one line and nothing written inside or outside. The same with `--dry-run`, with `--overwrite`, and as an error from the three MCP tools that write to the project.
  - Links that stay inside still work and are still links afterwards. A project folder reached through a link works, `--cwd` included. A design may still be read from a path outside.
  - A folder junction to the outside is refused, and one that stays inside works, in a Windows CI job in Sprint 5. `fs.symlinkSync(target, path, "junction")` makes one without special rights. The audit had no Windows machine, so the defect there is unverified until this test runs on the baseline.
- **Limit:** a program that swaps a folder for a link between the last check and the write can still win; Node.js has no call that closes this. A dangling link that would stay inside may be refused too.

### BF-05 Colliding output paths are accepted and one file is lost
Correctness · source B-05
- **Where:** `cli/run.ts:143` compares only CSS with Tailwind, as strings; `:99`.
- **Expected:** refused. **Actual:** `Theme.css` and `theme.css`, Unicode variants, hard links, `bambiui.json` and an example's path all exit 0 with one file lost. `--overwrite` can replace `package.json` with CSS.
- **Reproduce:** on macOS, `init --css Theme.css --tailwind theme.css`.
- **Impact:** needs an unusual option or configuration.
- **Fix:** one check before writing, on the paths BF-04 resolved, compared without case and in one Unicode form, and by device and inode where files exist. No two outputs are the same file. None is, or lies inside, `bambiui.json`, `package.json` or another output. The configured components path is checked even when no example is written: it may not be, or lie inside, one of those files. It is a folder, so other outputs may lie inside it.
- **Accept:** each case above exits 1 with nothing written, also with `--overwrite` and `--dry-run`. So do two spellings that meet through a link inside the project, a path inside `bambiui.json/`, and a components path equal to the CSS path. CSS in the components folder, under a name that is not an example of the same run, still works. Names that differ only in case are refused on case-sensitive systems too, so a project works on every system.
- **Limit:** special Windows spellings of a new file, such as `bambiui.json::$DATA` or a trailing dot, are untested. **Depends:** BF-04 (same check).

### BF-06 Writes are not atomic, and the configuration is written last
Data integrity · source B-02
- **Where:** `cli/run.ts:108-116`, `:159`.
- **Expected:** a failure leaves the old or the new state. **Actual:** a write that fails part way left `bambiui.json` at 4096 of 7045 bytes; `update` then says "not valid JSON" and `init` says "already exists".
- **Reproduce:** a file size limit standing in for a full disk; or a read-only `bambiui.json`, where the CSS changes and a later `update` silently puts the old CSS back.
- **Impact:** only Git or a saved design code recovers a damaged file.
- **Fix:**
  - Check that every existing file that will change is writable: a rename also replaces a read-only file. Then write and flush all temporary files, each beside its real target, and only then rename, `bambiui.json` first.
  - Rename onto the resolved path, so a link inside the project stays a link. Keep the permission bits of an existing file.
  - On an error, remove the temporary files, exit 1, and say which files were changed and how to finish.
- **Accept:** a failure is forced at each step: access check, each temporary write, each rename.
  - `bambiui.json` and every other output is byte-for-byte old or new, never cut.
  - If the failure comes before the first rename, nothing has changed.
  - If it comes later, `update` makes CSS, theme and configuration agree. For examples, or with `--overwrite`, repeating the same command does; after `init --overwrite`, `update --overwrite` does.
  - No temporary files remain, permission bits are unchanged, and `--dry-run` creates no file at all.
  - A process killed at any point leaves `bambiui.json` whole, and its leftover temporary files do not block the next run.
- **Limit:** each file is atomic; the set of files is not, because no file system call renames several at once. Owner, extended attributes and hard links of a replaced file are not kept. Real power loss is not tested. **Depends:** BF-04.

### BF-07 Concurrent writers to a project lose changes
Data integrity · sources B-03, C-07
- **Where:** `cli/run.ts:139` to `:112`; `cli/mcp.ts:213-216, 221-226`.
- **Expected:** a run that reports success is stored. **Actual:** two parallel `add` runs with a partial `include` lost one in 15 of 15 trials, both exiting 0. The reviewer lost one in 20 of 20 simultaneous trials and in 0 of 10 with 20 ms between starts. One MCP server lost an `update_design` sent together with `create_design(project, from studio)`. Two servers once read a half-written file.
- **Reproduce:** start both commands at the same moment in a project whose `include` is partial.
- **Impact:** examples without their CSS, or a lost agent change. A design that includes everything loses nothing on `add`.
- **Fix:**
  - A lock file in the real project folder, created with `wx`, held from before `bambiui.json` is read until the last rename, and removed on success and on error. In the server it must cover the read in `update_design` (`cli/mcp.ts:215`): a lock only inside `run` would leave that gap.
  - Project calls run one after another inside a server, in order of arrival. The lock is not held while waiting for the studio.
  - A run that finds a lock waits a few seconds at most, then exits 1 with nothing written. It never removes the lock itself, because two runs doing so could both continue. The message names the file, its process and its age, and says when it is safe to delete.
  - `--dry-run`, `list` and read-only tools take no lock.
- **Accept:**
  - In 50 trials of parallel `add` with a partial `include`, every run that exits 0 is in configuration and CSS, and every other run exits 1 and wrote nothing.
  - The same for `add` beside a server that keeps calling `update_design(project)`.
  - `create_design(project, from: "studio")` and `update_design(project)`, sent together in that order, both take effect.
  - No reader ever sees a half-written `bambiui.json`.
  - After a run is killed while holding the lock, the next one stops with that message, and works once the file is deleted. A failed run leaves no lock.
- **Limit:** the lock holds only between versions that know it, not against 0.5.0 or an editor saving the file. A whole design (`update <design>`, `create_design`) replaces what came before it, by design. **Depends:** BF-06.

### BF-08 Unknown fields are refused in some places and silently deleted in others
Format · sources A-03, B-07
- **Where:** `ts/core.ts:60-85, 298-301`; `cli/run.ts:88, 159`.
- **Expected:** refused by name, or kept. **Actual:** `update` deletes `$schema`, `notes` and unknown `output` keys from the user's `bambiui.json`; a design code with an unknown foundation domain is accepted without it, while the same JSON is refused.
- **Reproduce:** add `"notes": "x"` to `bambiui.json` and run `update`.
- **Impact:** lost annotations now; lost design data once a later release adds a domain.
- **Fix:** carry over unknown top-level and `output` keys; refuse unknown keys inside a code's foundation.
- **Accept:** each case is refused by name or survives `update`.

### BF-09 Library versions are neither stated nor checked
Consumer · sources A-08, B-04, F-05
- **Where:** `cli/run.ts:162-165`, `ts/docs.tsx:30`, `ts/export-view.tsx:71`; claims in `app/product-copy.ts:4` and `ts/landing.tsx:81`.
- **Expected:** users get, and are told, the tested version. **Actual:** the printed command installs Base UI 1.10.0 while the catalog is built for 1.8.0, and 1.10.0 has two families the "every component" copy does not cover. With Base UI 1.0.0 and TanStack Table 8, `add` says nothing and leaves 46 type errors.
- **Reproduce:** run the printed command in a new project; run `add` for everything with the old versions installed.
- **Impact:** none today with 1.10.0, which passed typecheck and four browser consumers. Old versions fail to compile without a hint.
- **Fix:** record the tested version beside `library` in the catalog; print a range; warn once, without blocking, when the installed version is older; say "all 37 families of Base UI 1.8".
- **Accept:** the old-version case names both packages with found and needed versions and exits 0; 1.8.0 and newer 1.x print nothing.

## P2: MCP

### BF-03 Queued commands survive a tab takeover and run in the new tab
MCP · source C-02
- **Where:** `cli/bridge.ts:120-124` rejects `sent` jobs and leaves `queue`.
- **Expected:** queued and sent commands fail alike. **Actual:** the queued one runs in the new tab, on its system.
- **Reproduce (simulated tabs, real server):** send two patches, let the first reach tab 1, then connect tab 2. The first fails; the second changes "System B". A single change asked for just after a tab left also waits up to 15 s and goes to the next tab.
- **Impact:** as BF-02, triggered by connecting. It needs a command still unsent when another tab connects, within 15 s; the answer names the system and undo works.
- **Fix:** reject both lists on takeover.
- **Accept:** with one sent and one queued command, a takeover fails both and the new tab receives neither.

### BF-10 A command reported as failed still applies when a frozen tab wakes
Reliability · source C-03
- **Where:** `cli/bridge.ts:75`, `ts/agent.tsx:64-65`.
- **Expected:** after "did not answer", the command changes nothing. **Actual:** it applies on thaw.
- **Reproduce:** in Chrome, freeze a connected tab through the debugger, call `create_design`, wait 15 s, thaw. Repeating the call then leaves "Gamma" and "Gamma 2". Whether Chrome freezes such a tab by itself is unverified.
- **Impact:** duplicates, and a design that changes later than expected.
- **Fix:** send an expiry time with each command; the studio skips expired ones.
- **Accept:** freeze, time out, thaw: no record changes.

### BF-11 Cancelled calls still change the studio and the project
Protocol · source C-04
- **Where:** `cli/mcp.ts:268-272`; the flag is read only before answering (`:279`, `:282`).
- **Expected:** work stops as soon as practical (MCP 2026-07-28, a SHOULD). **Actual:** aborted and timed-out calls still run, and a cancelled `create_design(project)` still writes `bambiui.json`, which has no undo.
- **Reproduce:** official SDK clients 1.32.3 and 2.6.0, cancelling a call queued behind a busy tab.
- **Impact:** normally a window of milliseconds; longer while a tab is busy.
- **Fix:** drop a cancelled job that is still queued; check the flag after each `await` before writing.
- **Accept:** the SDK scenario applies only the call that was not cancelled; no project file is created.

### BF-12 Two tabs writing one system at the same moment lose changes
Storage · sources C-05 (P2), E-09 (P3)
- **Where:** `ts/store.ts:42-48, 69-110, 166-180`.
- **Expected:** a change reported as made is stored. **Actual:** two agents in two tabs on one system stored 12 to 17 of 24 changes, all reported ok. With scripted input in two tabs, changes 5 ms or more apart were never lost.
- **Reproduce:** two MCP servers, two tabs, one system, overlapping writes.
- **Impact:** silent loss, shown with two agents on one system. A person editing in one tab while an agent works in another uses the same path; that was not tested.
- **Fix:** document one writer per system at a time, person or agent, for the MVP. A Web Lock is a later option that has to be measured first.
- **Accept:** the limit is on the docs page and in `cli/README.md`.

### BF-13 With a newer studio, an applied change is reported as an error
Version skew · sources A-05, C-06 · confirmed by simulation; no such studio exists yet
- **Where:** `cli/mcp.ts:174-175, 218-219`.
- **Expected:** the change is reported, or an update is suggested. **Actual:** if the reply names a component the running CLI does not know, the tool returns an error although the tab changed.
- **Reproduce:** a simulated tab answers published 0.5.0 with a code containing an unknown component.
- **Impact:** the next release that adds a component causes this for agent sessions already running; the agent may repeat the change.
- **Fix:** after the studio has answered, report the change even if decoding fails; add "use npx bambiui@latest" to unknown component, token and version errors.
- **Accept:** the simulation returns "Changed in …" and the hint.

## P2: design format and engine

### BF-14 A renamed or removed token breaks existing designs while all tests pass
Format · source A-01
- **Where:** `ts/core.ts:53-55, 70-75`, `ts/core.test.mjs:51-69`.
- **Expected:** the AGENTS.md rule is enforced on real old output. **Actual:** `rename()` maps two component ids only, and no output of a published release is kept as a fixture.
- **Reproduce:** in a copy, rename `button.softBg`: 86 of 86 tests pass, and a 0.4.0 design that sets it is refused as a whole.
- **Impact:** none today; designs from 0.3.0 to 0.5.0 load with equal values.
- **Fix:** commit one code and one `bambiui.json` per published release with every token set, and assert equal values.
- **Accept:** the rename above fails the suite.

### BF-15 A changed default silently restyles existing designs
Format · source A-02
- **Where:** `ts/core.ts:169, 244, 278-286`.
- **Expected:** a design keeps its values, or the change is announced. **Actual:** designs store only differences and no marker. A code also omits unchanged foundation values that `bambiui.json` stores, so the two forms of one design can come apart.
- **Reproduce:** in a copy, change the `dialog.padding` default to 32: all tests pass and old designs move from 24 to 32.
- **Impact:** none today; no default has changed since 0.3.0.
- **Fix:** write the policy down and pin all defaults in a snapshot test. The owner approved this policy: a change that cannot be avoided needs a migration strategy and approval, case by case.
- **Accept:** changing any default fails a test that names the policy.

### BF-16 The contrast report misses real failures and reports false ones
Accessibility, architecture · sources A-04 (P2), D-09 (P3)
- **Where:** `cli/mcp.ts:121-145`, `ts/property-panel.tsx:10-13`.
- **Expected:** pairs come from the catalog, which owns the CSS. **Actual:** the CLI keeps a separate map that lacks 17 text or icon colors and assumes the wrong background for three components. Hover, active, border and focus pairs are not checked. The studio shows foundation pairs only.
- **Reproduce:** a near-black `table.selectedBg` or pale `toast.error` gives no warning; white text on a black `tabs.tabBg` gives a false one.
- **Impact:** the docs suggest asking the agent to fix unreadable text, so users will rely on it.
- **Fix:** move the pairs next to the tokens in `catalog.ts`, for studio and MCP.
- **Accept:** the cases above are right, starters stay clean, and a test fails on a text and background pair in the CSS that is neither listed nor excluded.

### BF-23 `tokens.json` exports durations as pixels
Export · source D-07
- **Where:** `ts/core.ts:260`.
- **Expected:** type `duration`, unit `ms` (Design Tokens Format Module 2025.10). **Actual:** `skeleton.duration` and `spinner.duration` are dimensions of 1200px and similar.
- **Reproduce:** export `tokens.json` with the defaults. **Impact:** other tools import a wrong size.
- **Fix:** a branch for `ms`. **Accept:** all four entries are durations.

### BF-24 Tailwind utilities do nothing on bambiui components
Consumer · sources D-08, F-03
- **Where:** `ts/core.ts:217-222` (unlayered output), `ts/docs.tsx:101-103`.
- **Expected:** `bui-button px-10` adjusts the button, or the docs say how. **Actual:** no effect in either import order, and no explanation.
- **Reproduce:** Tailwind 4.3.5; the computed style equals the plain button.
- **Impact:** Tailwind users editing a copied example get no effect and no message.
- **Fix:** document and print `@import "./bambiui.css" layer(components);` for Tailwind projects. Do not layer the file for everyone, because unlayered resets would then win.
- **Also:** the step must say to remove any plain import of the file, or the unlayered copy still wins.
- **Accept:** following the printed step in a new Tailwind v4 project, a utility changes a `bui-button`.

## P2: components

### BF-17 Radio group, Invalid: both options are announced as "Monthly"
Accessibility · source D-01
- **Where:** `ts/examples/radio-group.tsx:9-22, 33-37`.
- **Expected:** "Monthly" and "Yearly". **Actual:** both labels and hidden inputs share one id.
- **Reproduce:** read the accessibility tree of the Invalid variant. **Impact:** a screen reader user cannot tell them apart, and the example is copied into projects.
- **Fix:** wrap each option in `Field.Item`, as Base UI documents. **Accept:** no duplicate ids; two different names.

### BF-18 The vertical Navigation menu is a row
Correctness · source D-02
- **Where:** `ts/catalog.ts:423`, `ts/examples/navigation-menu.tsx:46`.
- **Expected:** a column. **Actual:** the rule matches attributes that Base UI 1.8.0 never sets.
- **Reproduce:** computed `flex-direction` of the Vertical variant is `row`. **Impact:** a shown and exported variant does not do what it says.
- **Fix:** set `data-orientation="vertical"` in the example. **Accept:** computed `column`.

### BF-19 The highlighted Breadcrumb menu item is hard to read
Accessibility · source D-03
- **Where:** `ts/examples/breadcrumb.tsx:49` (inline `color: inherit`).
- **Expected:** 4.5:1. **Actual:** 2.02 to 3.54:1 in five of six starter modes.
- **Reproduce:** open the menu and highlight an item. **Impact:** unreadable for some users; copied into projects.
- **Fix:** remove the inline style. **Accept:** 4.5:1 in all six.

### BF-20 States disappear in forced colors
Accessibility · source D-04 · confirmed in Chrome emulation, not on Windows
- **Where:** no `forced-colors` rule in `ts/catalog.ts`; for example `:82`, `:211`, `:260`.
- **Expected:** on, off, current and highlighted stay visible. **Actual:** switch, radio, toggle, toolbar, pagination, the active tab and the current Navigation menu link look the same on and off; highlighted list and menu items look like plain ones; progress, meter and slider tracks and Skeleton vanish.
- **Reproduce:** emulate `forced-colors: active` and compare pixels of both states. **Impact:** Windows High Contrast users cannot read state.
- **Fix:** one `@media (forced-colors: active)` block with system colors. **Accept:** the pixels differ for every state pair and between a highlighted and a plain item.

### BF-21 Active, pressed and current items are nearly invisible
Accessibility · source D-05 and its contrast table; Toolbar added by the reviewer, Navigation menu and Tabs while the evidence was preserved
- **Where:** `ts/catalog.ts:82` (Select, Combobox, Autocomplete) `:350` (Toolbar), `:421` (current Navigation menu link) and `:257` (active tab).
- **Expected:** 3:1 for the indicator (WCAG 1.4.11). **Actual:** 1.11 to 1.29:1 in all starters for the list option and the Toolbar button, 1.03 to 1.15:1 for the current link, and 1.13 and 1.29:1 for the active tab in Moss, which has no underline. For some of them the text color changes too.
- **Reproduce:** compare the highlight and popup backgrounds. **Impact:** keyboard users lose their place, and pressed looks like not pressed.
- **Fix:** an inset outline in the focus color for the list option, as the owner approved; a mark of the same kind for the other three, told apart from keyboard focus. No token default changes. **Accept:** 3:1 for all four in six starter modes, and focus on a current or pressed item can still be seen.

### BF-22 Invalid Combobox, Autocomplete and Slider look valid
Correctness · source D-06
- **Where:** `ts/catalog.ts:379, 388`; Slider has no rule.
- **Expected:** a danger color as on Input. **Actual:** Base UI sets `data-invalid` and no CSS reads it.
- **Reproduce:** set the attribute; nothing changes. **Impact:** form errors are missed.
- **Fix:** one rule each, and an Invalid example for the first two. **Accept:** the danger color shows inside an invalid `Field.Root`.

### BF-51 Focus is lost in the Badge, Alert and Input group examples
Accessibility (WCAG 2.4.3) · source D-12, raised from P3: the same failure as BF-27, copied into projects
- **Where:** `ts/examples/badge.tsx`, `ts/examples/alert.tsx`, `ts/examples/input-group.tsx` (WithTextarea).
- **Expected:** focus stays near. **Actual:** `body`, after removing a badge, closing the alert, or sending (the button disables itself).
- **Reproduce:** do each by keyboard. **Impact:** keyboard and screen reader users start over.
- **Fix:** move focus to the next item; keep the send button focusable with `focusableWhenDisabled`. **Accept:** the active element is the next badge, the content after the alert, and the send button.

## P2: studio

### BF-25 Failed saving is hidden in a closed menu
Data loss · source E-02
- **Where:** `ts/system-switcher.tsx:54`, `ts/store.ts:42-48` (one flag for all systems).
- **Expected:** the user knows for as long as work is unsaved. **Actual:** nothing visible; saving another system clears the warning.
- **Reproduce:** fill the storage quota, edit, reload: the edit is gone. **Impact:** all work of that session, for people with blocked or full storage. Uncommon.
- **Fix:** keep the state per system, show it in the header, announce it once, retry after the next successful write.
- **Accept:** with failing storage a visible, announced message appears after the first edit with the menu closed; saving B does not clear A's warning.

### BF-26 At 320 px and 400% zoom parts of the studio are cut off
Accessibility (WCAG 1.4.10) · source E-03
- **Where:** `ts/studio.module.css:3, 23, 150`.
- **Expected:** everything reachable. **Actual:** an own system needs 376 px; at 320x256 the preview is 0 to 5 px high; on a phone on its side New, Duplicate and Delete cannot be reached by pointer.
- **Reproduce:** 320x256, 320x640, 640x512 and 844x390 viewports. **Impact:** small phones and zoom users.
- **Fix:** let the header wrap, let the page scroll at small heights, let the menu scroll.
- **Accept:** at those sizes and 360x640 every control is reachable by pointer and keyboard, and the preview is at least 120 px high or reached by scrolling.

### BF-27 Focus is lost when the used button disappears
Accessibility (WCAG 2.4.3) · source E-04
- **Where:** `ts/property-panel.tsx:34, 82, 122`, `ts/agent.tsx:182-183`.
- **Expected:** focus moves somewhere sensible. **Actual:** `body`, after "×", "Reset …", "Not now" and "Connect".
- **Reproduce:** use each by keyboard. **Impact:** keyboard and screen reader users start over.
- **Fix:** focus the field, the panel heading or the header button. **Accept:** after "×" the field has focus, after "Reset …" the panel heading, after "Not now" the header's agent button, after "Connect" the bar, and the header's agent button once connected.

### BF-28 An agent's edit takes the user to another component and drops their typing
Studio, MCP · source E-05 · simulated bridge
- **Where:** `ts/store.ts:263-264`.
- **Expected:** the user keeps their place. **Actual:** the page changes, the draft is lost, focus is on `body`.
- **Reproduce:** type in the brand color field while a patch for Tabs arrives. **Impact:** user and agent cannot work side by side.
- **Fix:** do not change the shown component while a panel field has focus. **Accept:** focus, draft and page stay; without a focused field the page still follows.

### BF-29 Invalid values are neither shown nor explained
Accessibility (WCAG 3.3.1) · source E-06
- **Where:** `ts/controls.tsx:21-26, 37-42`.
- **Expected:** an error with the allowed range. **Actual:** the value silently returns to the old one.
- **Reproduce:** type 999 as button height and press Tab. **Impact:** the user does not know why.
- **Fix:** style the invalid state and announce the range. **Accept:** a visible sign and an announced sentence with the limits.

### BF-30 Changes and deletions from another tab are taken in without a word
Studio · source E-07
- **Where:** `ts/store.ts:97-109`.
- **Expected:** a note. **Actual:** undo is cleared, or the open system closes, silently. The data handling is deliberate and documented.
- **Reproduce:** edit, then delete, the same system in a second tab. **Impact:** looks like lost work, and what the user was typing is dropped.
- **Fix and accept:** a status note for each case appears in the tab that did not act.

### BF-31 "Copy failed. Select the text" points at text that is not on screen
Studio · source E-08
- **Where:** `ts/export-view.tsx:65, 78`, `ts/studio.tsx:89-91`, `ts/code.tsx:29`.
- **Expected:** the text is there. **Actual:** it is not; without a clipboard API the click throws an uncaught error.
- **Reproduce:** reject or remove `navigator.clipboard`. **Impact:** the main way out of the studio fails; downloads still work.
- **Fix:** show the text in a selectable field on failure. **Accept:** both failures end with the text visible and no uncaught error.

## P2: release

### BF-32 Nothing requires CI or review before main
Process · sources A-07 (P2), F-01 (P2), F-08 (P3)
- **Where:** repository settings; `.github/workflows/ci.yml:12-14`; `docs/token-studio.md:58`.
- **Expected:** main and npm receive accepted code. **Actual:** no protection or ruleset; 22 commits reached main after PR #42 in five direct pushes, including 14 components and the MCP server. Reviews of #40 to #42 failed on usage limits. A second push can cancel a run on main.
- **Reproduce:** the public branch and rules API. **Impact:** a red commit can be deployed or published. Every head pushed since PR #42 was green (an earlier one, `b5f00b31`, was red), and 0.3.0 to 0.5.0 were published after a green run.
- **Fix:** a ruleset that requires a pull request and the acceptance job (owner), without a required number of approvals; cancel runs only for pull requests, and give each commit on main its own concurrency group, because GitHub also cancels waiting runs in a shared one. Independent review stays a documented gate.
- **Accept:** the rules API lists the check; quick merges to main all finish; each release commit has a PR and a recorded independent review.

### BF-33 The live site names a preview host and still serves removed pages
Hosting · sources A-06 (P2), F-02 (P2), F-04 (P3)
- **Where:** `app/layout.tsx:11-17`; hosting settings.
- **Expected:** `https://bambiui.com` in the metadata, 404 for removed pages. **Actual, rechecked by the coordinator on 2026-12-26:** `og:url`, `og:image` and `twitter:image` use `c09fc9d1.bambiui.pages.dev`; `/pages`, `/roadmap` and `/workspace` return 200 with an age of about 90,000 s and `s-maxage=604800`.
- **Reproduce:** request `/studio` and the three removed pages, and read metadata, status and `age`.
- **Impact:** shared links name another host; old links show an outdated product. The stale pages are probably an edge cache that ends around 2026-12-31 (cause unverified).
- **Fix (owner, deferred to Sprint 10):** set `NEXT_PUBLIC_SITE_URL` for production; purge the cache if the pages are still served then.
- **Accept:** the hosted mode of `check-static-export.mjs` exits 0 with `EXPECTED_SOCIAL_ORIGIN=https://bambiui.com`.

### BF-34 Acceptance evidence removed in PR #42 was not replaced
Tests · sources A-09 (P2), D-16 (P3)
- **Where:** `cli/cli.test.mjs:120-131`, `scripts/browser-smoke.mjs`, `ts/core.test.mjs:31`.
- **Expected:** exported components are proven outside the studio. **Actual:** they are typechecked and bundled, never rendered. Nothing in CI checks keyboard use, accessible names, duplicate ids, or that selectors can match; BF-17, BF-18, BF-19 and BF-49 all pass today.
- **Reproduce:** compare the tests before and after `c3f70f4`. **Impact:** regressions in what users receive go unseen. This audit's one-time checks passed.
- **Fix:** a consumer render check, plus id, name and selector checks in the existing browser smoke.
- **Accept:** the checks fail on this SHA for BF-17 and BF-18; CI compares computed styles of exported components with the studio in both modes.

## P3

All confirmed. "Accept" is the test that closes it.

| ID | Source | Finding and where | Impact | Fix | Accept |
| --- | --- | --- | --- | --- | --- |
| BF-35 | B-06 | The locked Next.js 16.3.6 has known advisories: `pnpm audit --prod` lists 20, two critical (`package.json`). The reviewer read all 20: the Next.js ones concern a running server, which a static export does not have | None shown on the deployed site; the CLI has no dependencies | Update `next` and `eslint-config-next` to 16.4.5 or later | No critical or high remains without a written reason; all checks pass |
| BF-36 | B-08 | Control characters from a design or path reach the terminal (`ts/core.ts:69-74`, `cli/run.ts:49, 115`) | A hostile design can forge a CLI line | Escape on print; reject in output paths | No byte below 0x20 except our newlines |
| BF-37 | B-09 | A font named `constructor` gives broken CSS and makes `tokens.json` throw (`ts/core.ts:175, 190, 257`) | Odd input only | `Object.hasOwn` | Such names come out quoted |
| BF-38 | B-10 | File system errors print stack traces, and `--dry-run` misses them (`cli/index.ts:13-14`) | Confusing errors | One line with path and reason | No stack trace; dry run reports wrong file types |
| BF-39 | B-11 | Tailwind 4 is missed for `catalog:`, `workspace:*`, `latest`; workspace members are told to use npm (`cli/run.ts:61, 91-95`) | Theme left out silently | Read the installed version; look for the lockfile upwards | Each form gives the right result |
| BF-40 | B-12 | A BOM, or CRLF in an unedited example, causes a refusal (`cli/run.ts:101-105`) | Blocks `add`, likely on Windows checkouts; nothing lost | Ignore both when comparing | Reported as unchanged |
| BF-41 | B-13, F-06 | No tags, changelog, provenance, or clean-tree and test gate; bundle bytes depend on the build folder (`cli/package.json:11`, `scripts/build-cli.mjs`) | A release cannot be traced from the repository. 0.3.0 to 0.5.0 were reproduced byte for byte | Refuse a dirty tree, run tests, tag, set `absWorkingDir`, write a rollback note | A dirty tree fails `npm publish --dry-run`; both folders give one hash |
| BF-42 | C-08 | Disconnect does not reach the server; the key stays valid and in browser history (`ts/agent.tsx:92-96`, `cli/bridge.ts:29, 42`) | Misleading 15 s wait; low misuse risk | Send a goodbye; make a new key | The next call fails at once; the old key gets 401 |
| BF-43 | C-09 | Missing `_meta` is accepted, 2025-03-26 batches are refused, removed methods are served (`cli/mcp.ts:16, 264-279`) | No SDK client was affected | Check required fields; accept batches, or keep 2025-03-26 and document the refusal. Do not drop the revision: its clients work today | Each deviation is fixed or documented; a 2025-03-26 client still connects |
| BF-44 | C-10 | A message with U+2028 or U+2029 is never answered (`cli/mcp.ts:286`) | The client waits for its timeout | Split on `\n` only | The call is answered |
| BF-45 | C-11 | `update_design` is annotated as not destructive (`cli/mcp.ts:77`) | A client may skip its question | `destructiveHint: true` | Shown in `tools/list` |
| BF-46 | C-12 | Agent-created systems cannot be undone as the text says, and a failed save is not reported (`ts/agent.tsx:141, 161`, `ts/docs.tsx:70`) | Wrong expectation | Correct the text; include the unsaved state. After BF-25 | The reply says "not saved" |
| BF-47 | C-13 | A tab opened from the studio connects without asking (`ts/agent.tsx:109-114`) | Consent carries over | Reconnect without asking after a reload or in-app navigation in the same tab; otherwise ask | A copied tab asks; a reload, and studio, home, studio by links, stay connected |
| BF-48 | C-14 | Text in shared designs reaches the agent unmarked (`cli/mcp.ts:109-117, 208-212`); exploitability unverified | Possible prompt injection, 120 characters | Say in `instructions` that design text is data | The sentence is there |
| BF-49 | D-10 | `avatar.lineHeight` does nothing (`ts/catalog.ts:486`) | One dead token | **On hold.** Remove the later rule and set the default to 1. That changes a token default, so it needs the owner's approval with a migration strategy. After BF-15 | The token changes `line-height`; an untouched avatar looks the same |
| BF-50 | D-11 | Names are missing or misplaced in Toast, Combobox, Table and Tabs examples | Unclear to screen readers | Add titles and labels | Every dialog, tablist, listbox and table has a name in Chrome's accessibility tree |
| BF-52 | D-13 | The Context menu area cannot be reached by keyboard | Actions have no other route | Say so in the example, or show another route | The example does |
| BF-53 | D-14 | `dark:` applies inside a light part of a dark page (`ts/core.ts:226`) | Wrong colors in mixed pages | Exclude parts whose nearest mode is light | No dark style there |
| BF-54 | D-15 | Gaps in pressed, read-only and reduced-motion styles (`ts/catalog.ts:544`, `ts/core.ts:220`) | Minor | Decide per variant; cover the table icon | A table of variant and pressed style, approved by the owner; no transition under reduced motion |
| BF-55 | E-10 | Palette steps are 24 x 14 px on phones (`ts/studio.module.css:150`; WCAG 2.5.8) | Hard to tap | 24 px high | No target under 24 x 24 |
| BF-56 | E-11 | 731 to 871 unused `option` elements slow component edits (`ts/property-panel.tsx:101-105`) | 88 to 123 ms per frame at 4x CPU slowdown; 21 to 29 ms at full speed | Render options when a select is used | Under 50 ms at 4x |
| BF-57 | E-12 | The first property control is Tab stop 73 | Slow for keyboard users | A skip link | Within 3 stops |
| BF-58 | E-13 | Cmd/Ctrl+Z in an email example undoes the design (`ts/studio.tsx:82`) | Surprise | Exclude every text type | No design change |
| BF-59 | E-14 | Cmd-click on landing links makes extra copies (`ts/landing.tsx:67, 73`) | Clutter | Reuse the copy for one pick | One pick, at most one copy |
| BF-60 | E-15, E-16 | Renaming allows equal names, and the open system is out of view in long menus (`ts/store.ts:229-233`, `ts/system-switcher.tsx:41`) | Wrong system picked or deleted | Number on rename; scroll into view | Unique names; visible with 200 systems |
| BF-61 | E-17 | An unreadable v1 record is not mentioned; unknown record fields are dropped on the first edit (`ts/store.ts:44, 129`) | Data stays but is unnoticed | Count it; raise `version` when fields are added | The menu mentions it |
| BF-62 | A-10, A-12 | Foundation limits are typed twice (`ts/property-panel.tsx:56, 64, 142-143`), with a little dead code in `ts/foundation/` | They agree today; drift would store refused values | Read `units.ts`; delete dead code | No limits outside `units.ts` |
| BF-63 | A-11 | The site does not state coverage, limits, browser-only storage or license, nor where to report bugs and security problems | Users find out late | A short docs section | All five are on `/docs` |
| BF-64 | F-07 | npm versions before 0.3.0 fail with a 404 and no pointer | Only pinned old versions | Deferred to Sprint 10: the owner may add a deprecation notice; nothing is unpublished | Installing 0.2.1 shows it |
| BF-65 | F-09 | No `frame-ancestors`, full CSP or HSTS (`public/_headers`) | The studio can be framed; no exploit attempted | Deferred to Sprint 10: add `frame-ancestors 'none'`; HSTS is the owner's choice | Header on `/studio`; smoke passes |
| BF-66 | F-10 | The site ships no font or library notices | Licensing question for the owner | Deferred to Sprint 10: one static notices file | In `out/` |
| BF-67 | F-11 | On a dark system, light components sit on a dark Next.js starter page | Unreadable labels at first | One sentence in docs and CLI | It is there |
| BF-68 | F-12 | Three examples fail `exactOptionalPropertyTypes` or `noUncheckedIndexedAccess` | Only strict projects | Fix types in `pagination`, `item`, `select` | The example typecheck passes with both |
| BF-69 | R | The largest design the reviewer could build is close to the input limit: 47,468 characters as a code and 48,141 as a file, of 50,000 (`ts/core.ts`) | A few new components could make a full design impossible to load again | Test the largest design; raising the limit later needs a CLI release first. Superseded by #71, which raises it to 200,000: the studio already made designs over the old limit, so no release has to come first | A test fails when the largest design exceeds 49,000 characters as a code or a file |
