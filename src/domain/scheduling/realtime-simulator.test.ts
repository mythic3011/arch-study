import { describe, expect, it } from "vitest";
import { simulateRealTime } from "./realtime-simulator";

const describeRow = (segments: readonly { row: string; start: number; end: number }[], row: string): string =>
  segments.filter((s) => s.row === row).map((s) => `${s.start / 100}-${s.end / 100}`).join(" ");

const classic = [
  { period: 4, execution: 2 },
  { period: 6, execution: 3 },
];

describe("simulateRealTime", () => {
  it("RM misses T2's first deadline at U = 1", () => {
    const result = simulateRealTime(classic, "rm", 12);
    expect(describeRow(result.segments, "T1")).toBe("0-2 4-6 8-10");
    expect(describeRow(result.segments, "T2")).toBe("2-4 6-8 10-11");
    expect(result.misses).toEqual([{ task: 1, deadline: 6 }]);
  });

  it("EDF meets every deadline at U = 1", () => {
    const result = simulateRealTime(classic, "edf", 12);
    expect(result.misses).toEqual([]);
    const busy = result.segments.reduce((sum, s) => sum + (s.end - s.start), 0);
    expect(busy).toBe(1200);
  });

  it("fixed priority follows the given priorities, not the periods", () => {
    const result = simulateRealTime(
      [
        { period: 4, execution: 1, priority: 2 },
        { period: 6, execution: 2, priority: 1 },
      ],
      "fp",
      12,
    );
    expect(describeRow(result.segments, "T2")).toBe("0-2 6-8");
    expect(describeRow(result.segments, "T1")).toBe("2-3 4-5 8-9");
    expect(result.misses).toEqual([]);
  });

  it("rejects bad input loudly", () => {
    expect(() => simulateRealTime([], "rm", 4)).toThrow(RangeError);
    expect(() => simulateRealTime([{ period: 3, execution: 4 }], "rm", 6)).toThrow(RangeError);
    expect(() => simulateRealTime([{ period: 3, execution: 1 }], "fp", 6)).toThrow(/priority/);
    expect(() => simulateRealTime([{ period: 3, execution: 1, priority: 1 }, { period: 3, execution: 1, priority: 1 }], "fp", 6)).toThrow(/unique/);
  });
});
