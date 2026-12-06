import { commitSnapshot, createSnapshotHistory, redoSnapshot, undoSnapshot } from "../editor/snapshot-history.ts";
import { editFoundation, type FoundationChange } from "../foundation/operations.ts";
import type { NativeMetadata } from "../style/metadata.ts";
import { createStyleOverrides, resetStyleOverride, setStyleOverride, type StyleOverride, type StyleTarget } from "../style/overrides.ts";
import { createWorkspace, workspaceCodec, type WorkspaceDocument } from "./document.ts";

export const workspaceStorageKey = "bambiui.studio.workspace.v1";
type StoragePort = Pick<Storage, "getItem" | "setItem" | "removeItem">;
type Status = "loading" | "empty" | "saved" | "invalid" | "read-failed" | "write-failed" | "conflict" | "unsaved";
type Persistence = Readonly<{ status: Status; message?: string; recoverable?: boolean }>;
const errorMessage = (error: unknown) => error instanceof Error ? error.message : "Unknown error.";

export function createWorkspaceSession(metadata: NativeMetadata, storage: () => StoragePort) {
  const codec = workspaceCodec(metadata);
  const listeners = new Set<() => void>();
  let history = createSnapshotHistory(createWorkspace());
  let observed: string | null | undefined;
  let persistence: Persistence = { status: "loading" };
  const snapshot = () => ({ document: history.present, canUndo: history.past.length > 0, canRedo: history.future.length > 0, persistence });
  const server = snapshot();
  let current = server;
  function publish() {
    current = snapshot();
    for (const listener of listeners) listener();
  }
  function load() {
    try { observed = storage().getItem(workspaceStorageKey); }
    catch { persistence = { status: "read-failed" }; return; }
    if (observed === null) { persistence = { status: "empty" }; return; }
    try {
      history = createSnapshotHistory(codec.parse(observed));
      persistence = { status: "saved" };
    } catch (error) {
      persistence = { status: "invalid", message: errorMessage(error), recoverable: true };
    }
  }
  function save(explicit = false) {
    if (observed === undefined || ["invalid", "conflict"].includes(persistence.status)) return;
    if (!explicit && ["unsaved", "write-failed"].includes(persistence.status)) return;
    const json = codec.serialize(history.present);
    try {
      const port = storage();
      if (port.getItem(workspaceStorageKey) !== observed) {
        persistence = { status: "conflict" };
        return;
      }
      if (observed !== json) port.setItem(workspaceStorageKey, json);
      observed = json;
      persistence = { status: "saved" };
    } catch {
      persistence = { status: "write-failed" };
    }
  }
  function update(next: typeof history) {
    if (next === history) return;
    history = next;
    save();
    publish();
  }
  function commit(next: WorkspaceDocument) {
    codec.serialize(next); // Enforce the persistence and import size limit before changing history.
    update(commitSnapshot(history, next));
  }
  return {
    getServerSnapshot: () => server,
    getSnapshot: () => current,
    subscribe(listener: () => void) {
      listeners.add(listener);
      if (persistence.status === "loading") { load(); publish(); }
      return () => { listeners.delete(listener); };
    },
    edit(change: FoundationChange) {
      commit({ ...history.present, foundation: editFoundation(history.present.foundation, change) });
    },
    setOverride(entry: StyleOverride) {
      commit({ ...history.present, styles: setStyleOverride(metadata, history.present.styles, entry) });
    },
    resetOverride(target: StyleTarget) {
      commit({ ...history.present, styles: resetStyleOverride(metadata, history.present.styles, target) });
    },
    resetStyles() { commit({ ...history.present, styles: createStyleOverrides() }); },
    undo() { update(undoSnapshot(history)); },
    redo() { update(redoSnapshot(history)); },
    importJson(json: string) { commit(codec.parse(json)); },
    exportJson() { return codec.serialize(history.present); },
    save() { save(true); publish(); },
    recoveryCopy() { return persistence.recoverable ? observed : undefined; },
    removeInvalidRecord() {
      if (!persistence.recoverable) return;
      try {
        const port = storage();
        if (port.getItem(workspaceStorageKey) !== observed) { persistence = { status: "conflict" }; }
        else {
          port.removeItem(workspaceStorageKey);
          observed = null;
          persistence = { status: "unsaved" };
        }
      } catch { persistence = { ...persistence, message: "Could not remove the stored record. It has not been replaced." }; }
      publish();
    },
  };
}
