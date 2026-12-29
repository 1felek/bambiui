# Component API: architecture

Status: **approved by the owner on 2026-12-27 for [#110](https://github.com/1felek/bambiui/issues/110), all nine [decisions](#decisions) included. Packages a to g are built and accepted** on one commit, `d2d9794`, on 2026-12-29: the source layout, the delivery by the CLI and the MCP server, all 52 families, their tests and the docs of the CLI. bambiui 0.6.0, the first published CLI with them, was published and independently verified on 2026-12-29. Package h, the site, is in [PR #154](https://github.com/1felek/bambiui/pull/154); line 16 is open until the deployed site is checked. The audit below describes the repository before package a.

Written against main with the merges of Sprint 7, CLI 0.5.1. Companions: [seven families in code](component-api-proposals.md) and the [matrix of all 52 families](component-api-matrix.md), whose 303 exports are the approved specification.

**In short.** `add button` installs a `Button` you import and use. It is a thin layer of source over Base UI, owned by the user. The studio renders the same files. What `add` copies today becomes a usage example of those components, on request with `--examples`. No package, no change to tokens, CSS, design codes or `bambiui.json`.

```tsx
import { Button } from "@/components/bui/button";

<Button variant="soft" onClick={save}>Save changes</Button>
```

## Audit

### Where the source goes today

There is one text per family, `app/token-studio/examples/<id>.tsx`, and every way out delivers it byte for byte:

| Way out | How it gets the text | What the user sees |
| --- | --- | --- |
| Studio preview | `examples.ts` registers the modules, `preview.tsx:4,17` renders each export | Named variants |
| Landing page | `landing.tsx:9-15` imports seven of the modules | Samples |
| TSX tab, copy and download | `app/studio/page.tsx:13-15` reads the folder at build time, `export-view.tsx:12,59,92` shows it | "Every variant of one component", as `button.tsx` |
| Packed CLI | `scripts/build-cli.mjs:7-15` puts the folder into the bundle | – |
| `add` | `cli/run.ts:261` writes `<components>/<id>.tsx` | `button.tsx` with `Default`, `Soft`, `Outline` … |
| MCP `get_component` with `example` | `cli/mcp.ts:51,116,206` | The same text, "Example, button.tsx" |
| MCP `add_components` | `cli/mcp.ts:87-88,253-255` calls `add` | "Add component examples" |

So the ways out agree. What they deliver is the problem.

### Findings

1. **Nothing to import.** All 52 files export functions without props, with their content fixed: `export const Soft = () => <Button className="bui-button" data-variant="soft">Share</Button>` (`examples/button.tsx:6`). To use one, a user has to take it apart.
2. **The file name promises a component.** `components/bui/button.tsx` exports no `Button`.
3. **The useful part is hidden and repeated.** The showcases contain small helpers of the right shape, private and full of sample text: `Shell` in `dialog.tsx:7` and `menu.tsx:7`, `Popup` and `Option` in `select.tsx`. Portal and positioner are written out in 16 files, `className="bui-button` 95 times, the arrow or check icon is defined in 12 files.
4. **The API is only a convention.** `data-variant="sotf"` compiles, because React does not check `data-*` attributes. The valid values are in the CSS alone.
5. **The docs teach the long way.** `docs.tsx:11-15` tells users to put `bui-button` on Base UI's Button by hand.
6. **`needs` is about CSS, not files.** `included` (`core.ts:202-207`) brings the CSS of related families along. `add` writes only the files it was asked for. That works today because no example imports another.
7. **`library` belongs to a showcase.** The catalog gives Table `@tanstack/react-table` (`catalog.ts:699`), but only the interactive examples need it. The import is at the top of the file, so users who want a plain table get it too.
8. **A drawn copy.** `popups.tsx` draws twelve popups open, as plain markup with the classes. It stays: it is a picture for tuning tokens and is never delivered. The contrast test's markup is the same kind of thing.
9. **License text.** [licensing.md](../licensing.md) names `examples/` as MIT. A new folder has to be added there. Done in package a.

### What is in people's projects

The published packages 0.3.0, 0.4.0, 0.5.0 and 0.5.1 were downloaded from npm and their example texts compared:

| | Examples | Different from the release before |
| --- | --- | --- |
| 0.3.0 | 38 | – |
| 0.4.0 | 52 | 0 changed, 14 new |
| 0.5.0, 0.5.1 | 52 | 0 changed |
| main after Sprint 7, unpublished | 52 | 17 changed |

**There are exactly 52 published texts, one per family.** A table of 52 short hashes, about 1 KB, tells an unedited one from an edited one. Every one of them has an export named `Default`, which no component will have.

## Architecture

```text
app/token-studio/components/            components/bui/ in a project
  cx.ts                          ───▶     cx.ts
  button.tsx                     ───▶     button.tsx
  examples/button.tsx            ───▶     examples/button.tsx      only with --examples
```

- **One folder, the same shape everywhere.** Examples move to `components/examples/` and import `../button`. The relative path is right in the repository, in a project and in a download, so nothing is rewritten on the way and every text stays identical.
- **One map.** `sources` holds each text by its path (`"button.tsx"`, `"cx.ts"`, `"examples/button.tsx"`). The studio page and `build-cli.mjs` fill it from the folder. The TSX tab, `add` and the MCP tools read it.
- **One small module, `app/token-studio/sources.ts`**, without DOM or Node, for all three: `closure(sources, paths)` follows relative imports, dependencies first; `packages(sources, paths)` lists the packages they import; `importsOf(sources, path)` lists what a file imports from its siblings; `exportsOf(text)` lists exported names, or says that it cannot, with `export *`. All read the import and export lines of our own files, whose form a test fixes. No second list to maintain.
- **The studio renders what it ships.** `examples.ts` registers the examples, which import the components. There is no other implementation. Where a showcase of today uses Base UI's `Field.Root` without a class, it keeps doing so: our `Field` would add a look, and our `FieldLabel` works inside both.
- The CSS, tokens, `bui-*` classes and data attributes stay as they are. They are now a promise to installed files too: a class or attribute that a shipped component uses is not renamed within design format version 1.

A component is then one entry in `catalog.ts`, one file in `components/`, one in `components/examples/` and one line in `examples.ts`.

## Conventions

### Exports: flat names

`Dialog`, `DialogTrigger`, `DialogPopup`, not `Dialog.Popup`. The root has the family's name. A part has the family's name and Base UI's part name. Our own parts are named after their class: `bui-dialog-actions` is `DialogActions`.

| | Flat | Namespace object |
| --- | --- | --- |
| From a server component | Works | Fails. `export const NS = { Trigger }` in a `"use client"` file, used as `<NS.Trigger>` on a server page, stops `next build` with "Element type is invalid … got: undefined". A client file's exports are references that cannot be dotted into |
| Unused parts | Each export stands alone | An object keeps all of them |
| Reading and searching | One name, one meaning | Looks like Base UI, so `Dialog.Popup` could be ours or theirs |
| Cost | Long import lines | – |

Base UI can offer a namespace because its index files are not client files. Ours have code in them.

### Plain or wrapped

A part without a class of ours is re-exported: `export const Select = Base.Root`. Nothing is lost, generics included. A part with a class is wrapped, in the same way:

```tsx
export type DialogTitleProps = Base.Title.Props;
export const DialogTitle = React.forwardRef<HTMLHeadingElement, DialogTitleProps>(function DialogTitle({ className, ...props }, ref) {
  return <Base.Title ref={ref} className={cx("bui-dialog-title", className)} {...props} />;
});
```

- **Two exceptions:** `ComboboxEmpty` and `AutocompleteEmpty` put our class on a `div` inside Base UI's part, as today, because that part stays in the page while it is empty and must then show no padding. `className`, `style` and the ref go to the outer element.
- **`Drawer` is wrapped without a class**: it hands `swipeDirection` to the viewport through a small context, for today's `data-side`. Base UI tells the direction only to the popup.
- **Every prop of Base UI passes through**, `render` included, with Base UI's own types. That is the way out of anything we did not think of. Base UI's parts can also stand between ours, with or without a `bui-*` class.
- **`forwardRef`**, because [the contract](contract.md) supports React 18 and 19. On React 18 a plain function drops the ref: with `<Menu.Trigger render={<Button />}>` it was `null`, with a warning, and Base UI needs that element to place the popup. On 19 both ways work.
- **Refs** have Base UI's own types: `HTMLElement` for Button and Input, whatever is rendered, since `render` may give a `div`. A `useRef<HTMLInputElement>` or a callback with that parameter fits.
- **`className`** is added after ours. Base UI's form with a function of the state works as well, through `cx`. Tailwind utilities win over `bui-*` only when `bambiui.css` is in a layer (BF-24, in [#59](https://github.com/1felek/bambiui/issues/59)).
- A generic part that is wrapped is cast to Base UI's type: `as typeof Base.Root`.

### Variant, size and tone

Props with only the values the CSS has: `variant?: "soft" | "outline" | "ghost"`. They set `data-variant`, `data-size` and `data-tone`; a flag such as `striped` sets `data-striped=""`. A prop exists only on a part whose CSS reads it: `iconOnly` is on `ButtonGroupButton`, `InputGroupButton` and `PaginationLink`, not on `Button`, where it would change nothing. The default look has no name, since there is no rule for one, so `variant="solid"` on a Button is a type error. A `data-*` attribute written by hand still wins. Invalid stays Base UI's `invalid` on a `Field`.

### What a wrapper bundles

Only nesting that is the same in every use and leaves the app nothing to decide:

- A positioned popup is Portal, Positioner and Popup. `side`, `align`, `sideOffset` and `alignOffset` are props; `positioner` and `portal` take the rest, typed by Base UI. `arrow` draws the arrow and widens the distance to today's value.
- A dialog's popup is Portal, Backdrop and Popup.
- An item contains its text and check mark, a Select trigger its arrow, a submenu trigger its "›", a Checkbox its mark. A prop (`icon`, `indicator`) or children replace the icon.
- A trigger has no look of its own: `render={<Button variant="soft" />}`.
- **A link is never a `Button`.** Base UI's Button puts `role="button"` and its keys on whatever it renders, and its docs forbid links. A link that looks like one takes the class: `<Link href="/help" className="bui-button" data-variant="outline">`. `render` on a Button is for other elements, such as a `div`. Parts that are links have `render` for a router's link: `BreadcrumbLink`, `PaginationLink`, `CardLink`, `MenuLinkItem`, `NavigationMenuLink`.

### Server and client

`"use client"` is on every file that imports an interactive part of Base UI or uses state or effects. Files of native markup have none, so a Card or a Table renders on the server without JavaScript. A native part gets `render` through Base UI's public `useRender` where the app has to choose the element: a router link, a heading level, a `Card` that is a `form`, a `CardMedia` that is a framework's image, a `CardAction` that is the button itself, an `AlertDescription` that holds a list. That works without the directive. `BreadcrumbMenuButton` is a native `button` for the same reason: `<MenuTrigger render={<BreadcrumbMenuButton />}>` makes it a menu, and only apps that do so load one.

### Between families

**What `add <family>` installs is enough to use that family.** One rule gives this, without a list to maintain: a file exports, under its own names, each part the family cannot do without, and takes it from the sibling that has it. The import then brings that file along.

- `MenubarPopup` and `MenubarItem` are `MenuPopup` and `MenuItem` from `./menu`, as in Context menu. Before this rule, `add menubar` gave a bar and triggers without a menu to open.
- `InputGroupInput` is `Input`. `ButtonGroupButton` is `Button` with `iconOnly`; a plain `Button` works in the group too.
- What an app *may* put inside is not imported: a Dialog's trigger can be any button, a Card can hold any field, Pagination works without a Native select. Here the app composes.

For the second kind, `add` prints the catalog's `needs` whose files are not there: "Goes well with: button. To install it: npx bambiui add button". No cycles. Whatever a file imports has to be in the CSS closure of its `needs`; a test checks it.

### Who owes what in accessibility

Base UI: roles, keys, focus, links between parts. Ours: names of icon-only buttons and landmarks (replaceable), hidden decoration, a required prop in TypeScript where a name has no default, forced colors and reduced motion in the CSS. The app: names of fields, lists, dialogs and tables, text, heading levels, and what happens on an event. The matrix says it per family.

## CLI

### `add`

`npx bambiui add dialog` writes `dialog.tsx`, `cx.ts` and the CSS. `--examples` adds `examples/dialog.tsx` and what it imports, here `button.tsx`.

| A file that is there already | Named in the command | Only needed by a named one |
| --- | --- | --- |
| Same text, line endings and BOM aside | Unchanged | Unchanged |
| Different, and has every export the new files import from it | Refused; `--overwrite` replaces it | **Kept**: "kept your button.tsx; only its exports were checked" |
| Different, and an export is missing | Refused; `--overwrite` replaces it | Refused, with the missing names. `--overwrite` does **not** reach it: name it in the command as well |

- As today, one refusal means that nothing is written. Examples are named files too.
- `--overwrite` names what is lost: "button.tsx no longer exports: Default, Soft, Outline". The list is every export of the old text that the new one lacks. `--dry-run` prints the same, so an app's imports can be looked at first.
- The third column is what keeps an edited `menu.tsx` safe when someone runs `add context-menu --overwrite`.
- "Has every export" is read from the text of the user's file. With `export *` in it the CLI cannot know. It then keeps the file and says so: "kept your button.tsx; its exports could not be read, so nothing was checked".
- Having the exports does not mean that a kept file behaves like ours. The output says what was compared and never that a file is compatible.
- A dependency the user moved elsewhere is written again at its place, because the new file imports it there. Files the user already has are not searched, changed or deleted, and imports in them are not rewritten.
- Files are written dependencies first, after `bambiui.json` and the CSS. A run that stops half way leaves no file that imports a missing one, and running it again finishes.
- Imports are relative, so aliases do not matter. `--components`, `--cwd`, links, the lock, atomic replacement and path checks work as before; each new file goes through the same `locate`, `separate`, `save` and `replace`.
- Packages: the CLI prints what the written files import and `package.json` lacks. TanStack Table is named only with `--examples`. It installs nothing and edits no layout.

`list`, `init` and `update` keep their meaning. **`update` never touches component files**: it writes CSS. A newer version of a component comes with `add button --overwrite`, and `--dry-run` and version control show what that means.

`include` in `bambiui.json` says which CSS is written. It is not a list of installed files. `add` adds the named families to it; siblings come in through `needs`. Removing a family from it deletes no file.

### Changing a shared file

`cx.ts`, or a sibling such as `menu.tsx`, is kept when it differs, so it is updated on purpose:

- A family is named: `npx bambiui add menu --overwrite`. No other component file is touched.
- `cx.ts` is no family but a shared helper that `add` manages under its own name. **Approved by the owner on 2026-12-27; package b builds it:**

| Command | `cx.ts` is not there | Same text | Different |
| --- | --- | --- | --- |
| `add cx` | Written | Unchanged | Refused, and nothing is written |
| `add cx --overwrite` | Written | Unchanged | Replaced, that file alone: no component, no example |

- With `--dry-run` each of them says what it would do and writes nothing.
- `cx` does not go into `include` of `bambiui.json`, is no 53rd family in the catalog, and is not in `list` or the MCP tools.
- `--components` folders, path containment, the lock and atomic replacement hold for it as for any other file.
- When it replaces a file, it warns that components in the project import this helper, so a change can affect them, edited ones included.
- What `cx.ts` exports stays compatible with components that are installed already. A change that breaks them needs its own approval and brings a migration.

### How the CLI knows its own files

It compares text with what it would write, and with the 52 old hashes. The hash only makes the message better:

```text
Nothing was written. These files exist and hold something else:
  components/bui/button.tsx   an example of bambiui 0.3 to 0.5, not edited
  components/bui/dialog.tsx   an example of bambiui 0.3 to 0.5, edited
  components/bui/menu.tsx     not written by this version of bambiui
```

An old example that was not edited is still **not** replaced without being asked: the app may import `Soft` from it. No manifest, no header comment in the files, no new field in `bambiui.json`.

### Studio and MCP

- **TSX tab**, changed last, in [package h](#work-packages): "Component" shows the reusable source, "Usage" the examples. Under either, the other files it needs, each with copy and download. The saved choice `tsx` keeps working and means the component.
- **`get_component`:** always lists the exports. `source: true` adds the component's text and the names of its dependencies, `example: true` the usage and the names of its own: the files that each imports, then those that only these need, and for the example also which of them the component does without. The packages are those of all these files. Together they are what `add_components` installs. Both are optional, so old calls work.
- **`add_components`:** the same function as `add`, with `examples: true` as an option. It still never overwrites. The studio's own protocol does not change.
- A test compares all of them with the folder: the same bytes in the packed CLI, an installed project, the MCP answer and, from package h on, the TSX tab.

## Migration from 0.3, 0.4 and 0.5

Nothing happens to a project until someone runs `add` for a name. Design codes, `bambiui.json`, tokens and CSS are not part of this change.

| Situation | What happens | What the user can do |
| --- | --- | --- |
| Old showcase at `button.tsx`, not edited | `add button` is refused and says what it is | `add button --overwrite` |
| The same, and the app imports `Soft` from it | As above. After `--overwrite`, TypeScript marks each import | `add button --examples --overwrite`, then import from `./bui/examples/button`: same names, same markup |
| Edited showcase | Refused, "edited" | Move the edits out first, or choose another folder |
| Wants old and new side by side | – | `add button --components src/components/bambi`. Not a folder that other tools fill, such as `src/components/ui`: the names are the same. The path is kept in `bambiui.json` and used from then on; old files stay |
| `dialog` is new, `button.tsx` is an old showcase | `add dialog` works; it does not import `button.tsx` | – |
| `add dialog --examples` in that project | Refused: `button.tsx` has no `Button`, which `examples/dialog.tsx` imports | `add dialog button --examples --overwrite` |
| App uses Base UI with `bui-*` classes | Keeps working | Nothing |
| Some families installed, others not | Each is separate | – |
| Monorepo, own paths | As before: `--cwd`, `--components` | – |
| Same command twice | "unchanged" | – |
| A run was stopped | Every file is old or new | The same command again |
| CLI 0.5.1 run by mistake on a project with components | It refuses only files that exist and differ. A family that is not there yet is written **as a showcase, without a word**; with `--overwrite` existing components become showcases too | `npx bambiui@latest add <family> --overwrite` for what it wrote. Run `npx bambiui@latest`, or raise the version if the project pins one |

Every class and attribute of today's markup stays, also those that no CSS of ours reads, such as `data-side` on Drawer's viewport: an app's own CSS may.

No codemod: exports of a showcase have no counterpart in a component, so there is nothing to rename mechanically.

## Acceptance

1 to 11 pass on one commit, that of package g. 12 to 15 are the consumer gate ([#60](https://github.com/1felek/bambiui/issues/60)), which needs 1 to 11 first. Both come before 0.6.0. 16 follows its publication and the check of the published package, and #110 is closed after it. Numbers are for all 52 families unless said otherwise.

Tests 3 and 6 compared with `showcases.json` until package h, which deletes that file. 3 passed on `d2d9794`. Since h, every example still has to render, open its popups and take input, and the TSX tab is compared with the folder.

| # | Measured by | Passes when |
| --- | --- | --- |
| 1 | Node test over `components/` | 52 files; each has the exports of its matrix row; none has `Default` or text from a showcase; imports are only `react`, `@base-ui/react/*`, `./cx` and siblings; no cycle, relative imports included; import closure within the CSS closure |
| 2 | Type test | Every public prop of the matrix compiles in use, and a wrong `variant` does not; generic values are inferred through our parts; strict, `exactOptionalPropertyTypes`, `noUncheckedIndexedAccess`; types of React 18 and 19, and the test asserts which version it read. One use of each family imports only files that `add <family>` installs, and native HTML |
| 3 | Markup comparison | Each showcase of today, 367 after Sprint 7, gives the same markup before and after, closed and open, except for differences listed with a reason |
| 4 | jsdom, React 18 and 19, each [asserted by the test](#react-18-in-the-tests) | For every wrapped part: the ref reaches the named element, `className` as text and as function, `style`, an extra attribute, an event handler, and `render` where offered. For parts with Base UI events: the handler gets its details, `cancel()` and `preventBaseUIHandler()` work. For compound families: the parts find each other, also with a Base UI part between them |
| 5 | Existing suites | The accessible names, ids, focus, keyboard, selector, contrast and forced color checks pass on the new examples, none removed or weakened |
| 6 | One source | The bytes are equal in the folder, the packed CLI, a project and MCP, and the studio's previews render the modules of that folder. Until h, the TSX tab equals `showcases.json`, and a test says so |
| 7 | `add` | One test per cell of the table in [`add`](#add), each also with `--dry-run`, and through MCP without overwriting; the line "Goes well with"; the exports that `--overwrite` takes away, named with and without `--dry-run`. Each family added **alone** to an empty project, also with its own `--components` folder, writes exactly its closure, `cx.ts` included, and no file of a family that only goes well with it. What the output says of a kept file is what was compared; [changing a shared file](#changing-a-shared-file) works: for `add cx` one test per cell of its table, each also with `--dry-run`, with a `--components` folder, a link that leads outside and a held lock; components, examples and `include` are the same afterwards; the warning is printed |
| 8 | Migration | One test per row of the table above that has a command, starting from the real texts of 0.3.0 and 0.5.1 kept as fixtures |
| 9 | Safety | Link, junction, collision, lock and interrupted-write tests also cover dependency and example files, on Linux and Windows |
| 10 | Compatibility | Fixtures of codes and configs, and the defaults, are unchanged; the published CLI has no dependencies; `prepublish-cli.mjs` refuses while a family has no component |
| 11 | Docs of the CLI | [cli/README.md](../../cli/README.md), [token-studio.md](../token-studio.md) and [licensing.md](../licensing.md) say what the release does; an independent reviewer follows them in an empty project |
| 12 | Consumers | The **packed** CLI installs all 52 into Vite and Next.js, each with plain CSS and Tailwind v4. A page per family, written against the installed API, passes its own children, handler and `className`. `next build` and `vite build` with strict TypeScript, no console error, no hydration error. In Next.js, a server page uses families with and without `"use client"` |
| 13 | Behavior there, in Chromium | Controlled and uncontrolled values of every family with a value; the keys of every interactive family, from the same table as the browser smoke; a ref on every root; disabled, read-only and invalid where the matrix has them; popups at the side and distance asked for, and in a `container` with its own mode; light and dark |
| 14 | Same look there | With `--examples` from the packed CLI: background, text color, height, radius and padding of Button, Input, Select popup, Dialog and Tabs equal the studio's |
| 15 | Platforms | The packed CLI on Node.js 20, 22 and 24, Linux and Windows. React 18 on Vite, plain CSS |
| 16 | Site, after 0.6.0 is published | Text, copy and download of the TSX tab equal what `npx bambiui@0.6.0 add <family> --examples` writes, for all 52; no page speaks of copied examples as the way in; an independent reviewer follows `/docs` in an empty project with the published CLI |

An example from the repository, or one that only renders, proves nothing for 12 and 13. The pilot ([#65](https://github.com/1felek/bambiui/issues/65)) asks people to build something of their own with the installed components.

## Work packages

Each is one reviewable pull request with the docs of what it changes. Size is relative: S, M or L.

| | Work | Size | After | Shared files |
| --- | --- | --- | --- | --- |
| **a** | Source layout: `components/`, examples moved with `git mv`, `cx.ts`, `sources.ts`, `showcases.json` for both builds, license texts, tests 1 to 4 as a harness; `button`, `input`, `field` | M | Sprint 7 | `examples/*`, `examples.ts`, `app/studio/page.tsx`, `landing.tsx`, `build-cli.mjs`, `eslint.config.mjs`, test paths |
| **b** | CLI and MCP: closure, the table of `add`, `--examples`, hashes, tests 6 to 9; the check in `prepublish-cli.mjs`; the license line for `sources.ts` | L | a | `cli/run.ts`, `cli/mcp.ts`, `cli/index.ts`, `cli/*.test.mjs`, `build-cli.mjs`, `prepublish-cli.mjs` with its test, `docs/licensing.md` |
| **c1** | What d, e and f build on or show: `dialog`, `menu`, `checkbox`, `kbd`, `spinner`, `native-select`, `tooltip` | M | a | `examples/`, one file per family |
| **c2** | `select`, `combobox`, `tabs`, `table` | L | c1 | As c1 |
| **d** | 14 forms and actions: `button-group`, `toggle`, `toggle-group`, `toolbar`, `fieldset`, `form`, `number-field`, `otp-field`, `checkbox-group`, `radio-group`, `switch`, `slider`, `textarea`, `input-group` | L | c1 | As c1 |
| **e** | 9 popups: `autocomplete`, `context-menu`, `menubar`, `alert-dialog`, `drawer`, `popover`, `preview-card`, `navigation-menu`, `toast` | L | c1 | As c1 |
| **f** | 15 for display and navigation: `accordion`, `collapsible`, `avatar`, `progress`, `meter`, `scroll-area`, `separator`, `card`, `item`, `badge`, `alert`, `empty`, `skeleton`, `breadcrumb`, `pagination` | L | c1 | As c1 |
| **g** | What ships with the CLI: `cli/README.md`, token-studio.md, a check of licensing.md against the bundle; acceptance 1 to 11 on one commit | S | b, c2, d, e, f | `cli/README.md`, `docs/` |
| **h** | The site: TSX tab, `/docs`, landing copy, root README; acceptance 16 | M | 0.6.0 is published and verified | `export-view.tsx`, `app/studio/page.tsx`, `store.ts`, `docs.tsx`, `landing.tsx`, `product-copy.ts` |

- **c2, d, e and f can run at the same time**: they touch different files, and a script over all 52 examples found none that shows a family of another of the four. c2 waits for c1 only because Table shows a Checkbox and a Menu. b runs beside c1.
- Between a and b, `add` copies the showcases as today, also of families that have a component. Between b and g, main has families with and without a component: `add` names the ones that are not ready and refuses them, and `prepublish-cli.mjs` has a check, added in b, that refuses to publish while there is one. It is not a test, since main's tests have to pass meanwhile. The rest of that script does not change: it runs the tests and the build, and neither needs the site to be switched.
- **The site offers components only after the CLI that installs them is published**, as [Version skew](contract.md#commitments) asks, and main can be deployed at every step.
  - a stores the showcases of the commit before it as one file, `app/token-studio/showcases.json`; not in `fixtures/`, whose files never reach the CLI or the site. Test 3 needs them anyway, to compare with. Until b, `build-cli.mjs` puts that file into the CLI, so `add` and the MCP tools answer as today. Until h, the TSX tab, its copy, its download and the list of variants read it; the previews render the new source, whose markup is the same but for the differences test 3 lists.
  - So the tab offers what it offers now: showcases that need only Base UI. They are not the exact 0.5.1 texts. 17 of them have the corrections made since, such as missing names, and going back would hand out known defects.
  - b changes the CLI and the MCP server, but not `/docs`, though [the studio docs](../token-studio.md) ask for that in the same pull request: the page describes the published CLI. All that names what `add` gives moves in h: the tab's hint, the export page's steps, `/docs` (steps 4 and 5, the agent part, the manual part), the landing page's list, `product-copy.ts` with the social previews, and the root README. The agent's own instructions come from the installed CLI and are always right.
  - h is written and reviewed before the release, and merged after the owner has published 0.6.0 and someone else has [verified the published package](acceptance.md#release-gate-for-060). It deletes `showcases.json`.
  - A defect in a showcase meanwhile is fixed in both places in one pull request, the new example and its text in `showcases.json`. Test 3 fails if one is forgotten and the markup differs.
- A fix for the site goes to main as usual. A fix for CLI 0.5 starts from the tag `v0.5.1`; CI runs only for main, so the release's checks are run by hand for it.
- `cli/run.ts` is shared with [#59](https://github.com/1felek/bambiui/issues/59) (versions, line endings, printed steps). #59 may be built beside #110 once it is authorized. **Merge order:** #59 first if it is ready before b starts, which is simpler, because b needs its comparison without line endings. Otherwise b first, which then brings that comparison. Never are both open on this file without one of them named as second in its pull request; the second rebases and runs the tests of both. #59 is accepted after g, on a tree with the components, since it speaks about what `add` installs. `cli/mcp.ts` is shared with Sprint 9.
- Order for the MVP: #110 packages a to g accepted → #59 accepted → #60, consumer acceptance → independent acceptance of the 0.6.0 release → the owner publishes 0.6.0 → independent check of the published package → h → #110 accepted and closed → #65 → 0.7.0. #110 is an umbrella that stays open and blocks the release until then; the 0.6.0 gate needs a to g accepted, not #110 closed. The graph is in [roadmap.md](roadmap.md#dependencies).

## Risks

| Risk | Answer |
| --- | --- |
| Moving 52 files collides with other branches | a starts after the last Sprint 7 merge, and nothing else touches the examples until it lands |
| A wrapper changes behavior unnoticed | Tests 3 and 4 before each family is accepted; the keyboard table afterwards |
| Base UI changes a type or part in a later 1.x | The files are in the user's project and fail in their type check, not silently. `positioner` and `portal` keep Base UI's names |
| Users edit a component and want the next version too | Version control. A three-way merge is out of scope |
| The check for exports misreads a user's file | It only decides between keeping and refusing, never replaces. TypeScript has the last word |
| `render={<Button />}` on many triggers is long | It is Base UI's own pattern, and the examples show it |
| The studio page and the bundle grow, because both hold two texts per family | The seven components are 19 KB of text together. h records the size of the page and the bundle: `/studio` with its scripts and styles went from 1,892,886 to 1,995,352 bytes (505,627 to 524,446 with gzip). The CLI's bundle, which h does not change, is 477,910 bytes (103,497 with gzip) as published in 0.6.0, against 328,021 (69,766) in 0.5.1 |

## Rejected

- **A second branch until 0.6.0**, instead of the stored showcases. If the site is built from it, it needs new hosting, ruleset and CI settings, and every fix twice. If #110 is built on it, it ends in one huge merge.
- **A runtime package.** Not user-owned; excluded by the contract.
- **A factory** such as `part(Base.Title, "bui-dialog-title")`. Shorter for us, but the user gets a small framework to learn before the first edit.
- **`cx` inside every file.** Saves one file and repeats it about fifty times. With one file, a project can change how classes merge in one place.
- **React 19 only**, with `ref` as a prop. Shorter source, but breaks a supported version.
- **All popup parts by hand**, as in Base UI. Six more lines at every use, always the same.
- **Every positioner prop on the popup.** A dozen names to keep in step with Base UI, for rare use.
- **`TableRow`, `TableCell`.** They would add nothing to `tr` and `td`.
- **`iconOnly` on `Button`.** The CSS has no rule for it outside a group, and a new look is out of scope.
- **`add` installing everything in `needs`.** `add card` would write Button, Field and Input unasked. **A list of required families in the catalog** would have to be kept right by hand.
- **A ref type of `HTMLButtonElement` on `Button`.** It is not Base UI's type, and refuses the ref of a `div` given with `render`. See [Refs](component-api-proposals.md#refs).
- **Installing examples by default, or asking.** The user wants a component.
- **A lock file or hashes in `bambiui.json`.** Comparing texts is enough.
- **`bambiui migrate`.** See above: there is nothing mechanical to do.
- **New names for the files** (`button.ui.tsx`), to avoid old showcases. A permanent cost for a one-time problem.

## Decisions

**Approved by the owner on 2026-12-27.** They are product and architecture decisions, not evidence that anything is built.

| # | Decision | Why, and what it costs |
| --- | --- | --- |
| 1 | "No wrapper API" is replaced by a thin, reusable source layer over Base UI that the user owns. No bambiui runtime package | It is the point of #110 |
| 2 | Flat exports: `DialogPopup`, not `Dialog.Popup` | The other form fails in server components |
| 3 | React 18 and 19 stay supported | As promised. It costs `forwardRef` |
| 4 | The default look has no name: leave `variant` out | A name would give two ways to say the same |
| 5 | Examples are shipped, on request with `--examples` | Apps that import a showcase can keep it, and the look can be tested outside the studio |
| 6 | An existing showcase file is never replaced silently, an unedited one included | An app may import it |
| 7 | MIT covers the new folder `app/token-studio/components/` with its shared helpers, `cx.ts` included | The same grant as for what the CLI gives users today. **In force only when the license texts change**, in package a, which creates the folder: [licensing.md](../licensing.md) and point 4 of [LICENSE](../../LICENSE). `sources.ts` gets its line there in package b, which bundles it into the CLI. `cli/LICENSE` and the historical grants stay as they are |
| 8 | The first line of the 0.6.0 release notes says that `add` changes in a breaking way | The same command installs something else |
| 9 | The site switches to components only after 0.6.0 has been published **and independently verified**, with package h | For a while the published CLI offers more than the site shows, and `add` does not do what `/docs` says. h is ready before, so this can be short |

**Also approved by the owner on 2026-12-27**, found while planning the work and not among the nine:

- **A. React 18 in the tests** runs in an environment of its own: [below](#react-18-in-the-tests).
- **B. `add cx`** updates the shared helper on purpose: [changing a shared file](#changing-a-shared-file). Package b builds it.

### React 18 in the tests

Lines 2 and 4 of the acceptance need React 18 and its types, and the repository has only 19, which stays the primary version.

- React 18 is never in the root `package.json` or `pnpm-lock.yaml`. `scripts/react-18/` pins React, React DOM and their types, with a lock file for everything they bring. It is copied to a temporary folder and installed there with `npm ci`: [the commands](../token-studio.md#reusable-components).
- `components.test.mjs` takes that folder in `BAMBIUI_REACT` and is otherwise the same test. Everything in the bundle and in the type check, Base UI included, then uses the React of that folder.
- The first test fails unless the React and React DOM that run are the pinned versions, the bundle holds one copy of each, from that folder, and its types have the pinned versions. The type test fails when types of another React were read. So React 19 from the repository's `node_modules` cannot be used unnoticed.
- In CI it is the job `React 18`, apart from the browser step with its limit of 60 seconds. It runs on every pull request and on `main`, for every family with a component, through `scripts/react-18/run.mjs`. That script stops when `BAMBIUI_REACT` is missing, empty or leads to other versions than the lock file's, checks the server renderer and the scheduler too, and fails when a test loads another React in Node.js or is skipped, or when a test file or a family has no passed test. It is a required check.
- The other tests stay with React 19: `studio.test.mjs`, the static check and the browser smoke are about our site, which runs on 19, and `core.test.mjs` renders only a Base UI slider.
- The 9 packages of the lock file, checked on 2026-12-28 with npm 11.19.1: all MIT, no known advisory (`npm audit`), no install script, an integrity hash for each, and registry signatures that verify. Two clean installs gave the same files. CI does not repeat the audit. Check again when a pin changes.
- **React 18** passes for all 52 families since package g, accepted with it on 2026-12-29.

## Evidence

Tried on 2026-12-27 in a folder outside the repository, with [the code of the seven families](component-api-proposals.md), macOS, Chrome headless:

- **Types:** the seven families, their examples and the usage snippets compile with the types of React 19 and of React 18. Wrong values were rejected as intended.
- **Markup:** all 58 showcases of the seven families, rendered old and new in jsdom, 23 of them again with a popup opened by a click: 80 of 81 snapshots are the same. The other one is `Table`, `Loading`: its box now has a name and is a focus stop. Drawer, added later for its `data-side`, is the same in all 10 of its snapshots. The same results on React 18.3.1 and 19.2.8.
- **Next.js 16.5.3:** a server page with Dialog, Select, Tabs, Table, Badge and Textarea was built and prerendered; the namespace form failed.
- **Keys in Chrome:** button, dialog, select, tabs, combobox and a submenu, by real key events, with controlled values, refs, a class function, a portal container and the distance of an arrow.
- **Closure and exports:** a prototype gave the file lists above, and found that an old `button.tsx` has no `Button` and an edited new one has.
- **npm:** four packages, downloaded and read, not run.

- **One rule for `add`:** Menubar, Button group's and Input group's borrowed parts compile and render from their own files alone.
- **Confirm in an alert dialog**, jsdom, React 18.3.1 and 19.2.8: it closes at once, and stays open when `onClick` calls `event.preventBaseUIHandler()`.

**Package a**, 2026-12-27: Button, Input and Field in the repository pass lines 1 to 4 with React 19.2.8 in CI, and with 18.3.1 once by hand.

**Package c1**, 2026-12-28: Dialog, Menu, Checkbox, Kbd, Spinner, Native select and Tooltip pass the same lines, together with the three before, with React 19.2.8 in CI. With 18.3.1 they pass by hand, and in the `React 18` job.

- **Server and client:** each file was rendered with the React for server components of Next.js 16.5.3. Eight need `"use client"`, Kbd and Spinner do not, and a server page is sent their markup and no code. `useRender` works there.
- **Next.js 16.5.3, production build**, strict TypeScript: a server page with all ten families, and a client part with a controlled Dialog that has a Menu in it. In Chromium by real keys: focus in and back, a close that the app refuses, `event.preventBaseUIHandler()`, a submenu, a long dialog that scrolls, a menu in a container with its own mode. No console or hydration error. On a page with only Kbd and Spinner no script has a class of theirs.
- **Differences to the stored markup** are in the matrix, under tooltip, native-select and spinner.

**Package c2**, 2026-12-28: Select, Combobox, Tabs and Table pass the same lines with React 19.2.8, and with 18.3.1 by hand.

- **Next.js 16.5.3, production build**, strict TypeScript, files from the built CLI: a server page with a Table, and a client part with all four. In Chromium by real keys and pointer: choosing, typing and a refused change in a Select, a list on top of its trigger; objects as values, filter, chips and a search inside a popup, in a container with its own mode; tabs with a disabled one and a canceled change; sorting, details, a row menu and scrolling by key in a Table. No console or hydration error.
- **Look:** 278 pictures of the four studio pages before and after, light and dark, with focus, hover, press and open popups. No difference beyond what two runs of the same build have.
- **`add table`** does not ask for TanStack Table, `add table --examples` does.
- **Differences to the stored markup** are in the matrix, under table.

**Package d**, 2026-12-28: Button group, Toggle, Toggle group, Toolbar, Fieldset, Form, Number field, OTP field, Checkbox group, Radio group, Switch, Slider, Textarea and Input group pass lines 1 to 4 with React 19.2.8, and with 18.3.1.

- **Next.js 16.5.3, production build**, strict TypeScript: a server page with Button group, Input group, Fieldset, Switch, Textarea and Slider, and a client part with one form of eight fields. In Chromium by real keys and pointer: the toolbar's one Tab stop, its toggles and menu, the first wrong field gets focus, the values arrive with their types, a server's error stands at its field until it changes, and the switch's thumb turns with `dir`. No console or hydration error.
- **`reset()` in that build**, by `form.reset()`, `type="reset"` and `<form action>`, with the app holding the value and not: Switch, Radio group and Checkbox group show the last choice and send the first; Number field, OTP field and Slider keep both; Textarea resets, unless the app holds its value. Base UI's own parts did the same in jsdom, and a test keeps the comparison: [#126](https://github.com/1felek/bambiui/issues/126).
- **Differences to the stored markup** are in the matrix, under checkbox-group and textarea.

**Package e**, 2026-12-28: Autocomplete, Context menu, Menubar, Alert dialog, Drawer, Popover, Preview card, Navigation menu and Toast pass the same lines, with React 19.2.8 and 18.3.1.

- **Server and client:** all nine need `"use client"`. A server page can use each of them, also with parts such as `ContextMenuItem` that come from `./menu`.
- **Next.js 16.5.3, production build**, strict TypeScript: a server page with all nine, and a client part. In Chromium by real keys, mouse and touch: a form with an Autocomplete, right click and long press, arrows between open menus, an Alert dialog whose request fails and then succeeds, a Drawer on each edge closed by a swipe, one Popover for three buttons, a Preview card by hover and by focus, Tab through an open Navigation menu, a Toast by F6, by its action and by a swipe. Focus returns to the trigger of each popup, and to the app after the last toast. No console or hydration error.
- **Installed alone**, each brings only what it imports: Context menu and Menubar bring `menu.tsx`, Alert dialog `button.tsx`, the others only `cx.ts`.
- **Looks:** in the studio, at rest and open, and hovered and pressed where the look has that, light and dark, the pictures have the same bytes as before.
- **Difference to the stored markup** is in the matrix, under toast.

**Package f**, 2026-12-28: Accordion, Collapsible, Avatar, Progress, Meter, Scroll area, Separator, Card, Item, Badge, Alert, Empty, Skeleton, Breadcrumb and Pagination pass the same lines, with React 19.2.8 and 18.3.1.

- **Server and client:** the first seven need `"use client"`. The other eight do not, and a server page is sent their markup and no code, also with a router's link in `render`.
- **Next.js 16.5.3, production build**, strict TypeScript, installed with the built CLI: a server page with all fifteen, `next/link` and `next/image` in `render`, and a client part with a controlled Accordion, Scroll areas and a Pagination of buttons. In Chromium by real keys and pointer: headings by Tab, Enter and Space, a change that the app refuses, a scroll area that is a Tab stop only when it scrolls, links that go to the next page without loading the document anew, a disabled step that Tab passes, and the breadcrumb's menu. Collapsible, Skeleton and Progress do not move with reduced motion. No console or hydration error.
- **Installed alone** with and without `--examples`, in the default and in another folder: each of the fifteen brings only `cx.ts`; the examples of six bring other families.
- **Differences to the stored markup** are in the matrix, under badge, skeleton and pagination.

**Package g**, 2026-12-28: what lines 1 to 11 had no test for has one now.

- **Tests:** the exports, imports and `"use client"` against the matrix itself; the details, `cancel()` and `preventBaseUIHandler()` for the 28 families with a change of Base UI; each part inside Base UI's own parts; the bytes that MCP gives for all 52; whole projects of 0.3.0, 0.4.0, 0.5.0 and 0.5.1; the files in the CLI's bundle.
- **README:** its examples in a project made by the packed CLI, in Chromium by real keys and pointer: choosing in a Select in a Dialog, a required field and a server's error, a save that fails and then works, the focus after it, both choices of a multiple native select. No console error.
- **A limit of Base UI 1.8.0:** `cancel()` does not hold the text of an Autocomplete whose value the app does not hold. It is in the README and the matrix.

**Consumer gate**, 2026-12-29, lines 12 to 15: in CI since #60, with `scripts/consumers`, [described here](../token-studio.md#consumer-projects).

- **Projects:** Vite 8.4.6 and Next.js 16.5.3 with plain CSS and Tailwind 4, React 19.3.1 and Base UI 1.10.0; Vite with React 18.3.1, Base UI 1.8.0 and plain CSS. A page per family, and in Next.js a server page with ten families, six of them without `"use client"`.
- **Look:** 204 elements of the five components, at rest and in open popups, in light and dark, have the studio's values in each project.
- **What the checks see** was tried with planted mistakes, one per family: a lost ref, a class or a handler that is dropped, the side, distance or container of a popup ignored, an invalid, read-only, disabled or pressed look that is gone, no dark color, a console error, a changed padding, and in Next.js a text and an attribute that the server writes differently. The reviewer added more: `disabled`, `readOnly` or a default that a component ignores, and an unknown prop on a popup. Each is reported.
- **Not covered:** Safari, Firefox and screen readers, and the look on Windows and macOS in CI. The line of a Separator has the same color in light and dark in the design used here, so its two modes are not told apart.

Not checked in the trial of 2026-12-27: the other 45 families beyond the parts used here, Vite and Tailwind, screen readers, Safari, Firefox, Windows, and the look of anything. The markup comparison does not see focus order or timing.
