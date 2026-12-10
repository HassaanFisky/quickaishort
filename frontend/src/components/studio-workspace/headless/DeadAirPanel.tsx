"use client";

/**
 * "Remove dead air" vertical slice UI (M8).
 *
 * Renders the REAL plan computed from `editorStore.silenceSegments` —
 * counts and seconds come from detected silence, never invented. Apply
 * executes through the existing EP-001 REMOVE_SILENCES path
 * (`applyAiEdits`), which snapshots first, so Undo always works.
 * Refusals (no duration / no silences / safety rails) are shown honestly
 * instead of a fake-disabled success state.
 */

import { AudioLines, Scissors, Undo2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatTime } from "@/lib/utils/formatTime";
import type { DeadAirPlan } from "./deadAir";

interface DeadAirPanelProps {
  plan: DeadAirPlan;
  onApply: () => boolean;
  canUndo: boolean;
  onUndo: () => void;
  /** "bar" = compact desktop footer strip; "sheet" = mobile Ops surface. */
  variant?: "bar" | "sheet";
}

const REFUSAL_COPY: Record<NonNullable<DeadAirPlan["refusal"]>, string> = {
  no_duration: "Load a video first — dead-air removal needs a detected duration.",
  no_silences:
    "No silence gaps detected yet. Run analysis (or silence detection) first.",
  keep_too_short: "Refused: removal would leave almost nothing playable.",
  over_80_percent:
    "Refused by the 80% safety rail: removal would cut more than 80% of the video.",
};

export function DeadAirPanel({
  plan,
  onApply,
  canUndo,
  onUndo,
  variant = "bar",
}: DeadAirPanelProps) {
  const isSheet = variant === "sheet";
  const resultDuration = Math.max(0, plan.keepSeconds);

  return (
    <section
      aria-label="Remove dead air"
      className={cn(
        "flex flex-col gap-2",
        isSheet ? "p-4" : "p-3",
      )}
    >
      <div className="flex items-center gap-2">
        <AudioLines className="h-4 w-4 text-primary" aria-hidden />
        <h3 className="text-sm font-semibold">Remove dead air</h3>
        <span className="ml-auto text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
          Preview → Apply
        </span>
      </div>

      {plan.ok ? (
        <dl
          className={cn(
            "grid text-muted-foreground",
            isSheet ? "grid-cols-3 gap-2 text-center" : "grid-cols-3 gap-2",
          )}
        >
          <div>
            <dt className="text-[10px] uppercase tracking-wider">Gaps</dt>
            <dd className="text-base font-bold text-foreground">
              {plan.segments.length}
            </dd>
          </div>
          <div>
            <dt className="text-[10px] uppercase tracking-wider">Removed</dt>
            <dd className="text-base font-bold text-foreground">
              {formatTime(plan.removedSeconds)}
            </dd>
          </div>
          <div>
            <dt className="text-[10px] uppercase tracking-wider">Result</dt>
            <dd className="text-base font-bold text-foreground">
              {formatTime(resultDuration)}
            </dd>
          </div>
        </dl>
      ) : (
        <p className="text-xs leading-relaxed text-muted-foreground" role="status">
          {plan.refusal ? REFUSAL_COPY[plan.refusal] : "Nothing to remove."}
        </p>
      )}

      {plan.ok && isSheet && (
        <p className="text-xs text-muted-foreground">
          Removes {plan.segments.length} silent gap
          {plan.segments.length === 1 ? "" : "s"} (
          {formatTime(plan.removedSeconds)} total). The timeline updates
          immediately and the edit is undoable.
        </p>
      )}

      <div className="flex items-center gap-2">
        <button
          type="button"
          disabled={!plan.ok}
          onClick={() => onApply()}
          className={cn(
            "inline-flex items-center justify-center gap-2 rounded-xl bg-primary font-semibold text-primary-foreground transition-opacity disabled:cursor-not-allowed disabled:opacity-40",
            isSheet ? "min-h-[48px] flex-1 px-4 text-sm" : "min-h-[40px] px-3 text-xs",
          )}
        >
          <Scissors className="h-4 w-4" aria-hidden />
          Remove silence
        </button>
        <button
          type="button"
          disabled={!canUndo}
          onClick={onUndo}
          className={cn(
            "inline-flex items-center justify-center gap-2 rounded-xl border border-border font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-40",
            isSheet ? "min-h-[48px] px-4 text-sm" : "min-h-[40px] px-3 text-xs",
          )}
        >
          <Undo2 className="h-4 w-4" aria-hidden />
          Undo
        </button>
      </div>
    </section>
  );
}
