# Sprint 1 retirement execution plan — issue #2

> **Historical handoff.** #3 and #4 have merged. The commands and expected interim surfaces below describe their implementation stages, not the retained application. For current checks see the [Sprint 1 acceptance record](sprint-1-acceptance.md).

Baseline `4ccb7b1f0ef77598f3232262bc55b144a7640143`. Read the [inventory and exact file manifest](legacy-retirement-inventory.md) before editing. Scope is [#3](https://github.com/1felek/bambiui/issues/3) and [#4](https://github.com/1felek/bambiui/issues/4), with integrated acceptance in [#5](https://github.com/1felek/bambiui/issues/5). No Sprint 2 foundation/adapter design, new storage schema, npm publication/unpublication or production deploy in these PRs. The 2026-12-04 owner decision in #3 supersedes the #2 registry-retention plan. Normal branch push and PR preview are authorized; production cutover is not.

## Sequence and ownership

**B first for deletion/integration; C can start isolated extraction and tests in parallel.** They cannot safely land uncoordinated removal PRs off the same starting point. At the #2 baseline, active `dev`/`build` → source catalog/registry/collector/compiled CLI → owned tokens, wrappers and parts of Page Document. The active lazy ZIP path independently reaches Page Document export. Removing the owned sources first breaks both; a clean export, not a stale generated directory, is the release gate. Conversely, deleting `packages/cli` first breaks Landing’s direct JSON import and the canonical license references; removing the collector without dealing with page consumer tests also breaks testing.

1. **B1 — preserve the grant and notices, not the registry.** B records the owner decision and moves the exact legal files before retiring distribution. No pin retention, hosting-history reconciliation, or published-client compatibility gate. C1 may work on *new* isolated helper/fixture/tests and on C-only files whose interfaces B still consumes are unchanged. In particular, B needs current collector inputs and their grant text to remain intact until B3.
2. **B2/B3 — retire distribution and integrate #3.** B integrates the previously approved coordinator patch, reconciles superseded compatibility hunks with #3, and owns the scoped shared-doc and implementation changes. Remove generators and consumers together, then record the exact integrated SHA and obtain independent review. B handoff to C lists files removed, interim Develop behavior and test changes. B owns page-source *distribution tests*, not the page renderer, schema or recovery.
3. **C2/C3/C4 — rebase C on merged #3, cut legacy UI/writers, then delete.** Coordinator reassigns shared files to C’s scoped PR after B merge. No legacy parsers are removed until C1 compatibility acceptance passes. #4 must pass without active owned-component or page-authoring surface.
4. **#5 — coordinator integrates and independently verifies the merged result.** Record exact SHA, clean static build, route behavior, raw data, retired endpoint behavior and historical grant/notice integrity separately. Hosting cutover remains a separate explicitly authorized operation; merge is not a deployment authorization. Keep implementation/readiness notes in the issue/PR; the roadmap already delegates shared files and #5, so no sprint sequencing edit is needed just to expose the verified B→C integration gate.

### Shared-file conflict ledger

| Shared paths | B phase | C phase | Integration owner |
| --- | --- | --- | --- |
| `app/(landing)/page.tsx`, `app/(landing)/_landing/demos.tsx`, `landing.module.css`, `roadmap-data.ts`, `landing.test.mjs` (all under `app/(landing)/_landing/` except `page.tsx`), `scripts/landing-smoke.mjs` | Remove CLI package import, commands/#cli section/style and legacy distribution cards/assertions. | Detach hero/shape specimens and demos from owned components/tokens; preserve board, keyboard/storage and foundation checks. | Coordinator; serial hunks, one writer. |
| `app/studio/developer.tsx`, `app/studio/developer.module.css`, `app/studio/color-audit.test.mjs`, `app/studio/component-recipes.test.mjs`, `app/studio/recipe-edit-scope.test.mjs` | Remove CLI/ZIP UI and only stale distribution assertions; do not delete reference UI or general coverage. | Move retained audits/fixtures, delete interim Develop and old appearance tests after extraction. | B write window, then C after rebase; coordinator resolves overlap. |
| `app/(workspace)/layout.tsx`, `app/(workspace)/workspace-shell.tsx`, `app/(workspace)/[component]/page.tsx`, `app/(workspace)/develop/page.tsx`, `app/(workspace)/develop/[component]/page.tsx`, `app/layout.tsx`, `app/globals.css`, `app/manifest.ts`, `app/studio/brand-images.tsx` | No route, metadata or shell changes required for #3; remove only distribution reachability through approved landing/Develop edits. | Coordinate removal of Develop and owned params; retain explicit compatibility routes, metadata infrastructure and foundation entry. | Coordinator. |
| `package.json`, `pnpm-lock.yaml`, `package-lock.json`, `.gitignore`, `eslint.config.mjs` | Remove legacy prefixes and scripts, including retention checks; do not add static serving or keep registry assets. No dependency removal needed while Develop exists. | Drop `test:playground` or replace purpose explicitly; remove `sugar-high` only after last use. Preserve pnpm frozen install; decide npm lock separately. | Coordinator only. |
| `LICENSE`, `distribution-license.json`, `docs/licensing.md`, `README.md` | Move/repoint exact license/notice; mark historical allowlist baseline; update build/distribution transition copy. | Verify removed/moved path references still resolve at baseline; update route/recovery info. | B integrates coordinator patch for #3; coordinator controls handoff. |
| `AGENTS.md`, `docs/product-contract.md`, `docs/roadmap.md` | Replace superseded registry-availability requirements with the #3 decision; leave other product/sprint rules intact. | No #4 scope change. | B integrates scoped shared-doc edits separately from this plan/inventory. |
| `app/studio/page-document/source.test.mjs`, `scripts/page-source-files.mjs`, `scripts/check-page-source.mjs`, `scripts/page-source-browser.mjs`, `scripts/source-collector.mjs` | Retire these obsolete source consumers in B, not C; update cross-tests before deletion. | Do not touch pending B files. No distribution tests to re-port as active product; take reuse requirements into later native consumer checks. | B; coordinator enforces boundary. |

Names in a shared-path group are not a blanket write grant. B integrates only the approved #3 shared changes above, including the coordinator patch; coordinator retains the one-writer boundary and reassigns shared paths after B. No unrelated edits to shared docs or locks. The per-file inventory controls deletion; ownership labels may name the final disposition rather than the earlier temporary edit (Develop is the primary example).

## Agent B — #3: CLI, registry, source delivery

**Allowed direct write set:** `packages/cli/`, `registry/`, `licenses/legacy-distribution/`, `docs/cli-registry.md`, `docs/source-delivery.md`, the two retirement docs, B-owned `app/studio/source-*`, `app/studio/distribution-license*`, `app/studio/page-document/source.test.mjs`, and B-owned `scripts/` rows in the inventory. Temporary edits to the five shared `app/studio/` files above are reserved to B until handoff. B integrates the approved shared changes for #3 and removes all superseded compatibility assets and checks. No edits to C’s branch, C-owned runtime, core tokens/owned wrappers, page parsers, recovery or authoring.

**B1 — preserve exact MIT terms and historical scope.**

- Move `packages/cli/{LICENSE,NOTICE.md}` verbatim to `licenses/legacy-distribution/{LICENSE,NOTICE.md}`. This is a legal-notice directory only, not a registry or archive. Repoint root `LICENSE`, `docs/licensing.md`, `distribution-license.json` and license-only tests together. Keep the historical per-file grant and baseline Git references without requiring removed paths in the current tree; keep fonts under OFL, other files under their prior terms and published npm packages unchanged.
- The owner chose permanent retirement of all old registry paths and ZIP/source-catalog delivery. No repointed index, static compatibility payloads, registry-serving fallback, pin preservation, hosting-history reconciliation, retention checks or published-client tests. Old `init`/`add` operations are unsupported and may fail; cached Studio clients may no longer fetch the old catalog. The inventory’s dated observations and Git references are historical only. No production deploy, npm unpublish, revocation of license grants or user-data clearing.

**B2 — cut callers first.** Remove `CopyCommand`, `CliDemo`/install copy/code links, CLI manifest import/version, and related assertions from the landing integration; keep Studio CTA/board and unrelated CSS/JSON demo assertions. From interim Develop remove `SourceDownloadPanel`, CLI/ZIP commands/fallback, source copy/status styles and stale references; leave non-distribution reference/standalone System export and raw recovery in place until C’s explicit transition. In `app/studio/component-recipes.test.mjs`, remove the browser/consumer cases that actually need copied page source (imports at baseline lines 264 and 461), retaining core recipe/presence/paint assertions where still applicable. Narrow the direct file assertions in `app/studio/recipe-edit-scope.test.mjs:204–207`. Update `app/studio/color-audit.test.mjs` only if affected by the removed UI. Retire the page-source fixture/test in the same B phase; don’t leave a stub collector handing out source.

**B3 — delete exact candidates and integrate the approved scope.** Remove `packages/cli/` once the notices have moved, and remove all of `registry/` without introducing any of the earlier candidate artifacts. This includes the original and added release snapshots, quarantined candidate payloads, manifests, readme and published-client check. Remove any remaining floating index, compatibility serving/routing and legacy payloads (`public/registry/`, `public/bambiui-source/`, any copied assets in export). Remove these modules (see per-path inventory):

- `app/studio/`: `source-catalog-meta.json`, `source-catalog.ts`, `source-delivery.test.mjs`, `source-delivery.ts`, `source-download-panel.tsx`, `source-download.ts`, `source-files.ts`, `source-manifest.ts`, `source-theme.ts`, `source-zip.ts`, `distribution-license.ts`; also `app/studio/page-document/source.test.mjs`. Adapt `distribution-license.test.mjs` to verify legal terms and scope only.
- `scripts/`: `build-cli.mjs`, `check-cli-source.mjs`, `check-registry-retention.mjs`, `check-system-source.mjs`, `generate-registry.mjs`, `generate-source-catalog.mjs`, `license-scope.mjs`, `registry-archive.mjs`, `snapshot-registry.mjs`, `studio-source-smoke.mjs`, `source-collector.mjs`, `page-source-files.mjs`, `check-page-source.mjs`, `page-source-browser.mjs`. Do not replace removed registry checks with frozen-byte or published-client checks.
- In the integrated patch, strip both generator prefixes from `dev` and `build` and drop `source:catalog`, `registry:build`, `registry:snapshot`, `check:registry`, `cli:build`, `test:cli`, `check:cli`, `check:cli:clean`. Keep unrelated commands until C, static export, and browser lifecycle/session tooling. Remove live `docs/cli-registry.md` and `docs/source-delivery.md`; preserve their context via baseline Git links. Update shared active docs to match the owner decision. Use a disposable checkout for fresh validation, not `git clean` on the user’s checkout.

**Preserve:** Both paused recovery routes and exact keys, old System parsing and standalone JSON/CSS paths while needed by interim Studio, C’s authoring/test sources unless explicitly listed above, `scripts/source-browser-session.mjs`, `scripts/disposable-browser-process.mjs` and its tests, Base UI/React/Next/TypeScript/CSS tooling, prior grants and legal notices, OFL, and published npm packages. Don’t remove `sugar-high` yet.

**Acceptance and verification (run on B’s exact integrated head; not #2 results):**

Use a fresh disposable checkout or CI workspace with no prior `.next/`, `out/`, generated public assets, compiled CLI or local tarballs. Build first to generate fresh Next types and artifacts for the checks that use them.

```sh
git rev-parse HEAD
pnpm install --frozen-lockfile
pnpm build
pnpm lint
pnpm exec tsc --noEmit --incremental false
node --test --test-reporter=spec 'app/(landing)/_landing/landing.test.mjs' app/studio/*.test.mjs app/studio/composer/*.test.mjs app/studio/page-document/*.test.mjs app/examples/page-editor/*.test.mjs scripts/disposable-browser-process.test.mjs
pnpm test:landing
pnpm test:system-only
pnpm test:playground
git grep -nE 'packages/cli|registry/(index|releases|candidates)|bambiui-source|generate-registry|generate-source-catalog|check-registry-retention|check-published-clients|SourceDownloadPanel|source-collector|npx bambiui|check:registry' -- app scripts package.json
```

The search must show no active references. The negative Landing assertion that `npx bambiui` is absent is expected to match; it is not an active caller. Confirm build and tests do not invoke collectors or add legacy assets, including tracked, ignored or copied output. Check the legal file bytes against #2’s baseline, verify the unchanged per-file grant and baseline references, and inspect current license links for dangling paths:

```sh
set -eu
test -f out/index.html
for path in packages/cli registry public/registry public/registry.json public/bambiui-source out/registry out/registry.json out/bambiui-source; do
  test ! -e "$path"
done
baseline=4ccb7b1f0ef77598f3232262bc55b144a7640143
for name in LICENSE NOTICE.md; do
  git show "$baseline:packages/cli/$name" | cmp - "licenses/legacy-distribution/$name"
done
```

On the **authorized PR preview** of that same fresh `out/` artifact, set `PREVIEW_URL` to the preview origin (not production) and run direct GETs without following redirects. A 200 HTML fallback fails just like a 200 JSON response; a real 404/410 error page is fine. Check the historical endpoints, including both local-only candidates and the hashed catalog:

```sh
set -eu
for path in /registry.json /registry/index.json /registry/releases.json \
  /registry/releases/f8c9659b67ea08923f7300577db326c63baa61cad3b04e9576ae0b10c945a709/registry.json \
  /registry/releases/9b259a9f59495ffa1b8b34cbe23f1b2d5f7070f853f181f50605f3b895c64dba/registry.json \
  /registry/releases/c00703e4416ece7d2e4dacd687d953e8acdd0b1e14184d5888c3a139490a9b3b/registry.json \
  /registry/releases/ec92dcd62687a1bc6f9e72fa5c2cee8e44be17b78a5db90527157150305ab590/registry.json \
  /bambiui-source/catalog.49b3a42852a87cac55dc860e3ea8d8d5573cc9500cd90fdd9aa9bc6e6d6df7bc.json; do
  status=$(curl -sS --max-time 15 -o /dev/null -w '%{http_code}' "${PREVIEW_URL%/}$path")
  printf '%s %s\n' "$status" "$path"
  case "$status" in 404|410) ;; *) exit 1 ;; esac
done
```

Open `/`, `/develop`, a direct Develop selection (e.g. `/develop/card`), `/pages` and `/examples/page-editor` on preview; verify the expected surfaces render rather than a generic fallback. Confirm no Landing install CTA or Develop CLI/ZIP actions, continued reference and standalone exports, and working recovery with test fixtures on the preview origin. Do not touch real browser records. Record commands/results, preview URL and HTTP statuses, unresolved blockers and independent review against the exact integrated SHA in the scoped PR. Production behavior is not verified by preview or local smoke; verify it only after separately authorized cutover. Dependencies: #1/#2 and integrated B1–B3; registry compatibility is not a merge gate.

## Agent C — #4: owned components and inactive page authoring

**Allowed direct write set:** C-owned `app/studio/` paths and `app/examples/` paths in the inventory, C-owned legacy documentation/tests/scripts rows. `app/(landing)/_landing/demo-system.ts` is C-owned; other landing/shared edits go through coordinator. Preserve `app/(workspace)/pages/page.tsx` and `app/examples/page-editor/page.tsx`; route shell/params/layout and metadata are coordinator-owned. No `packages/cli/`, `registry/`, license/locks, B-only source files or deploy changes. Extraction targets may use internal `app/studio/editor/` and read-only `app/studio/compatibility/` paths (not public exports); keep C1 staging additions isolated until #3 completes. B2 shared tests become C-writable only after handoff.

**C1 — prove preservation and extract before pruning.**

1. Freeze legacy writes in the transitional surface: no new writes under the inventoried legacy System/Project/Page keys, no automatic load/save/backfill, no deleting even under corrupt, future-version or orphan conditions. Sprint 1 acceptance requires zero writes to legacy System/Project/Page keys, **including System deletion**. Keep the strict guard until all its mutation callers are gone; deleting a System rewrites catalog/mirror and its Project-reference guard does not protect against stale catalog bytes. Once tests prove all legacy mutation paths are gone, raw recovery can run without the guard's parser closure (`legacy-project-recovery` → Composer storage/model → page model → registry/appearance). Retain only validators required for a supported read-only compatibility view. Any writable exception would require a separate approved scope and different acceptance criteria; it cannot pass this gate. Do not re-enable either page writer. Keep legacy parser validation/fixtures for any supported read-only legacy System view; separate validator pieces from runtime/rendering/type dependencies. Record which compatibility validators remain and why; do not retain an entire command/storage writer for a single guard.
2. Keep raw recovery reachable from the Studio and both old URLs; no writes or uploads. Verify sorted records, exact values, limits, failures and scope exclusions. In particular test both System keys (including different mirror, malformed/future versions), linked and inactive Project docs, invalid index, missing/orphaned docs, race, malformed bare prefix, unrelated keys, whitespace/Unicode, standalone bundle and roadmap suggestions. Browser draft/undo state is not recoverable after tab loss. Don't add a raw bundle import that promises restoration. Recommend browser tooling or support instructions for excluded keys/over-limit captures; avoid replacing old records to make recovery succeed.
3. Separate `color-engine` from the legacy type, reuse pair-level contrast checks, keep bounded foundation spacing/shape/typography validators/drafts and pure editing primitives. Separate reusable appearance field/measurement/layout/pointer math and history tests from selectors, recipe writes and page commands; keep survivor `cx`, icons, brand, internal controls and font attribution. Move active workspace CSS and route check away from Composer. Retain legacy parser/normalization only for defined compatibility use; no new foundation schema, adapter override model or independent page builder. If no continuing consumer needs an editor helper now, preserve a small tested pure module or reference the baseline evidence, not a dormant user-facing tool.

**C2 — detach UI roots.** Keep `/colors`, `/typography`, `/spacing` as honest foundation access. Use read-only legacy data or temporary in-memory foundation controls where appropriate; no owned CSS/TSX export, wrapper preview or writeback. Remove Design/Develop component navigation, matrix, owned inspector, Playground presets and account settings example. Replace or retire obsolete wrapper landing specimens while preserving local roadmap board data; leave status truthful about future native adapters. Coordinator also detaches `app/studio/brand-images.tsx` from `defaultSystem` and updates social preview copy/alt; verify Open Graph/Twitter and icon assets from clean `out/`. Coordinator drops `/develop` and `/develop/{selection}` plus owned static slugs; intentional 404 at old paths, except the two recovery URLs that still render and link back. Keep historical docs links distinct from active instructions. Remove page/node render/export imports before deleting layout/component barrels.

**C3 — exact deletion order after C1/C2 and B3.** The C/Coord DELETE rows are the exact initial candidates; EXTRACT rows become deletion candidates at their old paths only after the named seams and tests are in place. No recursive deletion authorization while any retained import remains.

1. Remove `app/examples/account-settings/page.tsx`, its CSS, and the six dormant `app/examples/page-editor/` files other than `page.tsx` listed as DELETE. Remove leaf Composer UI, canvas/commands/selection/drop/insertion/movement/controller and their listed tests; do not delete stored records. Move or retire Composer `model`/`storage` after the C1 guard decision, CSS/route helper after C2, and keep only explicitly reused history/camera/pointer pieces and tests. The per-file Composer rows list each candidate, including CSS and exact helper exceptions.
2. Remove page authoring `app/studio/page-document/{commands.ts,commands.test.mjs,render.tsx,export.ts,parity.test.mjs}` only after ZIP/page-source tests and account fixture are gone. Preserve a small compatibility reader/type/fixture closure where actually used (`model`, `registry`, `appearance`, `defaults`, `bundle` and tests as needed); freeze original schema examples in history or compatibility fixtures. Move loader hook if still used; archived fixtures are not alternatives to user data recovery.
3. Remove the exact owned UI DELETE rows (`component-matrix*` UI, `component-playground*`, `interaction-preview*`, `radius-preset-editor.tsx`, `system-component-editor*`, `recipe-edit-scope*`, `style-sources*`, interim `developer*` and `snippets*`). Narrow or move EXTRACT paths to editor/compatibility; drop unused shared token recipe emitters and `--ds-*` instance CSS branches only when no surviving foundation/compat tests rely on them. Remove all listed `app/studio/components/` and `app/studio/layout/` DELETE files once parsers/types/styles and tests no longer import them; the original `components/appearance.ts` moves last. Retained compatibility shapes remain private, never a public wrapper API or active component catalog.
4. Remove old explicit smoke harnesses: `scripts/check-checkbox-server.mjs`, `scripts/page-editor-smoke.mjs`, `scripts/studio-composer-smoke.mjs`, `scripts/studio-playground-smoke.mjs`, `scripts/studio-smoke.mjs`, `scripts/studio-workspace-smoke.mjs`. Adapt `scripts/studio-system-only-smoke.mjs`, `scripts/studio-system-only-fixtures.mjs` and coordinator’s landing smoke instead of erasing remaining storage and focus checks. Retain test intent for keyboard, pointer cancel, native/neutral focus and independent temporary state; new adapters later establish their own native parity.

**C4 — scripts and docs.** Coordinator strips unused highlighter/dead root commands only after clean import search and checks frozen pnpm install. Archive obsolete C docs identified in the inventory (remove live copies; link checked-in historical SHA for schemas/plans). Rewrite `docs/studio-acceptance.md` and `docs/accessibility-checklist.md` for the actual interim Foundation/recovery surfaces without attaching old results to them. Keep active contract, roadmap, pinned Base UI reference, dated history and licensing; coordinator checks backlinks.

**Acceptance and verification (run on C’s exact head, after updated test paths settle):**

```sh
pnpm install --frozen-lockfile
pnpm lint
pnpm exec tsc --noEmit --incremental false
pnpm build
node --test --test-reporter=spec
pnpm test:browser-process
pnpm test:landing
pnpm test:system-only
git grep -nE 'components/|component-recipes|use-composer|RenderPageBundle|DeveloperView|sugar-high' -- app scripts package.json
git grep -nE 'localStorage|removeItem|\.clear\(' -- app
```

Run unit tests in a clean checkout; if blind test discovery includes non-test artifacts, supply the retained test paths and report the command. Search results may contain private readers/compatibility tests, not old public runtime/editing. Read final `out/` plus browser behavior: foundation routes and direct recovery URLs serve; retired examples and slugs 404; no owned menu actions; keyboard can reach/download recovery and return; file’s exact strings match seed records after hydrate, navigation, reload, focus/tab change and failed capture. Confirm no legacy writes (including no startup default save), no stale UI claims, and independent tests for pure foundations. Keep manual accessibility results separate from automated assertions. The disposable smoke server resolves `.html` and handles 404 itself; the separate hosting cutover gate must prove direct/bookmarked recovery on the same scheme/host/port that held the records, and actual HTTP 404 for retired URLs under the real hosting configuration. A local pass does not authorize or verify deployment. Dependencies: #2, B3 merged and C1 extraction/recovery acceptance. Ready for C1 preparation; destructive changes wait on B3 and preservation checks.

## Issue #2 baseline verification and limits

| Command / method actually executed | Baseline result |
| --- | --- |
| `git fetch origin main`; `git rev-parse HEAD origin/main`; `git status --short --branch`; `git ls-remote --symref https://github.com/1felek/bambiui.git HEAD`; `git ls-remote --symref origin HEAD` | Clean `main`, both remotes `main` = `4ccb7b1f0ef77598f3232262bc55b144a7640143`; branched from that SHA. |
| `git ls-files -z`, TypeScript AST scanner (`ts.createSourceFile`, relative literal import/export/import()/require()/new URL detection on tracked TS/JS), `git grep -nE` for `generateStaticParams`, `localStorage`, `sessionStorage`, `/develop`, `/pages`, `source-*`, and direct source/test/script reads | 306 paths; 233 code files, 882 distinct resolved inbound pairs, nine unresolved literals all CLI-generated `dist/` targets. Dynamic files/commands/Next conventions reviewed separately. `find out -maxdepth 2 -name '*.html'` corroborated route names only; pre-existing output not proof of fresh build/hosting. |
| `pnpm lint`; `pnpm exec tsc --noEmit --incremental false` | Both exited 0 (Node `24.22.3`, pnpm `10.32.1`). Type check used installed dependencies and existing Next types. |
| `node --test --test-reporter=spec 'app/(landing)/_landing/landing.test.mjs' app/studio/*.test.mjs app/studio/composer/*.test.mjs app/studio/page-document/*.test.mjs app/examples/page-editor/*.test.mjs scripts/disposable-browser-process.test.mjs` | 738 passed, 0 failed, 0 skipped. Existing tests include disposable harness/browser/consumer checks where implemented; not full `test:landing`, `test:system-only` or `test:playground`. Source-delivery timestamp test invokes catalog generation on already-current artifacts and verified unchanged descriptor/payload timestamps. |
| `node scripts/generate-source-catalog.mjs --check`; `node scripts/generate-registry.mjs --check`; `shasum -a 256 registry/releases/*/registry.json` | Passed: 211,614-byte catalog; 213,427-byte registry with two expected releases; tracked pin checksum matches ledger. Check modes validate expected files, not the absence of extra ignored assets. |
| `curl --fail --silent --show-error --max-time 10` GET of production `/registry/index.json`, both referenced immutable URLs (piped to `shasum -a 256`), npm packument (piped to `jq`); release audit also verified HTTP status/byte count, catalog asset and npm tarball integrity/notices in memory | Two direct immutable responses match hashes; index references untracked `9b259a…`; npm tags/metadata and resolver mismatch documented in inventory. No publish, upload, production write or hosting history access. |
| `find public/registry/releases out/registry/releases -name registry.json -exec shasum -a 256 {} \; -exec wc -c {} \;`; Node `fetch` with `redirect: "manual"` for each local hash's original production URL; independent read-only archive validator inspection | Four local hashes in each directory; original URL GETs were direct 200 for `9b259a…` and `f8c9659…`, 404 for `c00703e4…` and `ec92dcd6…`. Record both 404 candidates for provenance; no assumption of past publication or positive hosting behavior. |
| Inline Markdown/baseline validation using `git ls-tree -r --name-only HEAD`; `git diff --cached --check` before commit | Exact once-per-path classification and relative links verified; two documentation files only. |

No fresh production build or end-to-end route smoke was run for #2; those gates are assigned to implementation and integration under clean artifacts. No user browser data, source files, dependencies or locks modified. No certification of complete release history, index decisions, data migration or native adapter accessibility. At the time of #2, outstanding items were the missing frozen live release, verified hosting behavior, an explicit index/old-client policy, and tested recovery/compatibility extraction before authoring/wrapper deletion. The 2026-12-04 #3 owner decision superseded the registry-retention and old-client gates; fresh build, preview removal and legal-notice checks are still required for B. C’s extraction and recovery gates are unchanged.

An independent documentation review raised five findings: local pin provenance, legacy write policy, published-client pin behavior, recovery on the actual static host, and metadata ownership. All five were addressed and rechecked with no #2 documentation blockers reported. This is not a GitHub approval, hosting sign-off, or authorization to merge.
