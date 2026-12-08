"use client";

/**
 * Unified op log UI (M7). Displays the client mirror maintained by
 * `useStudioWorkspace` from real editorStore stack transitions.
 * Server Kernel events (EP-002) remain authoritative when enabled;
 * this list is the local session history, labeled as such.
 */

import { History, Undo2 } from "lucide-react";
import { cn } from "@/lib/utils";
import type { OpLogEntry } from "./opLog";

interface OpLogPanelProps {
  entries: OpLogEntry[];
  canUndo: boolean;
  onUndo: () => void;
}

const KIND_LABEL: Record<OpLogEntry["kind"], string> = {
  ai: "AI",
  direct: "Timeline",
  system: "System",
};

const KIND_CLASS: Record<OpLogEntry["kind"], string> = {
  ai: "bg-primary/10 text-primary border-primary/30",
  direct: "bg-accent/15 text-accent-foreground border-accent/30",
  system: "bg-muted text-muted-foreground border-border",
};

function formatClock(ts: number): string {
  const d = new Date(ts);
  return d.toLocaleTimeString([], { hour12: false });
}

export function OpLogPanel({ entries, canUndo, onUndo }: OpLogPanelProps) {
  const newestFirst = [...entries].reverse();

  return (
    <section aria-label="Edit history" className="flex h-full min-h-0 flex-col">
      <div className="flex items-center gap-2 px-3 pt-3 pb-2">
        <History className="h-4 w-4 text-primary" aria-hidden />
        <h3 className="text-sm font-semibold">Edit history</h3>
        <span className="text-[10px] uppercase tracking-widest text-muted-foreground">
          this session
        </span>
        <button
          type="button"
          disabled={!canUndo}
          onClick={onUndo}
          className="ml-auto inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-border px-2.5 text-xs font-semibold disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Undo2 className="h-3.5 w-3.5" aria-hidden />
          Undo
        </button>
      </div>

      {newestFirst.length === 0 ? (
        <p className="px-3 pb-3 text-xs leading-relaxed text-muted-foreground" role="status">
          No edits yet this session. AI batches and timeline edits will
          appear here as one history.
        </p>
      ) : (
        <ol className="min-h-0 flex-1 space-y-1 overflow-y-auto px-3 pb-3">
          {newestFirst.map((e) => (
            <li
              key={e.id}
              className={cn(
                "flex items-center gap-2 rounded-lg border border-border/60 bg-card px-2 py-1.5",
                e.undone && "opacity-45",
              )}
            >
              <span
                className={cn(
                  "shrink-0 rounded-full border px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider",
                  KIND_CLASS[e.kind],
                )}
              >
                {KIND_LABEL[e.kind]}
              </span>
              <span
                className={cn(
                  "min-w-0 flex-1 truncate text-xs font-medium",
                  e.undone && "line-through",
                )}
              >
                {e.label}
              </span>
              {e.undone ? (
                <span className="shrink-0 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                  undone
                </span>
              ) : (
                <time
                  dateTime={new Date(e.ts).toISOString()}
                  className="shrink-0 text-[10px] tabular-nums text-muted-foreground"
                >
                  {formatClock(e.ts)}
                </time>
              )}
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
