# bambiui

A visual styling studio for headless React UI libraries.

**Product migration in progress.** This repository is transitioning from an owned component library with CLI/registry distribution to a styling studio for **Base UI and Radix Primitives**. The #4 transition keeps foundation editing and raw legacy recovery while retiring the owned component and page-authoring surfaces. The library-independent foundation engine (#6) and generic style engine and metadata contract (#7) are implemented. The catalog pipeline (#8) inventories both pinned libraries. An internal architecture preview (#9) exercises seven live native specimens; this does not imply complete catalog or editor support. The native-library workflow below is a target, not a shipped feature.

## Transitional Studio (#4)

Open `/colors`, `/typography`, or `/spacing` (which includes shape). Foundation edits are browser-only and in memory; reloading discards them. There is no saved-System picker or typed legacy reader, native adapter, design import/export, or Studio persistence. The landing roadmap board keeps its separate browser-local suggestions; they are not GitHub issues and are not part of the recovery file.

Follow the legacy recovery link in Studio, or open `/pages` or `/examples/page-editor` on the original site origin and in the browser profile that holds the data. These are read-only recovery pages, not editors. The explicit download copies matching raw local storage records without parsing or changing them. It is not a restore or migration tool. See [recovery limits and exclusions](docs/studio-acceptance.md#raw-recovery-boundary) before relying on the download.

## Target workflow

1. Select Base UI or Radix Primitives.
2. Create Color, Spacing, Shape and Typography foundations.
3. Customize supported native component parts and states using real previews.
4. Copy or download design tokens, component CSS and native usage examples.
5. Use the selected library directly in your React application.

No bambiui public component API, runtime package, CLI or active component registry in the target architecture. Page building, Figma integration and cloud collaboration are outside the initial scope.

## Metadata-driven implementation

Build the shared style engine and metadata contract first, then extract and verify the catalogs of the exact supported Base UI and Radix Primitives versions. The generic Studio derives editing and export capabilities from validated metadata; native compositions and necessary structural CSS remain library/component-specific. Switch, Accordion and Dialog are architecture probes, not a catalog limit. The MVP targets all eligible public stable visual component families of both pinned versions, with explicit exclusions and verified coverage. See the [architecture decision](docs/metadata-driven-architecture.md).

## Project planning

- [Product contract](docs/product-contract.md)
- [Foundation engine and adapter handoff](docs/foundation-engine.md)
- [Native adapter and style engine contract](docs/native-adapter-contract.md)
- [Native catalog pipeline and coverage](docs/catalog-pipeline.md)
- [Generic native preview host](docs/native-preview-engine.md)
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

The site builds to `out/`, not a Next runtime server. Use `pnpm dev` for development, or serve the export with a static host configured for extensionless routes and actual 404s. Run `pnpm test:static` after a build. For the browser smoke commands, set `CHROME_PATH` to a Chrome/Chromium executable if not using the macOS default. See [CI and external hosting settings](docs/sprint-1-acceptance.md#package-manager-ci-and-host-settings). The old CLI, registry (including previously published release URLs), and component-source ZIP delivery are retired. Old CLI `init` and `add` operations are unsupported; published npm packages remain available without support.

## License and data

Previously distributed CLI and shared-source MIT grants remain valid. See the [repository scope notice](LICENSE), [licensing details](docs/licensing.md), [MIT license](licenses/legacy-distribution/LICENSE) and [distribution notice](licenses/legacy-distribution/NOTICE.md); public repository visibility is not a blanket MIT grant. Preserve user-created data and recovery during the migration. No automatic clearing of browser storage.
