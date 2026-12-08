/**
 * Dead-air plan computation — pure functions, no React/store imports.
 *
 * This mirrors, step for step, the REMOVE_SILENCES apply path in
 * `frontend/src/stores/editorStore.ts` (`dispatchAIActions`): same
 * filtering (finite, end > start, type !== "keep", length >= minSilenceSec),
 * same inward padding, same merge, same meaningful-keep derivation, same
 * 80% safety rail. The plan shown in the UI is therefore exactly what the
 * store will do on Apply — preview and execution cannot drift apart.
 *
 * Execution itself goes through the existing EP-001 `REMOVE_SILENCES`
 * capability via `applyAiEdits`; no new capability id, no backend change.
 */

export interface SilenceSegmentLike {
  start: number;
  end: number;
  type?: string;
}

export interface DeadAirWindow {
  start: number;
  end: number;
}

export type DeadAirRefusal =
  | "no_duration"
  | "no_silences"
  | "keep_too_short"
  | "over_80_percent";

export interface DeadAirPlan {
  ok: boolean;
  refusal: DeadAirRefusal | null;
  duration: number;
  /**
   * Filtered RAW silence spans (pre-padding, unmerged) — these are what we
   * send as the REMOVE_SILENCES payload `segments`, so the store re-runs its
   * own pad+merge and the result matches this plan exactly.
   */
  rawSegments: DeadAirWindow[];
  /** Padded + merged spans that will actually be removed (for display). */
  segments: DeadAirWindow[];
  /** Keep windows between silences (meaningful = >= 0.25s, as in the store). */
  keepWindows: DeadAirWindow[];
  removedSeconds: number;
  keepSeconds: number;
  minSilenceSec: number;
  paddingSec: number;
}

export const DEAD_AIR_DEFAULTS = {
  minSilenceSec: 0.6,
  paddingSec: 0.08,
} as const;

/** Minimum keep-window length the store treats as meaningful. */
const MIN_MEANINGFUL_KEEP_SEC = 0.25;
/** Store safety rail: never remove more than 80% of the video. */
const MIN_KEEP_FRACTION = 0.2;

export interface DeadAirOptions {
  minSilenceSec?: number;
  paddingSec?: number;
}

export function computeDeadAirPlan(
  rawSegments: readonly SilenceSegmentLike[],
  duration: number,
  opts: DeadAirOptions = {},
): DeadAirPlan {
  const minSilenceSec = opts.minSilenceSec ?? DEAD_AIR_DEFAULTS.minSilenceSec;
  const paddingSec = opts.paddingSec ?? DEAD_AIR_DEFAULTS.paddingSec;

  const empty = (refusal: DeadAirRefusal): DeadAirPlan => ({
    ok: false,
    refusal,
    duration: Number.isFinite(duration) ? duration : 0,
    rawSegments: [],
    segments: [],
    keepWindows: [],
    removedSeconds: 0,
    keepSeconds: 0,
    minSilenceSec,
    paddingSec,
  });

  if (!duration || !Number.isFinite(duration) || duration <= 0) {
    return empty("no_duration");
  }

  // 1) Filter — identical predicates to the store apply path.
  const filtered = rawSegments
    .map((s) => ({ start: Number(s.start), end: Number(s.end), type: s.type }))
    .filter((s) => {
      if (!Number.isFinite(s.start) || !Number.isFinite(s.end)) return false;
      if (s.end <= s.start) return false;
      if (s.type === "keep") return false;
      return s.end - s.start >= minSilenceSec;
    })
    .sort((a, b) => a.start - b.start);

  // 2) Pad inward + clamp to [0, duration], drop empties — as the store does.
  const padded = filtered
    .map((s) => ({
      start: Math.max(0, s.start + paddingSec),
      end: Math.min(duration, s.end - paddingSec),
    }))
    .filter((s) => s.end > s.start)
    .sort((a, b) => a.start - b.start);

  if (!padded.length) {
    return empty("no_silences");
  }

  // 3) Merge overlapping padded intervals.
  const merged: DeadAirWindow[] = [];
  for (const sil of padded) {
    const last = merged[merged.length - 1];
    if (last && sil.start <= last.end) {
      last.end = Math.max(last.end, sil.end);
    } else {
      merged.push({ ...sil });
    }
  }

  // 4) Keep ranges = timeline minus silence gaps (store: gap > 0.05 kept).
  const keeps: DeadAirWindow[] = [];
  let cursor = 0;
  for (const sil of merged) {
    if (sil.start > cursor + 0.05) {
      keeps.push({ start: cursor, end: sil.start });
    }
    cursor = Math.max(cursor, sil.end);
  }
  if (cursor < duration - 0.05) {
    keeps.push({ start: cursor, end: duration });
  }

  const meaningful = keeps.filter((k) => k.end - k.start >= MIN_MEANINGFUL_KEEP_SEC);
  if (!meaningful.length) {
    return empty("keep_too_short");
  }

  const keepSeconds = meaningful.reduce((acc, k) => acc + (k.end - k.start), 0);
  if (keepSeconds < duration * MIN_KEEP_FRACTION) {
    return empty("over_80_percent");
  }

  return {
    ok: true,
    refusal: null,
    duration,
    rawSegments: filtered.map(({ start, end }) => ({ start, end })),
    segments: merged,
    keepWindows: meaningful,
    removedSeconds: merged.reduce((acc, s) => acc + (s.end - s.start), 0),
    keepSeconds,
    minSilenceSec,
    paddingSec,
  };
}

/**
 * Build the wire-format REMOVE_SILENCES action for `applyAiEdits`.
 * Segments are the RAW filtered spans; the store pads/merges/filters again,
 * guaranteeing plan == execution.
 */
export function buildRemoveSilencesAction(plan: DeadAirPlan): {
  type: "REMOVE_SILENCES";
  min_silence_sec: number;
  padding_sec: number;
  segments: DeadAirWindow[];
} {
  return {
    type: "REMOVE_SILENCES",
    min_silence_sec: plan.minSilenceSec,
    padding_sec: plan.paddingSec,
    segments: plan.rawSegments,
  };
}
