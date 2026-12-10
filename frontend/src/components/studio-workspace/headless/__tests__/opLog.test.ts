import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { useOpLog } from "../opLog";

beforeEach(() => {
  useOpLog.getState().clear();
});

test("opLog: append records ai/direct/system entries in order", () => {
  const log = useOpLog.getState();
  const id1 = log.append({ label: "Remove dead air", kind: "ai" });
  log.append({ label: "Timeline edit", kind: "direct" });
  log.append({ label: "Ingest ready", kind: "system" });

  const { entries } = useOpLog.getState();
  assert.equal(entries.length, 3);
  assert.equal(entries[0].id, id1);
  assert.equal(entries[0].label, "Remove dead air");
  assert.equal(entries[0].kind, "ai");
  assert.equal(entries[0].undoable, true);
  assert.equal(entries[0].undone, false);
  assert.equal(entries[2].undoable, false); // system entries are not undoable
  assert.ok(entries.every((e) => typeof e.ts === "number" && e.ts > 0));
});

test("opLog: markLastUndone only affects newest entry of that kind", () => {
  const log = useOpLog.getState();
  log.append({ label: "AI one", kind: "ai" });
  log.append({ label: "Timeline edit", kind: "direct" });
  log.append({ label: "AI two", kind: "ai" });

  log.markLastUndone("ai");
  let entries = useOpLog.getState().entries;
  assert.equal(entries[0].undone, false);
  assert.equal(entries[1].undone, false);
  assert.equal(entries[2].undone, true);

  log.markLastUndone("direct");
  entries = useOpLog.getState().entries;
  assert.equal(entries[1].undone, true);

  // Second AI undo targets the older AI entry.
  log.markLastUndone("ai");
  entries = useOpLog.getState().entries;
  assert.equal(entries[0].undone, true);
});

test("opLog: clear empties the log", () => {
  const log = useOpLog.getState();
  log.append({ label: "AI edit", kind: "ai" });
  assert.equal(useOpLog.getState().entries.length, 1);
  log.clear();
  assert.equal(useOpLog.getState().entries.length, 0);
});
