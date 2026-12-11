import { describe, expect, it } from "vitest";
import { simulateRealTime } from "./realtime-simulator";
import { RealTimeCapacityStrategy, rmsUtilisationBound, type PeriodicTask } from "./schedulingService";

const tasks: readonly PeriodicTask[] = [
  { period: 20, execution: 10, deadline: 20 },
  { period: 30, execution: 14, deadline: 30 },
];

describe("RMS utilisation bound (Liu & Layland)", () => {
  it("bound for n=2 is 0.828 and n=1 is 1", () => {
    expect(rmsUtilisationBound(2)).toBeCloseTo(0.8284, 4);
    expect(rmsUtilisationBound(1)).toBe(1);
    expect(() => rmsUtilisationBound(0)).toThrow(RangeError);
  });

  it("T1(20,10) T2(30,14): U=0.967 > bound, RMS not guaranteed, EDF schedulable", () => {
    const result = new RealTimeCapacityStrategy().calculate(tasks);
    expect(result.totalUtilisation.toFixed(3)).toBe("0.967");
    expect(result.rmsBound.toFixed(3)).toBe("0.828");
    expect(result.rmsGuaranteed).toBe(false);
    expect(result.edfSchedulable).toBe(true);
  });

  it("RMS simulation: T2 misses its deadline at t = 30; EDF has no miss", () => {
    const rms = simulateRealTime(tasks, "rm", 60);
    expect(rms.misses[0]).toEqual({ task: 1, deadline: 30 });
    expect(simulateRealTime(tasks, "edf", 60).misses).toEqual([]);
  });
});
