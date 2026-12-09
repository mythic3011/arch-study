import { describe, expect, it } from "vitest";
import { RandomSource } from "@domain/shared/numbers";
import { simulateRealTime } from "@domain/scheduling/realtime-simulator";
import { createRealTimeDrawingQuestion } from "./realtime-drawing-question";

function seeded(seed: number): RandomSource {
  let state = seed;
  // Warm up: the first LCG outputs of small seeds are all close to 0.
  for (let i = 0; i < 8; i += 1) state = (state * 1664525 + 1013904223) % 4294967296;
  return new RandomSource(() => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  });
}

describe("createRealTimeDrawingQuestion", () => {
  it("is deterministic for a seed", () => {
    expect(createRealTimeDrawingQuestion(seeded(9))).toEqual(createRealTimeDrawingQuestion(seeded(9)));
  });

  it("always generates, covers all policies, and mixes met / missed outcomes", () => {
    const policies = new Set<string>();
    const outcomes = new Set<boolean>();
    for (let seed = 1; seed <= 300; seed += 1) {
      const q = createRealTimeDrawingQuestion(seeded(seed));
      policies.add(q.policy);
      outcomes.add(q.allDeadlinesMet);
      expect(q.horizon).toBeLessThanOrEqual(24);
      expect(q.schedule.segments.length).toBeGreaterThan(0);
      if (q.policy === "fp") expect(new Set(q.tasks.map((t) => t.priority)).size).toBe(q.tasks.length);
    }
    expect([...policies].sort()).toEqual(["edf", "fp", "rm"]);
    expect(outcomes.size).toBe(2);
  });

  it("sometimes uses a deadline shorter than the period and grades misses against it", () => {
    let shortCount = 0;
    for (let seed = 1; seed <= 300; seed += 1) {
      const q = createRealTimeDrawingQuestion(seeded(seed));
      q.tasks.forEach((t) => {
        const d = t.deadline ?? t.period;
        expect(d).toBeGreaterThanOrEqual(t.execution);
        expect(d).toBeLessThanOrEqual(t.period);
      });
      if (!q.tasks.some((t) => t.deadline !== undefined && t.deadline < t.period)) continue;
      shortCount += 1;
      expect(q.schedule).toEqual(simulateRealTime(q.tasks, q.policy, q.horizon));
      for (const miss of q.schedule.misses) {
        const task = q.tasks[miss.task];
        const d = task?.deadline ?? task?.period ?? 0;
        const period = task?.period ?? 1;
        expect((miss.deadline - d) % period).toBe(0);
      }
    }
    expect(shortCount).toBeGreaterThan(60);
    expect(shortCount).toBeLessThan(240);
  });
});
