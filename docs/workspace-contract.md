# Base UI foundation workspace (#11)

`/studio` is the local-first foundation workspace. `/colors`, `/spacing` and `/typography` remain separate transitional demos; they do not own or copy the workspace design. `/pages` and `/examples/page-editor` retain their raw-only recovery behavior.

## Authored data and selection

`bambiui.workspace` v1 contains exactly `format`, `version`, `foundation` (`bambiui.foundation` v1) and `styles` (`bambiui.style-overrides` v1). Foundation and style validation are delegated to the accepted engines. The workspace policy permits only Base UI at the product boundary; each style target retains its generic library identity. Unknown libraries, fields, targets and versions are rejected atomically, never filtered out. JSON import rejects duplicate keys and input over 4 Mi UTF-16 code units. Export emits canonical compact JSON; no resolved values, CSS or JSX are included.

All four domain panels edit one foundation snapshot. The available native previews are the intersection of eligible inventory, preview-ready/accepted evidence, validated metadata and trusted executable bindings. Discovered, metadata-only and unavailable entries are listed separately, not rendered. Foundation values and imported overrides flow through the existing `NativePreview`, resolver and scoped CSS emitter. No family-specific workspace controls or extra specimen wrappers are needed. The [style inspector](style-inspector.md) writes through the same session and sparse style document. Mode, selected family/domain/part/state/property, override scope, input drafts and live native interaction are temporary; nothing about a previous open dialog, tab choice or theme is needed to recover the design.

## Persistence lifecycle

Only `localStorage["bambiui.studio.workspace.v1"]` is read or written. This is a dedicated key; no storage enumeration, legacy reads, migration, deletion or `clear()` occurs in workspace code. A missing record starts from defaults and is not written on mount. A valid record restores the authored design without rewriting it. A malformed or unsupported record remains byte-for-byte intact; editing and export still work in memory, but saves remain blocked. Its original text can be downloaded. A separately confirmed storage reset can remove the conflicting record while keeping the current in-memory design available for an explicit save. The reset checks the raw value again before deleting it.

Read failures block writes until storage has been inspected successfully (reload if the initial read failed). Save failures including quota leave the prior record intact and mark the in-memory design unsaved. A retry is explicit; changes remain exportable without storage. Before saving, the workspace compares the current raw value with the last observed value and refuses to overwrite a known change from another tab. This is best-effort conflict detection, not cross-tab synchronization or a transactional compare-and-swap; reload to inspect a changed record. No storage operation is necessary to import or export; a successful import follows the same save policy as any other edit.

## History and transactions

History is bounded to 50 prior immutable authored snapshots and is session-only. Reload starts with a fresh history from the last saved design; native interaction, preferences and drafts are not undo entries. Numeric edits commit on Enter or valid blur, Escape cancels; palette controls stage a draft until Apply so picker movements never create per-event history entries. Font choices and token/domain/foundation resets are single discrete edits. Whole-foundation reset retains sparse styles; clearing styles is a separate action. Inspector Apply and exact-target Reset are discrete commits; drafts are not saved. Import validates the whole document before committing it as one undoable snapshot. Equivalent commits preserve redo. Undo and redo save the restored design when storage is writable and do not remount the selected native specimen.

## Scope and handoff

This workspace does not claim complete catalog support: 37 eligible families, 4 preview-ready, 33 discovered-only, 0 fully accepted at the #11 baseline. Radix remains internal only. #12 uses the workspace style operations with validated metadata-backed targets in the generic inspector and matrix. #13 owns native playground controls; #14 and #15 own CSS/native TSX delivery and consumer parity. No collaboration, cloud sync, legacy migration or comprehensive accessibility certification is provided.
