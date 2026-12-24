<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Active product scope

- Product name: `bambiui` (lowercase).
- Owner decision 2026-12-24: `app/token-studio/` ([docs](docs/token-studio.md)) is the landing page and `/studio`, may include components Base UI lacks, and has a CLI in `cli/` (not published; publishing needs the owner). It overrides conflicting scope rules below; the metadata-driven workspace stays at `/workspace`.
- Read `docs/product-contract.md`, `docs/roadmap.md` and the assigned issue before edits. These supersede legacy component/CLI/System-first implementation directives for new product work; existing code may still rely on them until retirement.
- The MVP targets only `@base-ui/react@1.8.0` and all 37 eligible stable visual families. No public library selector. Keep the pinned Radix Primitives inventory and three internal regression specimens; #17 is post-MVP and requires separate owner authorization. Read pinned-version official documentation for any relevant primitive and use documented native APIs, parts, states and selectors. `docs/base-ui.md` is a version-sensitive reference, not a mandate to use legacy styling or wrappers.
- No new bambiui-owned public component API, CLI, active registry or page builder. Internal Studio UI is not a distributed library. No unsupported universal prop API.
- Follow `docs/metadata-driven-architecture.md`: keep the typed style engine, catalog pipeline and native specimen host generic across libraries. New components enter through metadata, native composition and necessary structural CSS; do not fork inspector/matrix/export per component. Maintain explicit coverage and exclusions; generated metadata is a candidate until verified against pinned types/docs.
- Keep foundations independent of adapters, adapter styles explicit and preview/export on one resolver. Preserve native accessibility, scope including portals, and independent temporary playground state.
- Do not clear browser data, silently discard legacy records, unpublish old packages or revoke existing license grants. Follow #2 inventory for data preservation and the #3 decision to retire all legacy CLI and registry assets without compatibility serving.
- Only expose fields consumed by rendered styles/export; test inheritance, reset, round-trip, state/part scope and focus behavior. Keep contrast claims bounded to tested pairs.
- One issue per scoped PR; record exact head SHA, test commands/results, unresolved blockers and independent review. Agent A is the sole active implementation owner, one issue at a time; GitHub Codex provides independent review, and the coordinator owns merges and integration. Do not start dependent work before merged prerequisite verification. No automatic publish/deploy.
- Preserve unrelated changes; use Conventional Commits (lowercase imperative). Update active docs when behavior changes; historical evidence must not be rewritten as current results.
