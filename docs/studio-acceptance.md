# Transitional Studio acceptance (#4)

**Protocol, not a result record.** See [Sprint 1 acceptance](sprint-1-acceptance.md) for exact-head evidence. This covers the foundation-only Studio, raw legacy recovery and the retained landing roadmap board. It does not establish human usability, accessibility conformance, production behavior or native-adapter acceptance. The [Sprint 2 candidate record](sprint-2-acceptance.md) covers separate generic-engine and native specimen checks, including internal Radix regressions. Sprint 3 Studio and Sprint 4 catalog acceptance are Base UI-only. This protocol remains the transitional regression baseline. The [System-only acceptance record](https://github.com/1felek/bambiui/blob/b4bb6c555d27d2298bcce07f619a7f719b173e61/docs/studio-acceptance.md) and [earlier Project protocol](studio-acceptance-history-2026-10-16.md) are historical, not current results.

## Candidate scope

| Route | Expected behavior |
| --- | --- |
| `/` | Landing links to Studio. The roadmap board retains its separate browser-local suggestions under `bambiui.roadmap-submissions.v1`; suggestions are not GitHub issues. |
| `/colors`, `/typography`, `/spacing` | Edit and preview temporary foundations in the browser. Shape is part of `/spacing`. Edits stay in memory and are discarded on reload. No typed legacy reader, saved-System actions, Studio persistence, native adapter, or design import/export. |
| `/pages`, `/examples/page-editor` | Direct, same-origin recovery entry points, not editors. Reach recovery from Studio and return to `/colors` from either page. The return link does not prefetch Studio assets while the recovery page is open. |
| Retired URLs | `/develop`, old `/develop/{selection}` paths, owned component slugs (`/button`, `/input`, `/card`, `/badge`, `/switch`, `/checkbox`, `/text`), and `/examples/account-settings` must not serve live UI or successful fallback pages. Verify the intentional 404 behavior on the candidate host. |

## Raw recovery boundary

On either recovery page, an explicit download creates `bambiui-local-recovery.json`, with `format: "bambiui.local-recovery"`, `version: 1` and key-sorted `records` containing `{key, raw}` strings. It reads local storage for the current scheme, hostname, port and browser profile. It does not parse or normalize the stored values, write or clear storage, upload anything, or offer restore, import, migration or visual fidelity. The rechecks are best-effort, not an atomic snapshot.

- **Included:** `bambiui.systems.v1`, `bambiui.design-system.v1`, `bambiui.composer.projects.v1`, all `bambiui.composer.document.v1.` keys with a nonempty suffix, and `bambiui.examples.page-editor.bundle.v1`. Matching malformed, future-version, empty or orphaned values are copied as-is, including whitespace and Unicode.
- **Excluded:** the bare `bambiui.composer.document.v1.` prefix, landing roadmap submissions, unrelated storage keys/namespaces, data on other origins or browser profiles, and unsaved in-memory state in this or another tab.
- **Hard limits:** at most 1,005 records, 8 MiB UTF-8 per combined key and value, and 64 MiB UTF-8 for the serialized JSON file. No records, inaccessible storage, a detected change during capture, or exceeding a limit means no partial download. For excluded keys or over-limit records, inspect local storage using browser developer tools on the original origin/profile without editing or clearing data. Treat any saved copy as private user data.

## Verification tasks

Use a fresh static export and a disposable browser profile with synthetic records. Never use participant records or clear an existing profile. Keep the automated verification and [manual accessibility pass](accessibility-checklist.md) separate.

1. Open the landing and all three foundation routes directly and through navigation. Change a supported value on each page and verify the rendered example updates; reload and verify the edit did not persist. Confirm that legacy seed records do not change what the foundation routes display.
2. Open recovery from Studio using the keyboard, then test both bookmarked routes and their links back to `/colors`. Explicitly download from each, compare the envelope and sorted raw strings with the synthetic fixture, and verify that no file is produced on empty, inaccessible, changed or oversized capture. Exercise exact count and byte boundaries in controlled fixtures; do not infer them from browser storage quotas.
3. Verify no legacy `setItem`, `removeItem` or `clear` calls during startup, navigation, edits, focus or tab changes, reload, successful recovery or failed recovery. Compare seeded records before and after. Include distinct catalog/singleton values, malformed or future payloads, orphaned documents, and excluded keys. Test landing roadmap suggestions separately: existing suggestions survive, explicit board actions still work, and the roadmap key stays out of recovery.
4. Check the retired routes against the candidate static host, not just the build file list. Check separately that retired distribution URLs return 404 or 410 on the authorized preview, not a redirect or successful fallback. Local checks do not verify production routing or access to records on the production origin.

## Session record

Record the exact build SHA, URL, date, browser/OS and device, viewport and native zoom, assistive technology/version if used, task, expected and observed behavior, evidence and linked issue. Use **not run**, **pass**, **assisted**, **fail** or **blocked**; unavailable functionality and unrun manual checks are not passes. Retest data loss, inaccessible essential actions and keyboard traps before acceptance. Do not include private record contents or participant details.

[#5](https://github.com/1felek/bambiui/issues/5) tracks independent integration and clean-build verification with recorded commands/results and open gates. It does not replace the manual accessibility session or authorize production deployment.
