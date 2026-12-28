<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Working on bambiui

- Product name: `bambiui` (lowercase). The site and the CLI are in English.
- Read [docs/token-studio.md](docs/token-studio.md) before edits. Everything is in `app/token-studio/` and `cli/`; both run the same catalog, so the CSS the CLI writes is the CSS the studio shows.
- `@base-ui/react` is pinned to 1.8.0. Read that version's documentation and types for any primitive, and use its own parts, states and selectors.
- Components are a thin, reusable source layer over Base UI that the user owns: [docs/mvp/component-api.md](docs/mvp/component-api.md), approved in #110 on 2026-12-27. No bambiui runtime package, no wrapper framework, no second implementation, and only the exports of [its matrix](docs/mvp/component-api-matrix.md). **All 52 families have one**, in `components/`; their showcases in `components/examples/` use it. `add` and the MCP tools install `components/`; the TSX tab gives the texts in `showcases.json` until package h. This is the development CLI; the published one, 0.5.1, still copies showcases. Build the layer only in its work packages.
- A component is one entry in `catalog.ts`, one file in `components/examples/`, its text in `showcases.json` and one line in `examples.ts`; with its work package also one file in `components/`. Change a showcase in both places. It also defines its contrast pairs in `catalog.ts`, and its markup in `contrast.test.mjs`. Do not add an editor per component. Components Base UI lacks go in the `Beyond Base UI` group.
- `bui1_` codes and `bambiui.json` files are already in people's projects. Keep old ones loading: add a migration in `normalize` when a component or token is renamed, and treat both as untrusted input.
- Keep `/examples/page-editor`: it lets people download what earlier versions saved in their browser. Never clear browser data.
- Only the owner publishes the CLI. Do not unpublish old packages or revoke license grants.
- Use Conventional Commits (lowercase imperative). Update the docs when behavior changes.

## Agent delivery

Follow [docs/agent-workflow.md](docs/agent-workflow.md) for task selection, validation evidence, review and handoff. Keep the existing product and release constraints above.
