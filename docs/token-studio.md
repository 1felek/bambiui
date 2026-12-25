# Token studio

The landing page (`/`), the token studio (`/studio`) and a short getting started page (`/docs`) live in `app/token-studio/`. One foundation (`bambiui.foundation` v1, see `foundation/`) feeds the tokens of 37 Base UI families and of 15 basics Base UI does not have, such as Card, Badge and Table.

## Parts

- `catalog.ts`: every component with its tokens and the CSS that reads them. `core.ts`: the design document, validation and output. Neither uses the DOM or React, so the CLI can run the same files.
- `examples/*.tsx`: the variants of each component. The studio renders these files and shows the same text as the TSX output, read at build time. `examples.ts` registers them.
- `store.ts`: the design systems, their undo history and the view, saved in this browser; see [saved design systems](#saved-design-systems). It never reads or writes the records of earlier versions.
- `studio.tsx`: the studio's frame and the list of foundations and components, by the groups of `catalog.ts`. The search above the list matches names and groups; Enter opens the first match and Escape clears it. Narrow screens have one select for everything instead.
- `system-switcher.tsx`: the menu in the studio's header that switches, creates, duplicates, renames and deletes design systems, with the read-only starters in a group of their own.
- `agent.tsx`: the button in the studio's header, and the bar that asks first, which connect the studio to the reader's own AI agent; see [agents](#agents).
- `property-panel.tsx`, `preview.tsx`, `popups.tsx`, `export-view.tsx`, `landing.tsx`, `docs.tsx`: the interface. `site-nav.tsx` is the header and footer the landing page and docs share, `code.tsx` their copyable code and the command that adds the MCP server. The panel is derived from the catalog; there is no editor per component.

`app/product-copy.ts` holds the product title and description used by the landing page, the social previews and the manifest.

To add a component: one entry and its group in `catalog.ts`, one file in `examples/` with a `Default` export, one line in `examples.ts`. One that is not in Base UI also sets `docs` to a page about it, or to `null`; without it the studio links to a Base UI page of the same name.

## Saved design systems

The studio keeps several named design systems in this browser. One is open; every edit, "Reset all", the export and the docs page's command work on that one.

The landing page is separate: it offers only the starters and always begins with Fawn. A starter or brand color picked there is only tried out, and nothing is saved. "Open the studio" and the component names take it along: a starter opens as it is, a changed color makes a copy. Without a pick, and through any other link, the studio opens where it was.

Each has its own undo history, which lasts until the page is reloaded. The name is studio metadata and is not part of the design code or `bambiui.json`. The Export screen can load a design into the open system (undoable) or as a new one; with a starter open, only as a new one.

| `localStorage` key | Holds |
| --- | --- |
| `bambiui.token-studio.system.v1.<id>` | One system: `name`, `created`, `design`, `from` (the starter it was copied from, if any), and `catalog`, the number of components when it was saved |
| `bambiui.token-studio.view.v1` | The open system, component, preview mode and output file. Also in `sessionStorage`, so a reload keeps each tab on its own system |
| `bambiui.token-studio.v1` | The only design, from before there were several. Taken in once as "My design" when no system was saved since; never written or removed |
| `bambiui.token-studio.starters.v1` | Set once that design was taken in, so it stays away when deleted |

- Three starters come from `starters.ts`: Fawn (the defaults), Moss (soft and roomy) and Flint (sharp and dense). They are read-only, always listed and never stored, so a better starter reaches everyone. They can be exported and duplicated, not renamed, reset or deleted.
- The controls stay active on a starter. The first change that differs from it makes a copy such as "Fawn copy", opens it and says so. The export's component ticks count as a change.
- "Reset all" takes a copy, or a copy of a copy, back to its starter, and other systems to the defaults.
- Starters used to be stored and editable, under the ids `first`, `moss` and `flint`. Those records stay in storage. A changed one is listed as the reader's own system, named "Moss copy" if it still had the starter's name; an untouched one is hidden. That is decided by comparing it with `starters.ts`, so when a starter changes, keep its earlier design for the comparison.
- Nothing is written until something changes. A `design.include` as long as `catalog` means "everything" and grows with the catalog, per system.
- There is no index to fall out of step: the list is whatever system records exist. Tabs on different systems never write the same record.
- A tab takes in what other tabs saved when it happens, and looks again right before each change. When another tab changed the open system, this tab shows that version and drops its undo history for it, so undo can't take back the other tab's work. When another tab deleted it, this tab moves to another system or a starter, and a change meant for the deleted one is dropped.
- A record that can't be read stays as it is. The menu says how many there are.
- If storage is full or blocked, work goes on in this tab and the menu says it isn't saved.

## Output

Components are styled by `bui-*` classes and `--bui-*` variables. `data-bui-mode="dark"` switches a page, or one part of it. Popups are portaled to `<body>` and take its mode, so inside a part with its own mode their `Portal` needs a `container` in that part. The studio does this for its side-by-side previews by giving `<body>` the mode of the preview in use. A component token points at a foundation token (`color.primary`, `spacing.md`) or holds its own value.

- `bambiui.css` (tokens and styles), `tokens.css`, `tailwind.css` (Tailwind v4 theme), `tokens.json` (W3C Design Tokens), and TSX per component.
- `bambiui.json`: `{ format: "bambiui.design", version: 1, foundation, components, include }`. `components` holds changed tokens only.
- Design code: `bui1_` and base64url JSON of what differs from the defaults. `decode` in `core.ts` reads both and treats them as untrusted input.

## CLI

`cli/` turns a design code or `bambiui.json` into files in a project; see its [README](../cli/README.md). `pnpm build:cli` bundles it with the catalog and every example into `cli/dist/bambiui.mjs`, so one release always matches one catalog. It adds an `output` object with paths to `bambiui.json`, which the studio ignores.

It is a new program under the existing npm name `bambiui` and shares nothing with the retired CLI. The npm package is MIT licensed; [licensing](licensing.md#bambiui-cli-03-and-later) has the exact scope.

To release: set the version in `cli/package.json`, merge, then run `npm publish` in `cli/` on `main` after `pnpm install`. It builds the bundle first. Only the owner publishes. `docs.tsx` describes what the CLI does, so change it in the same PR as the commands or their output. Its commands carry the design saved in the reader's browser.

## Agents

`bambiui mcp` is an MCP server on stdin and stdout, for the reader's own agent. There is no hosted service: it is part of the CLI bundle and has no dependencies.

- `cli/mcp.ts` has the tools and the protocol. It is written against revision 2026-07-28, which has no handshake, and also answers clients that start with `initialize` (2024-11-05 to 2025-11-25).
- Every tool that reads or writes a design names its target: `studio` or `project`. There is no fallback from one to the other, so a closed tab gives an error instead of an edit in the wrong place.
- `patch` in `core.ts` applies the changes, in the studio and in the CLI. It checks them like any untrusted design, reports every problem at once and applies all or nothing. A new token or component needs no work here; tool answers come from the catalog.
- `cli/bridge.ts` and `app/token-studio/agent.tsx` are the two ends of the studio link. The server listens on a free port of `127.0.0.1` and opens `/studio#agent=<port>.<key>`. The studio takes the key out of the address and contacts nothing until the reader presses Connect. Then the tab holds one request open; the answer is a command, and the next request brings its result. The server checks the origin and the key. The newest tab takes over, and what was sent to or queued for the one before fails.
- A change goes to the system the agent read, or nowhere. The studio's answers carry the id of the open system. The server keeps the id of the last answer in which it told the agent a system's name, and sends it with every patch and with the read behind a copy to the project. The studio compares it with the open system in the same step as the change. A refusal names the open system but does not count as a read.
  - After a create or a patch, the id is that of the new system, or of the copy a starter became, so the agent can go on without another read. A starter's id also fits the copy this connection made of it, until the agent is told that the starter is open again; so changes sent together reach one copy.
  - Creating a system needs no id, since it only adds. A takeover, a reload included, forgets the id.
  - A studio from before CLI 0.5.1 sends no id. The server then refuses patches and copies to the project and asks for a reload. CLI 0.5.0 sends none either, and its changes still land on whichever system is open.
- A command is good for 14 seconds; the server gives up after 15. It comes with the time that may pass since the tab's own request (`within`), not a time of day, and the tab skips it when that is over, for example after it was frozen.
- A cancelled call is dropped while it is queued, and never writes to the project after the studio's answer. A command the tab already has may still run there: cancelling does not take it back. The reader can undo a patch, and delete a system that was created.
- An agent's change is an ordinary `edit`: one undo step, saved, and on a starter it goes to a copy. A note and the popover of the header button show the last one.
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

`cli/cli.test.mjs` builds the CLI, runs it in throwaway projects, and typechecks and bundles all examples there. `cli/mcp.test.mjs` talks to the built server as an agent and as a studio tab. `core.test.mjs` covers the catalog, CSS variables, contrast pairs and the design code. `studio.test.mjs` runs all three pages in jsdom, including every variant in light and dark, and the saved design systems: the old record, damaged records, reloads and changes from another tab. `scripts/browser-smoke.mjs` drives the built pages in Chromium: the landing page from 320 to 3840 pixels wide, the studio at three widths, every component in light and dark, a popup, an edit up to the downloaded file, an agent's edit through the real server, a switch of systems between its read and its change, reloads and copied tabs, a frozen tab, and data recovery. CI keeps its screenshots as the `browser-review` artifact; a person still has to look at them.
