import { create } from "zustand";

/**
 * Unified client op log for the Studio workspace (M7).
 *
 * Append-only session mirror of REAL store transitions — it records what
 * actually happened, never what was intended:
 *  - "ai"      → an `applyAiEdits` batch pushed an AI snapshot
 *                (label comes from the snapshot itself, e.g. "Remove dead air")
 *  - "direct"  → a timeline op pushed onto the clip undo stack
 *                (split/delete/drag performed through the timeline)
 *  - "system"  → workspace-level events (ingest ready, session reset)
 *
 * Undo stays delegated to the owning stacks in `editorStore`
 * (`undoAiEdit` / `undo`); this log only mirrors stack growth/shrinkage so
 * the UI can show one chronological history across both systems. When the
 * EP-002 Kernel flag is on, server events remain authoritative — this is
 * the client-side mirror, labeled as such in the UI.
 */

export type OpLogKind = "ai" | "direct" | "system";

export interface OpLogEntry {
  id: string;
  /** Epoch ms when the transition was observed. */
  ts: number;
  label: string;
  kind: OpLogKind;
  undoable: boolean;
  /** True once the corresponding stack entry has been undone. */
  undone: boolean;
}

export interface OpLogAppendInput {
  label: string;
  kind: OpLogKind;
  undoable?: boolean;
}

interface OpLogState {
  entries: OpLogEntry[];
  append: (entry: OpLogAppendInput) => string;
  /** Mark the newest not-yet-undone entry of `kind` as undone. */
  markLastUndone: (kind: OpLogKind) => void;
  clear: () => void;
}

const MAX_ENTRIES = 200;

let counter = 0;
function nextId(): string {
  counter += 1;
  return `op-${Date.now().toString(36)}-${counter}`;
}

export const useOpLog = create<OpLogState>((set) => ({
  entries: [],

  append: (entry) => {
    const id = nextId();
    const full: OpLogEntry = {
      id,
      ts: Date.now(),
      label: entry.label,
      kind: entry.kind,
      undoable: entry.undoable ?? entry.kind !== "system",
      undone: false,
    };
    set((s) => ({
      entries:
        s.entries.length >= MAX_ENTRIES
          ? [...s.entries.slice(s.entries.length - MAX_ENTRIES + 1), full]
          : [...s.entries, full],
    }));
    return id;
  },

  markLastUndone: (kind) =>
    set((s) => {
      for (let i = s.entries.length - 1; i >= 0; i -= 1) {
        const e = s.entries[i];
        if (e.kind === kind && e.undoable && !e.undone) {
          const entries = s.entries.slice();
          entries[i] = { ...e, undone: true };
          return { entries };
        }
      }
      return s;
    }),

  clear: () => set({ entries: [] }),
}));
