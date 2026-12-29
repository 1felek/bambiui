# bambiui software licensing

Decision: 2026-10-15. The retirement of active source distribution does not change previously granted MIT rights. The Studio application remains private except for the explicitly listed shared files.

## Exact scope

- The former [`packages/cli/` directory](https://github.com/1felek/bambiui/tree/1860c13c1ff0d3567829a51fc6dc62a43fc86656/packages/cli), including its generated runtime and package documentation: MIT. The [canonical MIT text](../licenses/legacy-distribution/LICENSE) and [distribution notice](../licenses/legacy-distribution/NOTICE.md) are preserved verbatim from the package.
- Shared source files enumerated in [distribution-license.json](../distribution-license.json): MIT. The manifest's `scopeBaseline` identifies the [source tree at which those exact paths are recorded](https://github.com/1felek/bambiui/tree/1860c13c1ff0d3567829a51fc6dc62a43fc86656). Resolve each `sources` entry relative to that tree, even if the path has moved or no longer exists in the live tree. This is a per-file grant, not a grant for the entire `app/studio/` tree.
- Historically distributed CLI, static registry and manual source packages carry the same MIT text and a scope notice with the provided software and integration templates. Keep those notices when redistributing substantial portions of the software.
- No license to other repository files is granted by the [root scope notice](../LICENSE). Studio editor, canvas, inspector and composer code outside that explicit list is not open-sourced by the legacy distribution.

## bambiui CLI 0.3 and later

Owner decision, 2026-12-24: MIT, with the text in [cli/LICENSE](../cli/LICENSE). It covers `cli/`, `scripts/build-cli.mjs`, and the code bundled into the published package: `app/token-studio/catalog.ts`, `core.ts` and the example texts in `showcases.json`, and the foundation engine files they import (`schema.ts`, `units.ts`, `color-engine.ts` and `color-math.ts` in `app/token-studio/foundation/`). It also covers the CSS and examples that the CLI or the studio gives a user. The rest of the application, including the studio's interface, is not covered.

Owner decision, 2026-12-27: MIT, with the same text, also covers `app/token-studio/components/`: the component sources with their shared helper `cx.ts`, and `components/examples/`, to which the files of `app/token-studio/examples/` moved. It also covers `app/token-studio/sources.ts`, which reads these files and is bundled into the CLI. From 0.6.0 on, the CLI delivers this folder, and since package h of #110 the studio's TSX tab shows it. Before that they gave users example texts: the CLI up to 0.5.1 those that are kept in `app/token-studio/fixtures/showcases.json`, the studio those in `app/token-studio/showcases.json`, which package h deleted. What was granted for `examples/` and `showcases.json` stays granted.

User-authored System JSON, designs, token values, project data and content are not relicensed by bambiui. MIT is the license of the supplied software, not a claim over user work. Trademark rights in the bambiui name/logos are separate. Fonts and third-party dependencies keep their own licenses; font files and third-party package implementations were not bundled into the CLI.
