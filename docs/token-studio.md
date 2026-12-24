# Token studio

The landing page (`/`) and the token studio (`/studio`) live in `app/token-studio/`. One foundation (`bambiui.foundation` v1, see [foundation engine](foundation-engine.md)) feeds the tokens of 37 Base UI families and of 15 basics Base UI does not have, such as Card, Badge and Table.

## Parts

- `catalog.ts`: every component with its tokens and the CSS that reads them. `core.ts`: the design document, validation and output. Neither uses the DOM or React, so the CLI can run the same files.
- `examples/*.tsx`: the variants of each component. The studio renders these files and shows the same text as the TSX output, read at build time. `examples.ts` registers them.
- `store.ts`: the design, undo history and view, saved in this browser under `bambiui.token-studio.v1`. It never reads or writes the legacy records or the `/workspace` document.
- `property-panel.tsx`, `preview.tsx`, `popups.tsx`, `export-view.tsx`, `landing.tsx`: the interface. The panel is derived from the catalog; there is no editor per component.
- `preview.css` undoes Tailwind's reset inside previews, so examples look as they do in a project without Tailwind.

To add a component: one entry and its group in `catalog.ts`, one file in `examples/` with a `Default` export, one line in `examples.ts`. One that is not in Base UI also sets `docs` to a page about it, or to `null`; without it the studio links to a Base UI page of the same name.

## Output

Components are styled by `bui-*` classes and `--bui-*` variables. `data-bui-mode="dark"` switches a page, or one part of it. Popups are portaled to `<body>` and take its mode, so inside a part with its own mode their `Portal` needs a `container` in that part. The studio does this for its side-by-side previews by giving `<body>` the mode of the preview in use. A component token points at a foundation token (`color.primary`, `spacing.md`) or holds its own value.

- `bambiui.css` (tokens and styles), `tokens.css`, `tailwind.css` (Tailwind v4 theme), `tokens.json` (W3C Design Tokens), and TSX per component.
- `bambiui.json`: `{ format: "bambiui.design", version: 1, foundation, components, include }`. `components` holds changed tokens only.
- Design code: `bui1_` and base64url JSON of what differs from the defaults. `decode` in `core.ts` reads both and treats them as untrusted input.

## CLI

`cli/` turns a design code or `bambiui.json` into files in a project; see its [README](../cli/README.md). `pnpm build:cli` bundles it with the catalog and every example into `cli/dist/bambiui.mjs`, so one release always matches one catalog. It adds an `output` object with paths to `bambiui.json`, which the studio ignores.

It is a new program under the existing npm name `bambiui` (last published: 0.2.1) and shares nothing with the retired CLI. The npm package is MIT licensed; [licensing](licensing.md#bambiui-cli-03-and-later) has the exact scope.

To release: set the version in `cli/package.json`, merge, then run `npm publish` in `cli/` on `main` after `pnpm install`. It builds the bundle first. Only the owner publishes. The Export screen's note about the CLI follows the first release, because until then `npx bambiui` runs 0.2.1.

## Components Base UI does not have

The `Beyond Base UI` group uses native markup with the same token and class conventions, plus a headless package where behavior is needed. Table uses `@tanstack/react-table` for its interactive variants; the plain ones need no package. The list follows [shadcn/ui](https://ui.shadcn.com/docs/components), checked on 2026-12-25:

- Card, Item, Badge, Kbd, Alert, Empty, Skeleton, Spinner, Breadcrumb, Pagination, Button group, Input group, Textarea and Native select. None needs a package beyond `@base-ui/react`.
- They reuse other families through `needs` where they can: Textarea, Native select and Input group take their look from the Input tokens, and Button group from Button.
- Sizes, variants and tones are attributes (`data-size`, `data-variant`, `data-tone`), like the variants of Button. Tones read the foundation's role colors.
- Under `prefers-reduced-motion`, Skeleton and Spinner stand still, so a Spinner needs text that says what is happening. Alerts have no role unless they appear later; the examples show both.

Not built, because each needs a package the owner has to approve first: Calendar and Date picker (`react-day-picker`, `date-fns`), Carousel (`embla-carousel-react`), Chart (`recharts`), Command (`cmdk`), Resizable (`react-resizable-panels`), highlighted Code block (`shiki`). Sidebar needs no package but is a large behavior of its own.

A design code names its components only when some are left out. CLI 0.3.0 does not know the 14 added after it, so it refuses a partial list or a changed token that names one of them, and any new `bambiui.json`. A code with everything included and no change to the new components works there, without their CSS. The next CLI release removes this limit.

## Earlier screens

The metadata-driven workspace moved from `/studio` to `/workspace`, and the earlier landing page with its color demo and roadmap board moved from `/` to `/roadmap`. Their code and saved browser data are unchanged.

## Checks

`cli/cli.test.mjs` builds the CLI, runs it in throwaway projects, and typechecks and bundles all examples there. `core.test.mjs` covers the catalog, CSS variables, contrast pairs and the design code. `studio.test.mjs` runs both pages in jsdom, including every variant in light and dark. Neither looks at appearance; no browser smoke covers these two pages yet. The site-wide social image and description still carry the earlier product copy.
