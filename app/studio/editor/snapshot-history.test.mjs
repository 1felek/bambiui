import assert from "node:assert/strict";
import test from "node:test";
import { commitSnapshot, createSnapshotHistory, redoSnapshot, undoSnapshot } from "./snapshot-history.ts";

test("session history bounds snapshots and travels in commit order", () => {
  assert.equal(createSnapshotHistory(0).limit, 50);
  for (const limit of [0, 101, 1.5, Infinity, NaN]) {
    assert.throws(() => createSnapshotHistory(0, limit), /limit/);
  }
  let history = createSnapshotHistory(0, 2);
  assert.equal(undoSnapshot(history), history);
  assert.equal(redoSnapshot(history), history);
  for (const value of [1, 2, 3]) history = commitSnapshot(history, value);
  assert.deepEqual(history.past, [1, 2]);
  history = undoSnapshot(undoSnapshot(history));
  assert.equal(history.present, 1);
  assert.deepEqual(history.future, [2, 3]);
  assert.equal(undoSnapshot(history), history);
  assert.equal(redoSnapshot(history).present, 2);
  assert.equal(redoSnapshot(redoSnapshot(history)).present, 3);
});

test("reordered object keys are a no-op with redo intact; array order is meaningful", () => {
  const original = createSnapshotHistory({ nested: { x: 1, y: 2 }, list: [1, 2] });
  const undone = undoSnapshot(commitSnapshot(original, { ...original.present, list: [3] }));
  const same = commitSnapshot(undone, { list: [1, 2], nested: { y: 2, x: 1 } });
  assert.equal(same, undone);
  assert.deepEqual(redoSnapshot(same).present.list, [3]);
  const fork = commitSnapshot(same, { ...same.present, list: [2, 1] });
  assert.equal(redoSnapshot(fork), fork);
  assert.deepEqual(undoSnapshot(fork).present, original.present);
});

test("initial, committed and restored snapshots are detached", () => {
  const input = { nested: { value: 0 } };
  const initial = createSnapshotHistory(input);
  input.nested.value = 99;
  const draft = { nested: { value: 1 } };
  const committed = commitSnapshot(initial, draft);
  draft.nested.value = 99;
  const undone = undoSnapshot(committed);
  const redone = redoSnapshot(undone);
  assert.equal(initial.present.nested.value, 0);
  assert.equal(committed.present.nested.value, 1);
  assert.deepEqual(undone.present, initial.present);
  assert.deepEqual(redone.present, committed.present);
  assert.notEqual(initial.present.nested, committed.past[0].nested);
  assert.notEqual(undone.present.nested, committed.past[0].nested);
  assert.notEqual(redone.present.nested, undone.future[0].nested);
});
