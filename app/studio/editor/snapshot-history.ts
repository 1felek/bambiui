export type SnapshotHistory<T> = Readonly<{
  present: T;
  past: readonly T[];
  future: readonly T[];
  limit: number;
}>;

/** Session history for caller-validated JSON data. Treat returned snapshots as read-only. */
export function createSnapshotHistory<T>(snapshot: T, limit = 50): SnapshotHistory<T> {
  if (!Number.isInteger(limit) || limit < 1 || limit > 100) throw new Error("history: limit must be an integer from 1 to 100");
  return { present: structuredClone(snapshot), past: [], future: [], limit };
}

const fingerprint = (snapshot: unknown) => JSON.stringify(snapshot, (_key, value) =>
  value && typeof value === "object" && !Array.isArray(value)
    ? Object.fromEntries(Object.entries(value).sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0))
    : value,
);

/** Commit only after validation succeeds. Equivalent JSON objects keep redo, regardless of key order. */
export function commitSnapshot<T>(history: SnapshotHistory<T>, snapshot: T): SnapshotHistory<T> {
  if (fingerprint(snapshot) === fingerprint(history.present)) return history;
  return structuredClone({
    ...history,
    present: snapshot,
    past: [...history.past, history.present].slice(-history.limit),
    future: [],
  });
}

export function undoSnapshot<T>(history: SnapshotHistory<T>): SnapshotHistory<T> {
  if (!history.past.length) return history;
  return structuredClone({
    ...history,
    present: history.past[history.past.length - 1],
    past: history.past.slice(0, -1),
    future: [history.present, ...history.future].slice(0, history.limit),
  });
}

export function redoSnapshot<T>(history: SnapshotHistory<T>): SnapshotHistory<T> {
  if (!history.future.length) return history;
  return structuredClone({
    ...history,
    present: history.future[0],
    past: [...history.past, history.present].slice(-history.limit),
    future: history.future.slice(1),
  });
}
