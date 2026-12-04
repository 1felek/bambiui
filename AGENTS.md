<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Active product scope

- Product name: `bambiui` (lowercase).
- Read `docs/product-contract.md`, `docs/roadmap.md` and the assigned issue before edits. These supersede legacy component/CLI/System-first implementation directives for new product work; existing code may still rely on them until retirement.
- Initial targets: Base UI and Radix Primitives. Read pinned-version official documentation for the relevant primitive; use documented native APIs, parts, states and selectors. `docs/base-ui.md` remains a version-sensitive reference for existing Base UI code, not a mandate to use legacy styling or wrappers.
- No new bambiui-owned public component API, CLI, active registry or page builder. Internal Studio UI is not a distributed library. No unsupported universal prop API.
- Keep foundations independent of adapters, adapter styles explicit and preview/export on one resolver. Preserve native accessibility, scope including portals, and independent temporary playground state.
- Do not clear browser data, silently discard legacy records, unpublish old packages or revoke existing license grants. Follow #2 inventory for data preservation and the #3 decision to retire all legacy CLI and registry assets without compatibility serving.
- Only expose fields consumed by rendered styles/export; test inheritance, reset, round-trip, state/part scope and focus behavior. Keep contrast claims bounded to tested pairs.
- One issue per scoped PR; record exact head SHA, test commands/results, unresolved blockers and independent review. Avoid shared-file conflicts; coordinator owns integration. No automatic publish/deploy.
- Preserve unrelated changes; use Conventional Commits (lowercase imperative). Update active docs when behavior changes; historical evidence must not be rewritten as current results.
