import { describe, expect, it } from "vitest";
import { RandomSource } from "@domain/shared/numbers";
import { createGanttDrawingQuestion, gradeAverages } from "./gantt-drawing-question";

function seeded(seed: number): RandomSource {
  let state = seed;
  return new RandomSource(() => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  });
}

describe("createGanttDrawingQuestion", () => {
  it("is deterministic and varies across seeds", () => {
    expect(createGanttDrawingQuestion(seeded(5))).toEqual(createGanttDrawingQuestion(seeded(5)));
    const tables = new Set(Array.from({ length: 30 }, (_, i) => JSON.stringify(createGanttDrawingQuestion(seeded(i + 1)).processes)));
    expect(tables.size).toBeGreaterThan(20);
  });

  it("covers every service unit exactly once, with no overlap, for all algorithms", () => {
    const seen = new Set<string>();
    for (let seed = 1; seed <= 400; seed += 1) {
      const q = createGanttDrawingQuestion(seeded(seed));
      seen.add(q.algorithm);
      const sorted = [...q.expected].sort((a, b) => a.start - b.start);
      sorted.forEach((s, i) => {
        if (i > 0) expect(s.start, `seed ${seed}`).toBeGreaterThanOrEqual(sorted[i - 1]!.end);
      });
      for (const p of q.processes) {
        const total = q.expected.filter((s) => s.row === p.id).reduce((sum, s) => sum + (s.end - s.start), 0);
        expect(total, `seed ${seed} ${p.id}`).toBe(p.service * 100);
      }
    }
    expect([...seen].sort()).toEqual(["fcfs", "hrrn", "rr", "spn"]);
  });
});

describe("gradeAverages", () => {
  it("accepts answers within 0.01 and rejects blanks", () => {
    const q = createGanttDrawingQuestion(seeded(2));
    const ok = gradeAverages(q, { turnaround: q.schedule.averageTurnaround + 0.005, waiting: q.schedule.averageWaiting });
    expect(ok).toEqual({ turnaroundCorrect: true, waitingCorrect: true });
    expect(gradeAverages(q, { turnaround: null, waiting: Number.NaN })).toEqual({ turnaroundCorrect: false, waitingCorrect: false });
  });
});
