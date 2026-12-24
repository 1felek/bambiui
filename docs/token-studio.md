# Token studio

The landing page (`/`), the token studio (`/studio`) and a short getting started page (`/docs`) live in `app/token-studio/`. One foundation (`bambiui.foundation` v1, see [foundation engine](foundation-engine.md)) feeds the tokens of 37 Base UI families and one component Base UI does not have, a Table.

## Parts

- `catalog.ts`: every component with its tokens and the CSS that reads them. `core.ts`: the design document, validation and output. Neither uses the DOM or React, so the CLI can run the same files.
- `examples/*.tsx`: the variants of each component. The studio renders these files and shows the same text as the TSX output, read at build time. `examples.ts` registers them.
- `store.ts`: the design, undo history and view, saved in this browser under `bambiui.token-studio.v1`. It never reads or writes the legacy records or the `/workspace` document.
- `property-panel.tsx`, `preview.tsx`, `popups.tsx`, `export-view.tsx`, `landing.tsx`, `docs.tsx`: the interface. `site-nav.tsx` is the header and footer the landing page and docs share. The panel is derived from the catalog; there is no editor per component.
- `preview.css` undoes Tailwind's reset inside previews, so examples look as they do in a project without Tailwind.

To add a component: one entry and its group in `catalog.ts`, one file in `examples/` with a `Default` export, one line in `examples.ts`.

## Output

Components are styled by `bui-*` classes and `--bui-*` variables. `data-bui-mode="dark"` switches a page, or one part of it. Popups are portaled to `<body>` and take its mode, so inside a part with its own mode their `Portal` needs a `container` in that part. The studio does this for its side-by-side previews by giving `<body>` the mode of the preview in use. A component token points at a foundation token (`color.primary`, `spacing.md`) or holds its own value.

- `bambiui.css` (tokens and styles), `tokens.css`, `tailwind.css` (Tailwind v4 theme), `tokens.json` (W3C Design Tokens), and TSX per component.
- `bambiui.json`: `{ format: "bambiui.design", version: 1, foundation, components, include }`. `components` holds changed tokens only.
- Design code: `bui1_` and base64url JSON of what differs from the defaults. `decode` in `core.ts` reads both and treats them as untrusted input.

## CLI

`cli/` turns a design code or `bambiui.json` into files in a project; see its [README](../cli/README.md). `pnpm build:cli` bundles it with the catalog and every example into `cli/dist/bambiui.mjs`, so one release always matches one catalog. It adds an `output` object with paths to `bambiui.json`, which the studio ignores.

It is a new program under the existing npm name `bambiui` and shares nothing with the retired CLI. The npm package is MIT licensed; [licensing](licensing.md#bambiui-cli-03-and-later) has the exact scope.

To release: set the version in `cli/package.json`, merge, then run `npm publish` in `cli/` on `main` after `pnpm install`. It builds the bundle first. Only the owner publishes. `docs.tsx` describes what the CLI does, so change it in the same PR as the commands or their output. Its commands carry the design saved in the reader's browser.

## Components Base UI does not have

The `Beyond Base UI` group uses native markup with the same token and class conventions, plus a headless package where behavior is needed. Table uses `@tanstack/react-table` for its interactive variants; the plain ones need no package.

## Earlier screens

The metadata-driven workspace moved from `/studio` to `/workspace`, and the earlier landing page with its color demo and roadmap board moved from `/` to `/roadmap`. Their code and saved browser data are unchanged.

## Checks

`cli/cli.test.mjs` builds the CLI, runs it in throwaway projects, and typechecks and bundles all examples there. `core.test.mjs` covers the catalog, CSS variables, contrast pairs and the design code. `studio.test.mjs` runs all three pages in jsdom, including every variant in light and dark. Neither looks at appearance; no browser smoke covers these pages yet. The site-wide social image and description still carry the earlier product copy.
