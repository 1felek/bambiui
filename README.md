# bambiui

Design systems for Base UI: pick a starting point, tune it on live examples, and take the CSS and React examples to your project.

Open `/` for the landing page and `/studio` for the [token studio](docs/token-studio.md): change the design tokens of all 37 Base UI families, and of basics Base UI lacks such as Card, Badge and Table, on live examples, then export CSS, Tailwind v4, JSON or W3C design tokens with TSX examples. The [CLI](cli/README.md) adds this output to a project; it is MIT licensed, and 0.3.0 is the first release to come from it.

The rest of this file describes the earlier metadata-driven workspace and its rules. It moved from `/studio` to `/workspace`, and its landing page to `/roadmap`.

Open `/workspace` to edit a shared Color, Spacing, Shape and Typography foundation, try it on native Base UI components in Light and Dark, and import or download workspace JSON. Designs are saved locally in the browser; undo and redo are session-only. See the [workspace contract](docs/workspace-contract.md) for the storage and recovery rules.

The MVP targets all 37 eligible families of `@base-ui/react@1.8.0` only. Four native previews are available (Switch, Accordion, Dialog and Radio Group); the other 33 are discovered-only, and none is fully accepted. The [anatomy matrix and style inspector](docs/style-inspector.md) customize supported parts and states on those four specimens. The [native playground](docs/native-playground.md) offers temporary, specimen-specific props for those same families. [Standalone exports](docs/export-contract.md) include foundation CSS/JSON and scoped component CSS with native TSX examples for those four families. The internal Radix regression fixtures are not a product surface.

## Transitional Studio (#4)

Open `/colors`, `/typography`, or `/spacing` (which includes shape). Foundation edits are browser-only and in memory; reloading discards them. There is no saved-System picker or typed legacy reader, native adapter, design import/export, or Studio persistence. The landing roadmap board keeps its separate browser-local suggestions; they are not GitHub issues and are not part of the recovery file.

Follow the legacy recovery link in Studio, or open `/pages` or `/examples/page-editor` on the original site origin and in the browser profile that holds the data. These are read-only recovery pages, not editors. The explicit download copies matching raw local storage records without parsing or changing them. It is not a restore or migration tool. See [recovery limits and exclusions](docs/studio-acceptance.md#raw-recovery-boundary) before relying on the download.

## Target workflow

1. Create Color, Spacing, Shape and Typography foundations.
2. Customize supported Base UI parts and states using native previews.
3. Copy or download design tokens, component CSS and native TSX examples.
4. Use Base UI directly in your React application.

The MVP will not include a public library selector.

No bambiui public component API, runtime package, CLI or active component registry in the target architecture. Page building, Figma integration and cloud collaboration are outside the initial scope.

## Metadata-driven implementation

The engines and metadata contracts remain library-independent even though the MVP is Base UI-only. The planned Studio derives editing and export capabilities from validated metadata; native compositions and necessary structural CSS remain library/component-specific. Switch, Accordion, Dialog and Base UI Radio Group are architecture probes, not the catalog limit. See the [architecture decision](docs/metadata-driven-architecture.md) and [current catalog coverage](docs/catalog-pipeline.md#what-is-inventoried).

## Project planning

- [Product contract](docs/product-contract.md)
- [Foundation engine and adapter handoff](docs/foundation-engine.md)
- [Native adapter and style engine contract](docs/native-adapter-contract.md)
- [Native catalog pipeline and coverage](docs/catalog-pipeline.md)
- [Generic native preview host](docs/native-preview-engine.md)
- [Sprint 2 acceptance candidate and Base UI Studio handoff](docs/sprint-2-acceptance.md)
- [Four-sprint roadmap](docs/roadmap.md)
- [Issue backlog](https://github.com/1felek/bambiui/issues)
- [Agent instructions](AGENTS.md)

The [legacy README and implementation baseline](https://github.com/1felek/bambiui/blob/5a1c45fbc1a85262f199000e6485c27bd553e281/README.md) describe the existing System-first application and historical acceptance results. Those results do not certify the transitional Studio or future adapters. See the [pinned historical references](docs/roadmap.md#documentation-lifecycle) and the [historical retirement plan](docs/legacy-retirement-execution-plan.md). See the [Sprint 1 acceptance record](docs/sprint-1-acceptance.md) for integrated checks and open gates; no human accessibility acceptance is claimed.

## Development during transition

Use **pnpm 10.32.1** (the `packageManager` version) with `pnpm-lock.yaml`. pnpm is the only supported package manager; do not generate a second lockfile. The reference environment is Node.js **24.22.3**; Node.js **22.18+** is needed for the unflagged TypeScript imports in the tests and tools. Install from the lockfile, then run:

```sh
pnpm install --frozen-lockfile
pnpm dev
pnpm build
pnpm lint
```

The site builds to `out/`, not a Next runtime server. Use `pnpm dev` for development, or serve the export with a static host configured for extensionless routes and actual 404s. Run `pnpm test:static`, `pnpm test:workspace`, `pnpm test:inspector`, `pnpm test:playground`, and `pnpm test:export` after a build. For the browser smoke commands, set `CHROME_PATH` to a Chrome/Chromium executable if not using the macOS default. See [CI and external hosting settings](docs/sprint-1-acceptance.md#package-manager-ci-and-host-settings). The old CLI, registry (including previously published release URLs), and component-source ZIP delivery are retired. Old CLI `init` and `add` operations are unsupported; published npm packages remain available without support.

## License and data

Previously distributed CLI and shared-source MIT grants remain valid. See the [repository scope notice](LICENSE), [licensing details](docs/licensing.md), [MIT license](licenses/legacy-distribution/LICENSE) and [distribution notice](licenses/legacy-distribution/NOTICE.md); public repository visibility is not a blanket MIT grant. Preserve user-created data and recovery during the migration. No automatic clearing of browser storage.
