# Sprint 2 architecture acceptance candidate (#10)

**Coordinator gate:** This records a candidate, not acceptance of merged #10, Base UI component support, or approval to release. After merge the coordinator must verify the actual `main` SHA, tree and native CI before starting #11.

- The merged #6–#9 baseline is [`717a41e121f284674fc50e97fae85cfbcdef3074`](https://github.com/1felek/bambiui/commit/717a41e121f284674fc50e97fae85cfbcdef3074). #9 is closed; [PR #30](https://github.com/1felek/bambiui/pull/30) was squash-merged with the same tree (`ca1b329b1f11d37074e1fb669475c3a5f5803e23`) as reviewed head `4aac90ae2cc0ff3138a89a96adff967a88d4f4cf`. [Native CI on the baseline push](https://github.com/1felek/bambiui/actions/runs/47644603289) passed before #10 started.
- Exact candidate SHA, native CI checkout/tree and independent Codex review belong in the #10 PR handoff, not in a commit that would have to include its own hash. Earlier [#9 evidence](https://github.com/1felek/bambiui/pull/30#issuecomment-7456574918) is historical; it is not credited to #10.

## Product decision and coverage

The first release targets **Base UI only**, with no public library selector. Keep the generic model, library-scoped authored overrides, pinned Radix inventory, and existing internal Radix regressions. [#17](https://github.com/1felek/bambiui/issues/17) requires separate owner authorization after #20; it is not an MVP release dependency. The public Studio still provides temporary foundations and raw recovery, not native editing, a workspace lifecycle, or export.

| Package and role | Eligible stable families | Discovered only | Metadata-verified only | Preview-ready | Fully accepted |
| --- | ---: | ---: | ---: | ---: | ---: |
| `@base-ui/react@1.8.0` — MVP target | 37 | 33 | 0 | 4 | 0 |
| `radix-ui@1.8.2` — internal regression inventory | 28 | 25 | 0 | 3 | 0 |

The [catalog record](catalog-pipeline.md) accounts for exclusions, companion parts, and internal exports separately. Counts show the highest evidence stage per family. The four Base UI and three Radix specimens all have reviewed metadata and executable bindings, but none is fully accepted. Radix evidence is not counted toward MVP coverage. React and React DOM remain pinned to `19.2.8`.

## Integrated architecture and evidence

| Boundary | Verification |
| --- | --- |
| Foundations and style | Dependency tests typecheck the pure engines without DOM or framework globals. Foundation v1 owns shared authored tokens, modes, snapshot operations and validation. The style engine consumes the resolver and validated metadata; it does not read authored foundation internals. Typed fields and scopes govern sparse per-library overrides, state precedence and reset. |
| Catalog | The offline extractor uses the exact installed exports/declarations plus reviewed metadata and documentation evidence. `catalog:generate` and `catalog:check` check both generated artifacts; pin, coverage, provenance, and drift tests reject mismatches. No inventory is dropped or promoted in #10. |
| Generic host | The validated metadata and explicit `(library, binding)` registry select the specimens. Each binding attaches engine-supplied class/scope/mode markers directly to native parts. The shared host has no per-family render branches; native packages live in composition bindings. Native state is produced by the libraries rather than assigned by fixtures. |
| Shared CSS | Compare the CSS actually inserted by all seven live previews with standalone calls to `emitScopedCss()` using the same foundation, overrides and scope. Also compare the changed Base UI Switch after override and after reset. This verifies the reuse boundary for #14, not a shipped exporter or standalone React consumer parity. |
| Radio Group extension | Base UI uses direct `RadioGroup` plus `Radio.Root` and `Radio.Indicator` from the companion import. The validated v1 extension identifies each part's source; no Radio-specific style or host branch is needed. Native keyboard selection, focus, disabled state, named `FormData`, and computed radio/indicator styles are checked. |

The browser suite exercises native Switch checked/unchecked, focus-visible outline, disabled clicks, track/thumb styles and form data in both libraries. It exercises Base UI `Panel`/`data-panel-open` and Radix `Content`/`data-state` with their respective keyboard behavior, disabled triggers and computed panel styles. Both Dialogs check accessible names/descriptions, named native parts, actual backdrop/content placement and appearance, focus containment/restoration, Escape and close button, and portal cleanup. Scope and dark mode are verified on actual portaled content, backdrop/overlay, title, description and close control. Static markup and hydrated scope IDs agree; duplicate and nested instances preserve independent foundations and mode, and the shared override affects only the intended library and scope. Assertion changes in #10 add checks; they do not remove the native behavior or recovery assertions.

### Fresh-checkout commands

Run frozen install, build, lint, TypeScript, Node tests, and browser suites in a clean detached checkout. Use the tracked generated artifacts for the initial build. Afterwards regenerate and compare against Git:

```sh
pnpm install --frozen-lockfile
pnpm build
pnpm lint
pnpm exec tsc --noEmit --incremental false
pnpm exec node --test --test-reporter=spec
pnpm test:browser-process
pnpm test:landing
pnpm test:system-only
pnpm test:static
pnpm test:hosted-recovery
pnpm test:native-preview
pnpm catalog:generate
pnpm catalog:check
git diff --exit-code -- app/studio/catalog/generated
```

`test:hosted-recovery` uses disposable synthetic loopback fixtures only. Raw recovery, zero-write and no-network capture assertions, both recovery routes, separate roadmap data and historical MIT grants remain unchanged. Record actual results from the candidate checkout and native CI on the PR.

## Known limits and remaining release gates

The metadata model supports bounded same-target state conditions and one scoped portal policy per family, not arbitrary selectors, cross-element queries, complex playground prop schemas, custom property authoring or responsive styles. Companion imports are bounded and must be reviewed against exact installed exports. CSS scope guards stop other instances' selectors from matching; they do not suppress ordinary inheritance. Separately hydrated React roots need distinct compatible identifier prefixes. The internal static route is unlinked and `noindex`, not an authentication boundary. Chromium browser evidence is not comprehensive manual accessibility, mobile, or cross-browser sign-off.

#15 must verify Base UI Studio, local persistence/import/history and preview/export behavior. #16 must complete all 37 Base UI families or record explicit owner-approved exceptions. #18 needs clean React/Vite and Next consumers, including styling, native semantics, accessibility and portal parity. #19 needs verified public coverage. #20 still owns the hosted recovery, production cache/routing and retired endpoints, canonical social metadata and comprehensive manual accessibility gates. No production deployment or publication is authorized here.

## Sprint 3 handoff

- **#11:** Validate generated metadata, select Base UI at the product boundary, and keep library IDs in the generic schema. Use shared foundation snapshots and sparse style overrides. Reject or preserve unsupported imported library data without silently applying it or touching legacy keys.
- **#12:** Derive the anatomy matrix and inspector from `parts`, `states` and `getStyleCapabilities()`. Use the existing resolver order and exact-target reset; do not add component-specific inspector branches. Clearly label any synthetic visual fixtures.
- **#13:** Bind Base UI specimens through the existing native registry and scoped portal contract. Keep temporary props and live state outside authored snapshots. Do not expose internal Radix selections.
- **#14 / #15:** Reuse `createStyleEngine()`, `nativePartAttributes()` and `emitScopedCss()` for Base UI export and verify computed-style parity in clean consumers. Include necessary structural CSS and native composition examples; no bambiui runtime wrapper. Keep inventory for coverage, not as the renderer or editor schema.
