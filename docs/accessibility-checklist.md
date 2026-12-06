# Transitional Studio accessibility checklist (#4)

**Manual status: not run.** This checklist covers the foundation routes, two recovery pages and retained landing roadmap board on the identified candidate. Automated Chromium, accessibility-tree and responsive emulation checks do not establish screen-reader behavior, browser-native zoom, real mobile use or WCAG conformance. The [pinned legacy checklist and results](https://github.com/1felek/bambiui/blob/b4bb6c555d27d2298bcce07f619a7f719b173e61/docs/accessibility-checklist.md) are historical and do not transfer.

Use [the session record](studio-acceptance.md#session-record) and synthetic browser data. Record each browser and assistive technology combination separately. Do not reopen retired features to satisfy an old task.

## Keyboard and focus

- [ ] From `/`, reach Studio, all three foundation routes, and the link to legacy recovery without a pointer. Verify logical tab order, visible focus, current-route indication, Back/Forward behavior and useful focus placement on navigation.
- [ ] On `/colors`, `/typography` and `/spacing`, reach and operate the available controls. Verify labels, discernible values and units, editing and any validation or reset action present in the candidate. Changes affect the example; reload resets them. No essential task requires a drag gesture.
- [ ] On both `/pages` and `/examples/page-editor`, reach and activate the download and navigate back to `/colors`. Focus stays usable after success or failure. Verify that the result and any retry guidance are perceivable without inspecting the downloaded file.
- [ ] On the landing roadmap board, reach suggestions and available submission/removal actions. Where a dialog opens, check initial focus, tab containment, Escape, and return focus to a useful control. No keyboard traps or inaccessible hidden controls.

## Screen reader and status

- [ ] Test VoiceOver with Safari and Chrome separately. Check landmarks, headings, route/link names and current page, reading order, and that decorative imagery or swatches do not obscure meaningful labels or values.
- [ ] Check that foundation control names, units and values make sense out of context. Check available validation feedback and the distinction between temporary edits and saved data; there are no saved-System or adapter workflows to test.
- [ ] With synthetic records, verify that both pages explain same-origin, raw-only recovery and the absence of a restore flow. Check announcement of download success, no records and an available failure case, without unexpected focus movement. Check board dialog names and submission feedback separately.

## Native zoom, mobile and visual review

- [ ] Use actual browser 200% zoom, not viewport emulation. Check navigation, controls, specimens, recovery guidance/status and the landing board for clipping, obscured focus and loss of essential actions.
- [ ] On real mobile Safari and Chrome, test native scroll and pinch-to-zoom, narrow reflow and increased system text size. Verify that long messages and labels wrap and essential actions remain reachable.
- [ ] Check forced colors/high contrast where supported. Verify focus, selection, errors and status are not conveyed by color alone. Check readable labels and values against the rendered backgrounds; report any numeric contrast checks only for the exact tested foreground/background pairs.

Keep manual results and open blockers separate from [#5 integration checks](https://github.com/1felek/bambiui/issues/5). Base UI MVP entries require separate native keyboard, focus, state/part, portal and consumer checks for each supported family. Radix fixtures remain internal regressions; Radix product accessibility acceptance is post-MVP. See [the metadata-driven architecture decision](metadata-driven-architecture.md). This transitional checklist cannot close those gates.
