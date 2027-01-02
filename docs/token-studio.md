# Token studio

The landing page (`/`), the token studio (`/studio`) and a short getting started page (`/docs`) live in `app/token-studio/`. One foundation (`bambiui.foundation` v1, see `foundation/`) feeds the tokens of 37 Base UI families and of 15 basics Base UI does not have, such as Card, Badge and Table.

## Parts

- `catalog.ts`: every component with its tokens and the CSS that reads them. `core.ts`: the design document, validation and output. Neither uses the DOM or React, so the CLI can run the same files.
- `components/`: the reusable sources of all 52 families, with their helper `cx.ts`; see [reusable components](#reusable-components). `sources.ts` reads their import and export lines.
- `components/examples/*.tsx`: the variants of each component, which the studio's previews render. `examples.ts` registers them.
- `store.ts`: the design systems, their undo history and the view, saved in this browser; see [saved design systems](#saved-design-systems). It never reads or writes the records of earlier versions.
- `studio.tsx`: the studio's frame and the list of foundations and components, by the groups of `catalog.ts`. The search above the list matches names and groups; Enter opens the first match and Escape clears it. Narrow screens have one select for everything instead. The studio is one screen whose panes scroll; where a small screen or high zoom leaves no room for the least height of each pane, the page scrolls too.
- `system-switcher.tsx`: the menu in the studio's header that switches, creates, duplicates, renames and deletes design systems, with the read-only starters in a group of their own. It opens with the open system in view, and scrolls when the screen is low.
- `agent.tsx`: the button in the studio's header, and the bar that asks first, which connect the studio to the reader's own AI agent; see [agents](#agents).
- `property-panel.tsx`, `preview.tsx`, `popups.tsx`, `export-view.tsx`, `landing.tsx`, `docs.tsx`: the interface. `site-nav.tsx` is the header and footer the landing page and docs share, `code.tsx` their copyable code and the command that adds the MCP server. When the browser refuses to copy or has no clipboard, `CopyByHand` there shows the text in a field, selected and focused; every copy button uses it. The panel is derived from the catalog; there is no editor per component.

`app/product-copy.ts` holds the product title and description used by the landing page, the social previews and the manifest.

To add a component: one entry with its `pairs`, its `icons` if it has any, and its group in `catalog.ts`, its markup in `contrast.test.mjs`, one file in `components/`, one in `components/examples/` with a `Default` export, one line in `examples.ts`. One that is not in Base UI also sets `docs` to a page about it, or to `null`; without it the studio links to a Base UI page of the same name.

### Reusable components

Approved by the owner on 2026-12-27; [#110](https://github.com/1felek/bambiui/issues/110). The plan, with the exports of all 52 families, is in [component-api.md](mvp/component-api.md), and each of its work packages changes this document with the code. All 52 families have a component.

- **`add` and the MCP tools give them**, as this folder has them; [the CLI](#cli) says how. The studio's TSX tab gives the same files: a component or its example, and under it the other files that it needs, each to copy or download. A component downloads as `<family>.tsx`, and its example as `<family>.example.tsx`, since a browser saves no folders; in a project the example is `examples/<family>.tsx`. The studio page reads the folder when the site is built.
- A component file has the class of each part, Base UI's own props and types, and nothing else to learn. It imports only React, Base UI, `./cx` and its siblings. A showcase of such a family uses it, for example `<Button variant="soft">`.
- A new component also gets its row in `component-families.mjs`, with its exports from the matrix, which a test compares, one line in `changes` of `components.test.mjs` if Base UI tells its changes, a test of its own whose name begins with its id, and its uses in `component-types.tsx`, right ones and wrong ones. The row does not say what the source or Base UI says already: the tests read there whether a part takes a ref, which attributes it writes and from which props, its state and what is around its popup, and fail for a row that leaves one out.
- Two limits of forms stay open, a reset ([#126](https://github.com/1felek/bambiui/issues/126)) and `NativeSelect multiple` ([#132](https://github.com/1felek/bambiui/issues/132)). No component works around them; [the CLI's README](../cli/README.md#forms-reset-and-multiple-native-selects) says what an app does.
- `server-components.test.mjs` renders each file as a server page of Next.js does. A file has `"use client"` exactly when it has a hook, context, a handler or a part of Base UI in it. React 18 has no server components, so this test is a file of its own and runs only with the React inside the installed Next.js.

`components.test.mjs` checks the files, the types, with and without `strict`, every example as it renders, opens its popups and takes input, each part in jsdom, and the HTML of a server with React taking it over, with the repository's React 19. The same test runs with React 18, which is pinned in `scripts/react-18/` and installed outside the repository:

```sh
dir=$(mktemp -d) && cp scripts/react-18/*.json "$dir" && (cd "$dir" && npm ci --ignore-scripts)
BAMBIUI_REACT="$dir" node scripts/react-18/run.mjs
```

It prints the versions, the tests and the families, and fails when the React or the types it used are not the pinned ones. Without the script, a forgotten variable would test React 19 and pass. The `React 18` job in CI does the same. Every pull request needs it green: it is a required check. [React 18 is accepted](mvp/component-api.md#react-18-in-the-tests) only when all applicable families pass. Files named `components*.test.mjs` run with both Reacts and take React, `react-dom/server` included, from the folder in `BAMBIUI_REACT`, since the repository's one imported in Node.js stops the run; what exists only in React 19, such as the `react-server` condition, is tested in `server-components.test.mjs`, which this run leaves out.

## Saved design systems

The studio keeps several named design systems in this browser. One is open; every edit, "Reset all", the export and the docs page's command work on that one.

The landing page is separate: it offers only the starters and always begins with Fawn. A starter or brand color picked there is only tried out, and nothing is saved. "Open the studio" and the component names take it along: a starter opens as it is, a changed color makes a copy. One pick makes one copy at most: more links, opened in other tabs, lead to the same one. Without a pick, and through any other link, the studio opens where it was.

Each has its own undo history, which lasts until the page is reloaded; only [recovered work](#recovery) can be undone after that. A name that is taken gets a number, also when renaming. The name is studio metadata and is not part of the design code or `bambiui.json`. The Export screen can load a design into the open system (undoable) or as a new one; with a starter open, only as a new one.

| `localStorage` key | Holds |
| --- | --- |
| `bambiui.token-studio.system.v1.<id>` | One system: `name`, `created`, `design`, `from` (the starter it was copied from, if any), and `catalog`, the number of components when it was saved |
| `bambiui.token-studio.recovery.v1.<id>` | Work on one system that was not saved when its page went away: see [Recovery](#recovery) |
| `bambiui.token-studio.view.v1` | The open system, component, preview mode and output file. Also in `sessionStorage`, so a reload keeps each tab on its own system |
| `bambiui.token-studio.v1` | The only design, from before there were several. Taken in once as "My design" when no system was saved since; never written or removed |
| `bambiui.token-studio.starters.v1` | Set once that design was taken in, so it stays away when deleted |

- Three starters come from `starters.ts`: Fawn (the defaults), Moss (soft and roomy) and Flint (sharp and dense). They are read-only, always listed and never stored, so a better starter reaches everyone. They can be exported and duplicated, not renamed, reset or deleted.
- The controls stay active on a starter. The first change that differs from it makes a copy such as "Fawn copy", opens it and says so. The export's component ticks count as a change. The control in use stays in place, so typing, a drag or a held arrow key goes on in the copy.
- Opening any other system gives the property panel fresh controls and drops unfinished entries. `opened` in `store.ts` counts those switches; the panel is keyed by it, not by the system's id, which also changes when an edit makes a copy.
- A field marks an entry that is not valid while it is typed. On Enter, or when focus leaves, the last valid value comes back and a sentence below names what is valid. It stays until the next entry, another value or Escape.
- `KeepFocus` in `controls.tsx` moves focus on when the control that has it goes away: after "×" to the field, after "Reset" to the panel's heading, and from the agent bar to the header's agent button. Put new buttons that remove themselves inside one.
- The first Tab stop skips to the first field of the property panel. Undo keys are left to the browser in everything that is typed in.
- "Reset all" takes a copy, or a copy of a copy, back to its starter, and other systems to the defaults.
- Starters used to be stored and editable, under the ids `first`, `moss` and `flint`. Those records stay in storage. A changed one is listed as the reader's own system, named "Moss copy" if it still had the starter's name; an untouched one is hidden. That is decided by comparing it with `starters.ts`, so when a starter changes, keep its earlier design for the comparison.
- Nothing is written until something changes. A `design.include` as long as `catalog` means "everything" and grows with the catalog, per system.
- There is no index to fall out of step: the list is whatever system records exist. Tabs on different systems never write the same record.
- A tab takes in what other tabs saved when it happens, and looks again right before each change. When another tab changed the open system, this tab shows that version and drops its undo history for it, so undo can't take back the other tab's work. When another tab deleted it, this tab moves to another system or a starter, and a change meant for the deleted one is dropped. A note says so for ten seconds, counted from when the tab is in view.
- Work that is not saved is never dropped for another tab's. When another tab changed that system, this tab keeps its own version as a copy, unless both are the same; when another tab deleted it, it stays in this tab.
- A record that can't be read stays as it is. The menu says how many there are, the only design from before included.
- If storage is full or blocked, work goes on in this tab, and a line below the header names the systems that are not saved until they are. Where the page scrolls and that line comes above the screen, what is on screen stays in place, and a short line says it for five seconds. Each write that works, and deleting a system, tries them again half a second later, so that a change another tab saved at the same time is seen first. There is no lock between tabs: when two write the same system at almost the same moment, the last one stays.
- The first edit drops record fields this version doesn't know. When records get a new field, raise the design's `version`, so older tabs leave them alone. `recovered` did not need that: see below.

### Recovery

Work that is not saved gets a recovery record when its page goes away (`pagehide`), and comes back with the next page that loads. The record has the system's `name`, `created`, `from`, `design` and `catalog`, and:

| Field | Holds |
| --- | --- |
| `system` | The id of the system |
| `base` | The stored text of that system which the work started from, or `null` when it was never stored |
| `at` | When the page went away. It only decides which record comes first |
| `recovered` | The ids of earlier recovery records whose work is in this one |

`localStorage` has no lock, and no way to check a record and write it in one step: what another tab wrote shows up here only after a while, so a comparison can be out of date when it is made. These rules do not depend on one:

- **Leaving writes only the new record**, under an id of its own, and no system. A recovery record is never changed: when a page comes back from the browser's cache, goes on and leaves again, it writes another that names the one before.
- **Recovering writes to no system.** When the stored text is still `base`, the work is shown on top of that system. When it is not, the stored version stays and the work is shown as a separate copy, such as "Moss copy". When the system is gone, the work comes back under its name.
- **The reader saves it**, with "Save recovered work" or the next change to that system. From then on it is an ordinary edit, with the limit of two tabs above. Until then a line below the header names it, on every load. A write to another system does not save it along. Undo instead takes the design back to the stored one, and the record goes then too; a new name stays.
- **The system that is saved lists the id of the record in `recovered`.** This tells a later page, or another tab that shows the same work, that it is done, also when the browser stopped before the record was removed. A copy has the record's id as its own, so it is found even after an older studio dropped that field; on top of a system, such a studio can cause one copy too many, but no loss.
- **The record goes when two looks at storage find the work there**, at least half a second apart. One look is not enough: any tab cleans up, and another one may have saved the work only just before. It counts as stored when a system that can be read lists the id, or has the same name and design; a later recovery record that lists the id replaces it too. Two records with the same work never replace each other: it is shown once, in a system that lists both. When another tab wrote over the system in that time, the work is not there, and is shown again as a copy. Deleting a system also removes the records shown in it, but not one that waits for the next load.
- A record that can't be read stays. A note says so on each load, and the menu has the number.

What can still be lost:

- **No room, or storage is blocked:** there is no recovery record either. It needs more room than the system, since it also holds `base`, so storage that is still full when the page goes away usually has none. The line below the header says to export before closing.
- **A crash, or a page that ends without `pagehide`**, leaves no record of work that was not saved. Phones can end a tab like that, and headless Chrome does when the whole browser quits.
- **Storage that is not on disk yet**, records and systems alike, goes when the browser is killed or the power fails. Chrome was seen to take 25 to 65 seconds. Nothing tells a page when it is done.
- **Two tabs that write one system at almost the same moment** keep the limit above, also when one of them saves recovered work. The time between two looks covers what Chromium was seen to need, 30 to 65 ms; no browser promises one, so a tab held up for longer can still write over a system whose record is gone.
- Firefox, Safari and phones are not tested.

## Output

Components are styled by `bui-*` classes and `--bui-*` variables. `data-bui-mode="dark"` switches a page, or one part of it. Popups are portaled to `<body>` and take its mode, so inside a part with its own mode their `Portal` needs a `container` in that part. The studio does this for its side-by-side previews by giving `<body>` the mode of the preview in use. A component token points at a foundation token (`color.primary`, `spacing.md`) or holds its own value.

States never rest on a faint background alone:

- The active option of Select, Combobox and Autocomplete has an inset outline in the focus color. A pressed Toolbar button, the current Navigation menu link and the active tab have a line along one edge, in the color of their text. Keyboard focus stays a ring, and makes that line thicker. All of them reach 3:1 in the starters.
- Read-only controls have a dashed edge: by `data-readonly` where Base UI sets it, and by the `readonly` attribute of HTML for Input, Textarea and the Toolbar input, also in an Input group. Their text keeps its color and can be selected.
- The options of a Checkbox group are at least 24px apart from center to center, whatever its text size and gap.
- Invalid controls have a danger-colored edge. In forced colors, where that color goes away, the edge is a double line, inside the focus ring, also while the control is held down.
- A Progress bar without a value moves along the track. With reduced motion it rests in the middle, since a value starts at the edge.
- What is held down has a pressed style of its own. Plain items take `borderSubtle` with `foreground` text. Items that are on or highlighted take `primaryActive` with `onPrimary` text, and an inset ring where they are already filled with the primary color, since its shades can be almost the same. These colors come from the foundation, not from component tokens, so their contrast holds when tokens change; only the filled Button keeps its own `bgActive` and `text`. A hover token set to `color.borderSubtle` looks like pressed. With `toolbar.pressedBg` or `select.itemHighlight` set to `color.primary` there is no ring, and pressed and on differ by only 1.07:1 in Fawn light. Disabled and read-only controls do not react.
- Pressed styles use `:active`: mouse, touch, and the space bar on native buttons. Base UI handles that key itself in a Toolbar, Toggle group, Tabs, Menubar and Navigation menu, and on Checkbox, Radio and Switch, so there it shows none. A trigger that opens its popup on mouse down shows its open style right after.
- `bambiui.css` ends with one `forced-colors` block (Windows High Contrast), then one for `prefers-reduced-motion`. The first is made of the `forced` rules in `catalog.ts`, one per line and with system colors only, of the exported components. A component that shows a state, a track or a separator only with a background or shadow needs such a rule. So does an SVG with a `color` of its own, which forced colors leave as it is.

`pairs` and `icons` in `catalog.ts` list every text color, and every color of an icon or another graphic such as the mark of a Checkbox, of a component with what is really behind it, hover and other states included: `"text on hover over bg"` means that `bg` shows where `hover` is transparent, and the page behind that. `contrasts` in `core.ts` measures them, for the studio's property panel and for the agent's answers, so both give the same ratios. An answer covers the exported components only, and names twelve pairs and the number of the rest. Two limits apply: 4.5:1 for `pairs`, which are text, and 3:1 for `icons`. WCAG AA also allows 3:1 for large text; the report does not, since it does not know the size a text ends up with. It only reports; no color is changed. Borders, focus rings, bars and disabled parts are not checked, nor is a component placed inside another, except where the list says so.

`contrast.test.mjs` finds the same pairs by applying the CSS to a little markup per component, and fails on one that is neither listed nor excluded there with a reason, on a listed one that is gone, and on a colored part without markup. It reads `color`, `background` and the ring of the spinner. It does not read `background-image`, `-webkit-text-fill-color`, an inset `box-shadow` used as a fill, or `opacity`.

The `dark:` variant in `tailwind.css` applies where the nearest `data-bui-mode` is dark. CSS that works in every browser of Tailwind v4 cannot ask for the nearest one at any depth, so the selector spells out four levels: light in dark in light in dark. In a dark part nested deeper than that, `dark:` styles are missing; where the nearest mode is light they never apply. The variant adds no specificity.

- `bambiui.css` (tokens and styles), `tokens.css`, `tailwind.css` (Tailwind v4 theme), `tokens.json` (W3C Design Tokens, [Format Module 2025.10](https://www.designtokens.org/tr/2025.10/format/)), and the TSX of each component and its example.
- `bambiui.json`: `{ format: "bambiui.design", version: 1, foundation, components, include }`. `components` holds changed tokens only.
- Design code: `bui1_` and base64url JSON of what differs from the defaults. `decode` in `core.ts` reads both and treats them as untrusted input.
- `decode` refuses unknown components, tokens and foundation fields by name, in both forms. Unknown keys at the top level of a `bambiui.json`, such as `output` or `$schema`, do not stop it from loading.
- `decode` reads at most 200,000 characters, and names the size and the limit when it refuses more. Every design fits: the largest one, with every token set and the longest numbers, has about 63,000 characters as a code, and 70,000 as a file with four spaces and Windows line endings. A test checks both. CLI 0.6.0 and earlier read 50,000 and refuse such a design as "too long", with no file written; a change that an agent sends to the studio through them is stored there all the same. A design at the steps of the studio's panel stays under 49,000, which a test checks too.

### Compatibility

Token names, their values and all defaults hold within format version 1. A design stores only what differs from the defaults, so a renamed token makes people's designs fail to load, and a changed default restyles them without notice.

- New components and tokens can be added at any time. Add their defaults to `fixtures/defaults.txt` and leave the existing lines alone.
- A change to an existing name, value or default that cannot be avoided needs a migration strategy and the owner's approval, case by case.
- `app/token-studio/fixtures/` holds a design code and a `bambiui.json` for every published release from 0.3.0, with every token set, and a list of all defaults. `core.test.mjs` fails when one of them loads differently. Its [README](../app/token-studio/fixtures/README.md) says how each was made.

## CLI

`cli/` turns a design code or `bambiui.json` into files in a project; see its [README](../cli/README.md). `pnpm build:cli` bundles it with the catalog and every file of `components/` into `cli/dist/bambiui.mjs`, so one release always matches one catalog. The README and `/docs` on the site describe 0.6.0 and later, which install components. Up to 0.5.1, `add` copies examples. A build from this repository has the version of `cli/package.json`, also before that version is published and after it has moved on. To try such a build in a project, run `node <this repository>/cli/dist/bambiui.mjs` there in place of `npx bambiui`. It adds an `output` object with paths to `bambiui.json`, which the studio ignores.

`add` installs components. Its rules, with a table for files that are there already, are in [component-api.md](mvp/component-api.md#add); `save` in `cli/run.ts` applies them, for the MCP server too.

- **What it writes** comes from the folder, so a new component needs no change here. `closure` in `sources.ts` follows the imports. `build-cli.mjs` stops when one leads nowhere or files import each other. So a component or an example that uses another family waits until that one has a component. A family without a component is refused by name, all of them at once.
- **What it can't tell:** `exportsOf` reads text and runs nothing. `null`, as for `export *`, means unknown, and the messages say so; they never call a file compatible.
- **Packages** of a file are its imports that are not relative. An alias such as `@/lib` would count as one, so component sources use relative imports only.
- **Old examples:** the bundle has the SHA-256 of the 52 texts that 0.3.0 to 0.5.1 wrote, from `fixtures/showcases.json`. It only makes the message better.
- **`cx.ts`** is a shared helper with its own name in `add`, not a family. What it exports has to stay compatible with components that are installed already.
- **README:** a test takes each TSX block with an export out of `cli/README.md`, adds the components it imports to a new project, and checks, bundles and renders it there. So write examples as whole files with `@/components/bui/…`, and give a new kind of prop to that test.
- **License:** a test compares the files in the bundle with [licensing](licensing.md#bambiui-cli-03-and-later). A file that is new in the bundle needs the owner's decision there first.
- **Tests:** `cli/repository.mjs` builds a CLI in which families without a component have a stand-in, and another one all of stand-ins where some are missing. No test counts on a family being built or not.

A project can be hostile, or only linked in an unusual way, so the CLI trusts no path in it. `cli/run.ts` follows every link of an output, dangling ones and Windows junctions included, before it reads or writes one, and compares the real path with the project's. An output outside is refused, for `bambiui.json` and the MCP tools too, and `--overwrite` does not change that. Reads and writes then use the real path, so links inside the project stay links. A design may be read from anywhere. `separate` refuses outputs that are the same file or lie inside one another, by path without case and Unicode form, and by device and inode. Control characters are refused in output paths. Limits:

- A program that swaps a folder for a link between the last check and the write can still win. Node.js has no call that closes this gap.
- A hard link to a file outside looks like any other file, so it is not noticed.
- Special Windows spellings of a new file, such as `bambiui.json::$DATA` or a trailing dot, are untested.

`cli/detect.ts` reads what the project uses, runs nothing and changes nothing. What it can't tell is reported as unknown, never as fine:

- **Where it looks:** in the project's real folder and those above it, up to the first one that is the root of a workspace or a Git repository. Without such a root, only in the project. The home folder and what is above it never count, unless the project is there itself. Yarn's Plug'n'Play has no `node_modules`, so the range counts there.
- **Versions:** the installed `package.json` first, then the range that the project's own lists, `catalog:` in `pnpm-workspace.yaml`, `.yarnrc.yml` or Bun's `package.json` included. `spans` turns a range into intervals. A range that allows old and new versions, a tag, a repository or a file is unknown. `yaml` reads only the plain block style.
- **What is needed** comes from the root `package.json`; `build-cli.mjs` puts those two versions into the bundle, and nothing else of that file. The versions this repository is built and tested with are the least the CLI asks for, so there is no second list. They have to be exact there. Raising `@base-ui/react` raises what users need, so check the [promise of 1.8.0](mvp/contract.md#commitments) first. An older version of the same major is named as not tested, an older major as not working (TanStack Table 8 has another API), a later major as not tested.
- **Which packages:** Base UI, and what the files written in this run import. React is left out: every project has it.
- **Package manager:** the nearest folder with a `packageManager` field or a lockfile decides, the field first. pnpm and Yarn 1 need a flag at the root of a workspace. A printed `npx bambiui` command names the project with `--cwd` when the run was given a folder or came from the MCP server. A folder with anything but ASCII letters, digits and `_ . / : -` is named beside the command instead, as the place to open a terminal in: PowerShell, `cmd.exe` and `sh` quote differently, and a quoted `$name` or `%NAME%` could lead to another project.
- **Tailwind:** `latest` counts as version 4 while it is not installed, and `init` says so. `bambiui.css` goes into Tailwind's `components` layer only in Tailwind projects: elsewhere, any reset outside a layer would win over it.

Everything printed goes through `printable` in `cli/index.ts`, which leaves only line breaks. Text of someone else, such as a token name or a version, goes through `visible` where the message is made, since a line break in it could forge a line. The MCP server escapes the same characters in its JSON, which does not change what a client reads.

`cli/files.ts` writes. Each file is old or new, never cut:

- `sameText` compares: Windows line endings and a byte order mark are no difference, and such a file is not written.
- What would stop a write, such as a read-only file or a folder in place of a file, is found before anything is written, with `--dry-run` too. Then every file is written and flushed under a temporary name (`.bambiui-….tmp`) beside its real target, and only then renamed, `bambiui.json` first. A failure before the first rename changes nothing. After it, the message lists the changed files and the command that finishes the run. Permission bits are kept.
- `bambiui.json.lock` is held from before `bambiui.json` is read until the last rename. A second run waits up to five seconds, then exits 1 with nothing written. Only a killed run leaves the lock behind, and no run removes the lock of another: two that did could both go on. The message names the process and the age, and a person deletes the file. `--dry-run`, `list` and tools that only read take no lock.
- The MCP server runs calls for the project one after another, in the order they arrived. It holds the lock for the read in `update_design` too, but never while it waits for the studio.
- Fields of `bambiui.json` that this version does not know, in `output` too, stay when it is written.

Limits: no file system call renames several files at once, so a run can stop between two. The owner, extended attributes and hard links of a replaced file are not kept. The lock does not stop CLI 0.5.0 or an editor. A killed run can leave a temporary file; it is safe to delete.

It is a new program under the existing npm name `bambiui` and shares nothing with the retired CLI. The npm package is MIT licensed; [licensing](licensing.md#bambiui-cli-03-and-later) has the exact scope.

`docs.tsx` describes what the CLI does, so change it in the same PR as the commands or their output. What describes a CLI that is not published yet waits until it is: see [component-api.md](mvp/component-api.md#work-packages). Its commands carry the design saved in the reader's browser.

### Release

Only the owner publishes. These steps follow the gate for [0.5.1](mvp/acceptance.md#release-gate-for-051); 0.6.0 also has [a gate of its own](mvp/acceptance.md#release-gate-for-060), with a check of the published package after step 7.

1. Set a new version in `cli/package.json` in a pull request, with the release notes in its description. `npm view bambiui versions` lists the used ones. For 0.5.1 the notes say that links leading outside the project are now refused, and suggest `--cwd`. For 0.6.0 their first line says that `add` changes in a breaking way: it installs components, not showcases.
2. Someone who did not write the changes reviews that commit against the gate and records commit, evidence and verdict in the pull request. Merge it with green CI, and wait for CI on the merge commit too. The merge commit must have the reviewed files: `git rev-parse <reviewed>^{tree} <merge>^{tree}` prints one hash twice. If not, because main had moved on, the merge commit is reviewed as well.
3. Check that the studio of that commit is live and that the published CLI still works with it: configure an agent with `npx -y bambiui@<published version> mcp` as its MCP server, let it connect to the studio and change a token. The agent starts that command; on its own in a terminal it only waits.
4. On `main`, run `git pull --ff-only`, `pnpm install --frozen-lockfile` and `git fetch && git rev-parse HEAD origin/main`. Both must be the merge commit of that pull request.
5. In `cli/`, run `npm publish --dry-run`. `scripts/prepublish-cli.mjs` refuses uncommitted changes, untracked files included, files whose changes Git was told not to look at, any dependencies or install scripts in `cli/package.json`, another `name`, `bin` or `prepublishOnly` there, a `cli/binding.gyp`, for which npm adds an install script, and a catalog in which any of the 52 families has no component or no example. Then it runs the Node tests, builds the bundle, and refuses when npm would pack more or less than the four files below. It removes nothing: a file that is left in `cli/dist/`, which Git ignores, is named and yours to delete. The output must have its last line, "Clean tree, a component for each family, tests passed, bundle built.": with `ignore-scripts` set, npm skips all of it. The tarball holds only `LICENSE`, `README.md`, `package.json` and `dist/bambiui.mjs`.
6. Run `npm publish`, which repeats those checks, then tag the same commit: `git tag -a v<version> -m "bambiui <version>" && git push origin v<version>`.
7. In a fresh clone of the tag, run `pnpm install --frozen-lockfile`, then in `cli/` `node ../scripts/build-cli.mjs && npm pack --dry-run`. Its shasum must equal `npm view bambiui@<version> dist.shasum`. Build in `cli/`, as the bundle contains paths relative to the current folder.

## Agents

`bambiui mcp` is an MCP server on stdin and stdout, for the reader's own agent. There is no hosted service: it is part of the CLI bundle and has no dependencies.

- `cli/mcp.ts` has the tools and the protocol. It is written against revision 2026-07-28, which has no handshake, and also answers clients that start with `initialize` (2024-11-05 to 2025-11-25).
- Every tool that reads or writes a design names its target: `studio` or `project`. There is no fallback from one to the other, so a closed tab gives an error instead of an edit in the wrong place.
- `patch` in `core.ts` applies the changes, in the studio and in the CLI. It checks them like any untrusted design, reports every problem at once and applies all or nothing. A new token or component needs no work here; tool answers come from the catalog.
- `cli/bridge.ts` and `app/token-studio/agent.tsx` are the two ends of the studio link. The server listens on a free port of `127.0.0.1` and opens `/studio#agent=<port>.<key>`. The studio takes the key out of the address and contacts nothing until the reader presses Connect. It keeps the history entry’s state, where Next.js has what Back needs. It also asks when the link arrives in a studio tab that is still loading; Next.js can write such a link over, so `agent.tsx` notes it first. Then the tab holds one request open; the answer is a command, and the next request brings its result. The server checks the origin and the key. The newest tab takes over, and what was sent to or queued for the one before fails.
- A change goes to the system the agent read, or nowhere. The studio's answers carry the id of the open system. The server keeps the id of the last answer in which it told the agent a system's name, and sends it with every patch and with the read behind a copy to the project. The studio compares it with the open system in the same step as the change. A refusal names the open system but does not count as a read.
  - After a create or a patch, the id is that of the new system, or of the copy a starter became, so the agent can go on without another read. A starter's id also fits the copy this connection made of it, until the agent is told that the starter is open again; so changes sent together reach one copy.
  - Creating a system needs no id, since it only adds. A takeover, a reload included, forgets the id.
  - A studio from before CLI 0.5.1 sends no id. The server then refuses patches and copies to the project and asks for a reload. CLI 0.5.0 sends none either, and its changes still land on whichever system is open.
- A command is good for 14 seconds; the server gives up after 15. It comes with the time that may pass since the tab's own request (`within`), not a time of day, and the tab skips it when that is over, for example after it was frozen.
- A cancelled call is dropped while it is queued for the studio, while it waits for its turn at the project or for `bambiui.json.lock`, and after the studio's answer; it then writes nothing, and the calls behind it go on. Once it has the lock its files are finished, since stopping between two would leave them apart. A command the tab already has may still run there: cancelling does not take it back. The reader can undo a patch, and delete a system that was created.
- An agent's change is an ordinary `edit`: one undo step, saved, and on a starter it goes to a copy. When the browser could not save it, the studio's answer has `unsaved` (not for recovered work, which closing the tab does not lose) and the tool's answer says so; CLI 0.5.1 and earlier ignore that field. A note and the popover of the header button show the last one.
- The studio goes to a component the agent changed, except while a field of the property panel or of an example, or an open popup, has focus: then the page, what has focus and an unfinished entry stay.
- The key stays in `sessionStorage` (`bambiui.token-studio.agent.v1`) while connected, so a reload connects again, and so does coming back to the studio through links. Browsers copy `sessionStorage` to duplicated tabs and to those the studio opens, so any page load that is not a reload of the studio asks first.
- The reader's instructions are on the docs page under `#agent`, with a shorter version on the landing page, behind the button in the studio's header and in `cli/README.md`. Where each agent keeps its MCP settings was checked on 2026-12-25.
- The commands (`read`, `patch`, `create`) are a contract between the published CLI and the deployed studio. New fields are optional on both sides. Keep old ones working in the studio, deploy the studio before a CLI that needs it, and publish a CLI before the docs page mentions what it adds.
- Try it against a local site with `node cli/dist/bambiui.mjs mcp --studio http://localhost:3000`.

## Components Base UI does not have

The `Beyond Base UI` group uses native markup with the same token and class conventions, plus a headless package where behavior is needed. Table uses `@tanstack/react-table` for its interactive variants; the plain ones need no package. The list follows [shadcn/ui](https://ui.shadcn.com/docs/components), checked on 2026-12-25:

- Card, Item, Badge, Kbd, Alert, Empty, Skeleton, Spinner, Breadcrumb, Pagination, Button group, Input group, Textarea and Native select. None needs a package beyond `@base-ui/react`.
- They reuse other families through `needs` where they can: Textarea, Native select and Input group take their look from the Input tokens, and Button group from Button.
- Sizes, variants and tones are attributes (`data-size`, `data-variant`, `data-tone`), like the variants of Button. Tones read the foundation's role colors.
- Under `prefers-reduced-motion`, Skeleton and Spinner stand still, so a Spinner needs text that says what is happening. Alerts have no role unless they appear later; the examples show both.

Not built, because each needs a package the owner has to approve first: Calendar and Date picker (`react-day-picker`, `date-fns`), Carousel (`embla-carousel-react`), Chart (`recharts`), Command (`cmdk`), Resizable (`react-resizable-panels`), highlighted Code block (`shiki`). Sidebar needs no package but is a large behavior of its own.

A design code names its components only when some are left out. CLI 0.4.0 and later know all of them. 0.3.0 does not know the 14 added after it, so it refuses a partial list or a changed token that names one of them, and any new `bambiui.json`. A code with everything included and no change to the new components works there, without their CSS.

## Data of earlier versions

Earlier studios saved their data in the browser. Their code is gone, but `/examples/page-editor` still downloads those records as one file, without changing them. The keys are in `legacy-keys.ts` next to that page. On 2026-12-25 the owner had `/pages`, where this used to be, removed. No page links to the download.

## Checks

`cli/cli.test.mjs` builds the CLI, runs it in throwaway projects, and typechecks and bundles all examples there, also with `exactOptionalPropertyTypes` and `noUncheckedIndexedAccess`; it also tries every kind of link and colliding path, makes each step of a write fail or kills the run there, and starts runs at the same moment. `cli/mcp.test.mjs` talks to the built server as an agent and as a studio tab. `core.test.mjs` covers the catalog, CSS variables, the contrast report, pressed styles, the design code and its [compatibility](#compatibility) with published releases. `contrast.test.mjs` compares the contrast pairs with the CSS. `studio.test.mjs` runs all three pages in jsdom, including every variant in light and dark, the TSX output of every component and example with the files they need, the names, ids and focus of the examples, and the saved design systems: the old record, damaged records, reloads, changes from another tab, and recovery that stops after any single write. `scripts/browser-smoke.mjs` drives the built pages in Chromium: the landing page from 320 to 3840 pixels wide, the studio at three widths, every component in light and dark, a popup, an edit up to the downloaded file, the TSX output of the built site against the files of `components/`, a held mouse button on every family that has a pressed style, the first edit on a starter with real keys and a drag, an agent's edit through the real server, a switch of systems between its read and its change, reloads and copied tabs, a frozen tab, work that was not saved over a reload while another tab saves, and the download of earlier versions' data. It also checks the components, over every variant and with each popup open:

- No id is there twice, and every control has a name in Chrome's accessibility tree that sets it apart from its neighbors.
- The `keyboard` table in `scripts/keyboard.mjs` has the keys of every interactive family and the focus or state they lead to. An arrow key also has to move the focus the way it points. A new family with a Tab stop fails until it has a row.
- Every selector of the exported CSS matches something, forced colors included. The few that no example uses are in `unreached` with a reason, and one that starts to match fails too.
- The highlighted page in the menu of a Breadcrumb has a contrast of 4.5:1 in the starters' six modes, and each popup has an edge in forced colors.

The file uses four browsers at the same time, each with its own profile, port and storage: `pages`, `states`, `components` and `studio`. `pages` ends with a wait of 15 seconds for a server's time limit, in which the others work. Most of the time goes to waiting for frames and pictures, so the slowest browser sets the time: put a new check where the least is. If one fails, the others still finish. `pnpm test:browser components` runs one of them. In CI the step may take 60 seconds.

The `Windows CLI` job in CI runs both files in `cli/` on Windows, where the folder links are junctions. A test that cannot make a link fails; none is skipped. CI keeps the browser's screenshots as the `browser-review` artifact; a person still has to look at them.

### Consumer projects

`scripts/consumers/run.mjs` uses the CLI as a person does. It makes apps in the system's temporary folder with `create-vite` and `create-next-app`, installs the packed CLI, runs `init` and `add` for all 52, and follows what they print. Then it puts the pages of `scripts/consumers/app` in, builds each app with strict TypeScript and drives it in Chromium. Nothing of this is added to the repository.

```sh
pnpm build
node scripts/consumers/run.mjs                  # all five: vite, vite-tailwind, next, next-tailwind, vite-react-18
node scripts/consumers/run.mjs vite --dir /tmp/apps            # keep the app
node scripts/consumers/run.mjs vite --dir /tmp/apps --reuse --look   # after a change to it: only the comparison with the studio
node scripts/consumers/run.mjs vite --dir /tmp/apps --reuse --only select
```

- **The pages** are not the examples: one per family, with content, handlers, a class and a ref of their own. `checks.mjs` says what each is asked: the value that it keeps, also from a default, and the one that the app holds and refuses, the states of the [matrix](mvp/component-api-matrix.md), where a popup opens, and light and dark. The keys come from the same table as the browser smoke. A family, a state of the matrix, a popup, a row of keys or a case of a page without its check stops the run.
- **The look** of Button, Input, Select, Dialog and Tabs is that of the installed examples, compared with the studio in the same browser, in the starter Moss, in light and dark: background, text color, height, radius and padding.
- **The versions** of the tools are pinned in the script, and `npm` takes packages of one day, `day` there, so a run does not change by itself. Move both on by hand. The projects get the newest Base UI of that day; `vite-react-18` has 1.8.0, the oldest supported.
- **Development build:** the `next` project also opens each page in `next dev`, and the popup of its first case, since only that build names an attribute that the server wrote differently or that no element has. The other popups are not opened there.
- It runs on macOS and Linux. Outside macOS, `CHROME_PATH` names the browser, as for the browser smoke.
- `scripts/consumers/packed-cli.mjs <file>` runs `init`, `add`, `list`, `update` and `mcp` of a packed CLI, on any Node.js from 20. The tests in `cli/` read TypeScript, which Node.js 20 does not: `node --import ./scripts/typescript-loader.mjs --test cli/cli.test.mjs`.

In CI, `Pack the CLI` makes one package and one studio for all. `Consumer …` runs each project, and `CLI on Node.js …` the script above and the tests in `cli/` on 20, 22 and 24, on Linux and Windows. `Consumer projects` passes only when all of them did, so it is the one to require.

On `main`, every commit gets its own CI run; in a pull request a new push cancels the older run.

### Known advisories

`pnpm audit` can lag behind the vendor. On 2026-12-26 it did not list the eight Next.js advisories of 2026-12-15, five of them high, which 16.5.2 fixes. So also read the [Next.js advisories](https://github.com/vercel/next.js/security/advisories) and [release notes](https://github.com/vercel/next.js/releases), before each release and when Next.js is updated. The reminders of `next dev` and `next build` are off in `next.config.ts`, because they add instructions for agents to `AGENTS.md`.

On that day no advisory on either list covered Next.js 16.5.3 itself. `pnpm audit --prod` lists no critical entry and two others. Both come with Next.js. Neither is in the static site or in the CLI, which has no dependencies.

- High, `source-map-js` 1.2.1 ([GHSA-68fv-2mgg-jv7q](https://github.com/advisories/GHSA-68fv-2mgg-jv7q)): a crafted source map can block the process. It is there for `postcss`, which reads a source map only when a stylesheet names one. Ours name none, and `pnpm build` loads neither package. There is no server that takes CSS from others.
- Moderate, `semver` 6.3.1 ([GHSA-rfgr-cjwv-66j6](https://github.com/advisories/GHSA-rfgr-cjwv-66j6)): a crafted version range can block the process. It is there for `@babel/core`, an optional peer of `styled-jsx`, which `pnpm build` does not load. No version ranges come from others.
