# Sprint 3 integrated Studio candidate (#15)

## Baseline and gate

[PR #37](https://github.com/1felek/bambiui/pull/37) was squash-merged; #14 closed. Canonical base: `2e0b36276dbc33e20b728e467a517906087bbd39`. [Native CI on that exact main push](https://github.com/1felek/bambiui/actions/runs/47712736476) passed before #15 started. Candidate exact SHA, native PR CI and independent Codex review belong in the PR handoff; a local result is not a merge or release decision. The coordinator must verify the merged tree and native CI again before #16.

## Tabs extension

Tabs is a stable eligible family in `@base-ui/react@1.8.0`. It exercises a real native **enum** control and a repeated tab/panel relationship: `Root.orientation` changes the native navigation axis and `List.activateOnFocus` changes whether arrow-key focus also activates a tab. An active tab and its displayed panel are distinct from focus. This differs from the earlier native specimens and tests the generated controls without adding a branch to the shared workspace, matrix, inspector, host, resolver or exporter.

- [`tabs.ts`](../app/studio/catalog/tabs.ts) records the composed Root/List/Tab/Panel parts, constrained states, compatible fields and the two controls. [Pinned official documentation](https://base-ui.com/react/components/tabs) shipped with the installed package and the pinned part declarations were checked for `data-active`, `data-disabled`, `data-orientation` and the native props. The catalog pipeline verifies the parts, props, choices and attribute evidence. The native browser suite verifies real active/disabled/focus behavior and associated panel content.
- `base-bindings.tsx` wires the two reviewed props into the native composition. `base-structure.ts` styles the actual list orientation and supplies functional layout and focus defaults. `base-delivery.ts` provides a reviewed native example using the same structural delivery and explicit default selection. The emitted TSX intentionally uses native defaults rather than copying the preview’s temporary vertical/automatic settings.
- The specimen does not compose the optional `Tabs.Indicator`, expose controlled selection or model custom transitions. None was necessary to exercise the axis or activation contracts. No schema or cascade extension was required. Existing limits on state conditions, portal channels, approved prop types and authored style coverage still apply.

| Library | Eligible | Discovered only | Metadata-only | Preview-ready | Fully accepted |
| --- | ---: | ---: | ---: | ---: | ---: |
| Base UI `1.8.0` | 37 | 32 | 0 | 5 | 0 |
| Radix Primitives `1.8.2` (internal only) | 28 | 25 | 0 | 3 | 0 |

## Executable evidence

| Boundary | Assertion |
| --- | --- |
| Integrated browser → consumer | `test:export` selects Tabs in `/studio`, changes the shared medium spacing token, selects the active Tab rule, and authors a Dark-only fill. It tests exact reset, undo/redo, keyboard navigation with vertical/manual and automatic activation at a narrow viewport, canonical workspace backup/import, reload and transient prop isolation. The actual downloaded TSX typechecks and runs in a bare React consumer. Computed active Tab background, text color, padding and radius match Studio in both modes, including when activation moves to a different native tab. |
| Existing exports and native behavior | `test:export` compares scoped authored + structural CSS bytes for all five live specimens; checks Foundation CSS/JSON, real clipboard and its denied fallback, exact downloads, no playground leakage, Switch state and scope, Accordion expand, Radio Group selection and Dialog’s scoped popup styling/focus. `test:native-preview` checks eight isolated bindings, stable hydration IDs, both libraries’ behavior and the new Tabs focus and selection contract. |
| Workspace and inspection | `test:workspace`, `test:inspector` and `test:playground` cover history, validation, malformed data recovery, supported state/field controls, isolated overrides, native focus, keyboard and temporary state not entering storage/history/export. Existing browser harness hotfixes and assertions remain in place. |
| Recovery and catalog | `test:system-only`, `test:hosted-recovery` and `test:static` preserve legacy storage, raw-only recovery, loopback network-isolation assertions and removal of obsolete routes/artifacts. `catalog:generate`, `catalog:check` and the generated-file Git diff verify deterministic catalog output. |

Fresh-checkout acceptance commands (run on the candidate head; report results with that SHA):

```sh
pnpm install --frozen-lockfile
NEXT_TELEMETRY_DISABLED=1 pnpm build
pnpm lint
pnpm exec tsc --noEmit --incremental false
pnpm catalog:generate
pnpm catalog:check
git diff --exit-code -- app/studio/catalog/generated
pnpm exec node --test --test-reporter=spec
pnpm test:browser-process
pnpm test:static
pnpm test:landing
pnpm test:native-preview
pnpm test:workspace
pnpm test:inspector
pnpm test:playground
pnpm test:export
pnpm test:system-only
pnpm test:hosted-recovery
```

Chromium and a disposable local consumer are automated evidence only. Manual screen-reader workflows, native zoom, real touch, broader browser coverage, contrast beyond tested pairs and hosted production/cache/recovery behavior are not signed off. See #18 for standalone Vite/React and Next consumer/accessibility verification and #20 for release acceptance. No publish, deploy or coverage acceptance is implied.

## Handoff to #16

After coordinator merge and successful exact merged-main CI, use the generated inventory to account for the remaining **32 discovered-only** families. Add reviewed descriptor and pinned API evidence, scoped native binding + structure and an explicit example for each family. Generate artifacts; require native keyboard/focus/portal and standalone styling evidence before progressing coverage. Keep schema changes bounded and generic when a verified family exposes a real contract gap; document limitations and obtain owner approval for any exception. Do not broaden product scope to Radix. Reconcile final coverage with #18–#20 rather than marking these five specimens fully accepted here.
