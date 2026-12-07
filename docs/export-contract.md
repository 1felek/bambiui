# Standalone export (#14)

Open **Standalone exports** in `/studio`. Copy or download Foundation CSS, Foundation JSON, or the selected specimen’s Component CSS and Native TSX. Each artifact can also be opened as selectable text if clipboard access is unavailable. Workspace JSON backup/import remains under **Design JSON** and has not changed.

## Artifacts and consumer setup

| File | Contract |
| --- | --- |
| `bambiui-foundations.css` | All foundation references, emitted by the existing resolver as `--bui-*` custom properties. Light defaults at `:root`; explicit `data-bui-mode="light"` and `data-bui-mode="dark"` theme boundaries can be nested. For example `color.mutedForeground` is `--bui-color-muted-foreground`. |
| `bambiui-foundation.json` | Canonical `bambiui.foundation` JSON. This is foundation-only data, not an importable workspace backup. |
| `base-ui-<family>.css` | Reviewed functional structure followed by the same `emitScopedCss` output used in the native preview. Component CSS contains resolved values, requires no foundation stylesheet, and includes Light and Dark. Re-export component CSS after editing the authored design. |
| `base-ui-<family>.tsx` | An example using native imports, direct part attributes and a scoped local portal where required; imports the accompanying component CSS. |

In a React app with `react`, `react-dom` and `@base-ui/react@1.8.0`, place the matching component CSS and TSX files together. Import the default example from its `.tsx` module and render it with `mode="light"` (default) or `mode="dark"`. You can instead copy the native usage into your own markup: preserve the class, scope and mode on the actual class targets, including portaled parts. Keep the portal container in the intended theme/stacking context and wait for the ref before mounting the portal; do not fall back to `body`. Consumers supply their own page/reset styles and any layout beyond the included functional structure. There is no bambiui runtime dependency.

The fixed default scope is `bambiui-example` so repeated exports of the same selection and design are byte-stable. Instances with the same sheet may share that scope; for different authored copies of a family on the same page, change the scope string in **both** TSX and CSS (use 1–48 lowercase letters, digits or hyphens, starting with a letter). Normal CSS inheritance still applies. Preview IDs remain independently generated and do not leak into files.

## Trust, isolation and extension

Validated metadata supplies imports, class-capable parts and scoped selectors; the accepted field/token validators and emitter constrain authored values. A trusted binding may attach a reviewed example body and structural delivery; the generic exporter only selects that record, generates the safe imports and part wiring, and uses the shared CSS emitters. Example bodies are checked-in code owned by the composition, not input from metadata, JSON or the browser. No arbitrary JSX, CSS or selector injection is supported. Existing internal Radix fixtures stay internal.

Export takes only authored foundation and style snapshots plus catalog identity. It does not read playground configuration, native state, current preview mode, inspector selection, drafts, history or storage directly. Future families need a verified descriptor, native binding and an explicitly reviewed example and structural delivery; no per-family exporter logic. Do not promote coverage without native and consumer evidence.

## Verification and #15 handoff

`pnpm test:export` downloads the actual artifacts in Chromium, checks clipboard and fallback behavior, and compares both structural and authored CSS with the live preview after substituting only the scope. It typechecks and bundles the downloaded examples in a separate bare React consumer, then exercises the five real specimens, mode/selector guards and scoped Dialog focus. The pinned test bundler is development-only and is not required by the artifacts.

Coverage after the [Tabs extension](sprint-3-acceptance.md#tabs-extension): five preview-ready Base UI families, 32 discovered-only, none fully accepted. The Sprint 3 candidate records integrated browser and consumer evidence; downstream standalone host parity and comprehensive accessibility checks remain separate gates. Do not infer native visual parity under unrelated consumer CSS, production hosting or comprehensive accessibility from these automated checks.
