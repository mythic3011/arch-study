/**
 * Drag-to-draw timing diagram model and grader. Pure; no display concerns.
 *
 * Segments use the simulator's integer ticks. The board snaps drags to
 * DRAW_STEP_TICKS (0.1 unit); a segment drawn on the board is therefore always
 * a multiple of that step.
 *
 * Painting rules (DRAW_OVER_REPLACES): a new segment replaces whatever it
 * overlaps in the same row (overlapped segments are trimmed or removed), and
 * touching segments of the same row and type are merged into one.
 *
 * Grading compares exact (row, type, start, end) after merging touching
 * same-type segments on both sides, so one 0-2 box equals two boxes 0-1 | 1-2.
 */
import type { StateSegment } from "@domain/scheduling/state-simulator";
import { TICKS_PER_UNIT } from "@domain/scheduling/ticks";

export const DRAW_STEP_TICKS = TICKS_PER_UNIT / 10;

export function snapTick(tick: number, step: number = DRAW_STEP_TICKS): number {
  if (!Number.isFinite(tick)) throw new RangeError(`Tick must be finite, got ${tick}`);
  return Math.round(tick / step) * step;
}

/** Merges touching segments of the same row and type; result sorted by row order of first appearance, then start. */
export function normalizeSegments(segments: readonly StateSegment[]): StateSegment[] {
  const rowOrder: string[] = [];
  for (const segment of segments) if (!rowOrder.includes(segment.row)) rowOrder.push(segment.row);
  const sorted = [...segments].sort(
    (a, b) => rowOrder.indexOf(a.row) - rowOrder.indexOf(b.row) || a.start - b.start || a.end - b.end,
  );
  const merged: StateSegment[] = [];
  for (const segment of sorted) {
    const last = merged[merged.length - 1];
    if (last !== undefined && last.row === segment.row && last.type === segment.type && last.end >= segment.start) {
      merged[merged.length - 1] = { ...last, end: Math.max(last.end, segment.end) };
    } else {
      merged.push(segment);
    }
  }
  return merged;
}

export function paintSegment(
  segments: readonly StateSegment[],
  segment: StateSegment,
): StateSegment[] {
  const start = Math.min(segment.start, segment.end);
  const end = Math.max(segment.start, segment.end);
  if (start < 0) throw new RangeError(`Segment starts before 0: ${start}`);
  if (start === end) throw new RangeError("Segment has zero length");
  const kept: StateSegment[] = [];
  for (const existing of segments) {
    if (existing.row !== segment.row || existing.end <= start || existing.start >= end) {
      kept.push(existing);
      continue;
    }
    if (existing.start < start) kept.push({ ...existing, end: start });
    if (existing.end > end) kept.push({ ...existing, start: end });
  }
  kept.push({ row: segment.row, type: segment.type, start, end });
  return normalizeSegments(kept);
}

/** Removes the segment of `row` that contains `tick` (start <= tick < end), if any. */
export function eraseSegmentAt(segments: readonly StateSegment[], row: string, tick: number): StateSegment[] {
  return segments.filter((segment) => !(segment.row === row && segment.start <= tick && tick < segment.end));
}

export type DrawnSegmentStatus = "correct" | "missing";

export interface ExpectedSegmentResult {
  readonly segment: StateSegment;
  readonly status: DrawnSegmentStatus;
}

export interface TimingDrawingGrade {
  readonly results: readonly ExpectedSegmentResult[];
  /** Drawn segments that match no expected segment. */
  readonly extras: readonly StateSegment[];
  readonly correctCount: number;
  readonly expectedCount: number;
  readonly perfect: boolean;
}

const keyOf = (segment: StateSegment): string => `${segment.row}|${segment.type}|${segment.start}|${segment.end}`;

export function gradeTimingDrawing(expected: readonly StateSegment[], drawn: readonly StateSegment[]): TimingDrawingGrade {
  const want = normalizeSegments(expected);
  const got = normalizeSegments(drawn);
  const gotKeys = new Set(got.map(keyOf));
  const wantKeys = new Set(want.map(keyOf));
  const results = want.map((segment): ExpectedSegmentResult => ({
    segment,
    status: gotKeys.has(keyOf(segment)) ? "correct" : "missing",
  }));
  const extras = got.filter((segment) => !wantKeys.has(keyOf(segment)));
  const correctCount = results.filter((result) => result.status === "correct").length;
  return {
    results,
    extras,
    correctCount,
    expectedCount: want.length,
    perfect: correctCount === want.length && extras.length === 0,
  };
}
