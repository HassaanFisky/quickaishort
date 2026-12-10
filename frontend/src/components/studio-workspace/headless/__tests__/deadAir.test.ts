import { test } from "node:test";
import assert from "node:assert/strict";
import {
  buildRemoveSilencesAction,
  computeDeadAirPlan,
} from "../deadAir";

function approx(actual: number, expected: number, msg?: string) {
  assert.ok(
    Math.abs(actual - expected) < 1e-9,
    msg ?? `expected ${actual} ≈ ${expected}`,
  );
}

test("deadAir: no_duration when duration is 0/missing", () => {
  const plan = computeDeadAirPlan([{ start: 1, end: 3 }], 0);
  assert.equal(plan.ok, false);
  assert.equal(plan.refusal, "no_duration");
});

test("deadAir: no_silences when nothing detected", () => {
  const plan = computeDeadAirPlan([], 60);
  assert.equal(plan.ok, false);
  assert.equal(plan.refusal, "no_silences");
});

test("deadAir: basic plan pads inward and totals removed seconds", () => {
  const plan = computeDeadAirPlan(
    [
      { start: 5, end: 7 },
      { start: 20, end: 21 },
      { start: 40, end: 44 },
    ],
    60,
  );
  assert.equal(plan.ok, true);
  assert.equal(plan.refusal, null);
  assert.equal(plan.segments.length, 3);
  // Padded inward by 0.08 on each side.
  approx(plan.segments[0].start, 5.08);
  approx(plan.segments[0].end, 6.92);
  approx(plan.segments[1].start, 20.08);
  approx(plan.segments[1].end, 20.92);
  approx(plan.segments[2].start, 40.08);
  approx(plan.segments[2].end, 43.92);
  // Removed: 1.84 + 0.84 + 3.84 = 6.52
  approx(plan.removedSeconds, 6.52);
  approx(plan.keepSeconds, 53.48);
  assert.equal(plan.keepWindows.length, 4);
});

test("deadAir: 'keep' typed segments are never removed", () => {
  const plan = computeDeadAirPlan([{ start: 5, end: 7, type: "keep" }], 60);
  assert.equal(plan.ok, false);
  assert.equal(plan.refusal, "no_silences");
});

test("deadAir: silences shorter than min_silence_sec are filtered", () => {
  const plan = computeDeadAirPlan([{ start: 5, end: 5.3 }], 60);
  assert.equal(plan.ok, false);
  assert.equal(plan.refusal, "no_silences");
});

test("deadAir: overlapping silences merge after padding", () => {
  const plan = computeDeadAirPlan(
    [
      { start: 5, end: 7 },
      { start: 6, end: 8 },
    ],
    60,
  );
  assert.equal(plan.ok, true);
  assert.equal(plan.segments.length, 1);
  approx(plan.segments[0].start, 5.08);
  approx(plan.segments[0].end, 7.92);
});

test("deadAir: refuses when removal would cut more than 80%", () => {
  const plan = computeDeadAirPlan([{ start: 0.5, end: 9 }], 10);
  assert.equal(plan.ok, false);
  assert.equal(plan.refusal, "over_80_percent");
});

test("deadAir: refuses when no meaningful keep window remains", () => {
  const plan = computeDeadAirPlan([{ start: 0, end: 4.9 }], 5);
  assert.equal(plan.ok, false);
  assert.equal(plan.refusal, "keep_too_short");
});

test("deadAir: action payload carries RAW filtered segments + defaults", () => {
  const plan = computeDeadAirPlan(
    [
      { start: 5, end: 7 },
      { start: 6, end: 8 },
      { start: 30, end: 30.2 }, // below min silence — filtered out
    ],
    60,
  );
  assert.equal(plan.ok, true);
  const action = buildRemoveSilencesAction(plan);
  assert.equal(action.type, "REMOVE_SILENCES");
  assert.equal(action.min_silence_sec, 0.6);
  assert.equal(action.padding_sec, 0.08);
  // Raw (pre-padding, unmerged) so the store re-derives plan-identical cuts.
  assert.deepEqual(action.segments, [
    { start: 5, end: 7 },
    { start: 6, end: 8 },
  ]);
});
