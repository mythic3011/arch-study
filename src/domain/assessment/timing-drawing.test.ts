import { describe, expect, it } from "vitest";
import type { StateSegment } from "@domain/scheduling/state-simulator";
import { eraseSegmentAt, gradeTimingDrawing, normalizeSegments, paintSegment, snapTick } from "./timing-drawing";

const seg = (row: string, type: StateSegment["type"], start: number, end: number): StateSegment => ({ row, type, start, end });

describe("snapTick", () => {
  it("snaps to 0.1 unit (10 ticks)", () => {
    expect(snapTick(134)).toBe(130);
    expect(snapTick(135)).toBe(140);
    expect(snapTick(0)).toBe(0);
    expect(() => snapTick(Number.NaN)).toThrow(RangeError);
  });
});

describe("paintSegment", () => {
  it("replaces overlapped parts in the same row only", () => {
    const base = [seg("P1", "run", 0, 300), seg("P2", "run", 0, 300)];
    const painted = paintSegment(base, seg("P1", "syscall", 100, 200));
    expect(painted).toEqual([seg("P1", "run", 0, 100), seg("P1", "syscall", 100, 200), seg("P1", "run", 200, 300), seg("P2", "run", 0, 300)]);
  });

  it("accepts reversed drags and merges touching same-type segments", () => {
    const painted = paintSegment([seg("P1", "run", 0, 100)], seg("P1", "run", 200, 100));
    expect(painted).toEqual([seg("P1", "run", 0, 200)]);
  });

  it("rejects zero-length or negative segments", () => {
    expect(() => paintSegment([], seg("P1", "run", 100, 100))).toThrow(/zero length/);
    expect(() => paintSegment([], seg("P1", "run", -10, 50))).toThrow(RangeError);
  });
});

describe("eraseSegmentAt", () => {
  it("removes the segment under the tick", () => {
    const base = [seg("P1", "run", 0, 100), seg("P1", "run", 200, 300)];
    expect(eraseSegmentAt(base, "P1", 250)).toEqual([seg("P1", "run", 0, 100)]);
    expect(eraseSegmentAt(base, "P1", 100)).toEqual(base);
    expect(eraseSegmentAt(base, "P2", 50)).toEqual(base);
  });
});

describe("gradeTimingDrawing", () => {
  const expected = [seg("P1", "run", 0, 100), seg("P1", "syscall", 100, 430), seg("P2", "run", 100, 200)];

  it("is perfect for an exact drawing, ignoring how boxes are split", () => {
    const drawn = [seg("P2", "run", 100, 150), seg("P2", "run", 150, 200), seg("P1", "run", 0, 100), seg("P1", "syscall", 100, 430)];
    const grade = gradeTimingDrawing(expected, drawn);
    expect(grade.perfect).toBe(true);
    expect(grade.correctCount).toBe(3);
  });

  it("reports missing, wrong-type and extra segments", () => {
    const drawn = [seg("P1", "run", 0, 100), seg("P1", "event", 100, 430), seg("P3", "run", 0, 50)];
    const grade = gradeTimingDrawing(expected, drawn);
    expect(grade.results.map((r) => r.status)).toEqual(["correct", "missing", "missing"]);
    expect(grade.extras).toEqual([seg("P1", "event", 100, 430), seg("P3", "run", 0, 50)]);
    expect(grade.perfect).toBe(false);
  });

  it("normalizes unsorted input", () => {
    expect(normalizeSegments([seg("B", "run", 100, 200), seg("A", "run", 0, 50)]).map((s) => s.row)).toEqual(["B", "A"]);
  });
});
