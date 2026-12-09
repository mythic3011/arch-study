import { describe, expect, it } from "vitest";
import { RandomSource } from "@domain/shared/numbers";
import { simulateRealTime } from "@domain/scheduling/realtime-simulator";
import { gradeCalc, type CalcQuestion } from "./calc-question";
import { createRealTimeJudgementQuestion, rmBound } from "./realtime-judgement-question";

function seeded(seed: number): RandomSource {
  let state = seed >>> 0;
  const next = () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 2 ** 32;
  };
  for (let i = 0; i < 8; i += 1) next();
  return new RandomSource(next);
}

const answersOf = (q: CalcQuestion): Record<string, string> => Object.fromEntries(q.fields.map((f) => [f.key, f.display]));

describe("real-time judgement", () => {
  it("RM bound matches the textbook values", () => {
    expect(rmBound(1)).toBeCloseTo(1, 6);
    expect(rmBound(2)).toBeCloseTo(0.8284, 3);
    expect(rmBound(3)).toBeCloseTo(0.7798, 3);
  });

  it("simulator honours a relative deadline shorter than the period", () => {
    const ok = simulateRealTime([{ period: 10, execution: 3, deadline: 5 }], "edf", 10);
    expect(ok.misses).toEqual([]);
    const late = simulateRealTime([{ period: 10, execution: 3, deadline: 5 }, { period: 10, execution: 4, deadline: 4 }], "rm", 10);
    expect(late.misses.length).toBeGreaterThan(0);
    expect(() => simulateRealTime([{ period: 10, execution: 3, deadline: 2 }], "edf", 10)).toThrow(/deadline/);
  });

  it("is deterministic, grades its own answers perfect, and shows varied verdicts", () => {
    const verdicts = new Set<string>();
    for (let seed = 1; seed <= 300; seed += 1) {
      const q = createRealTimeJudgementQuestion(seeded(seed));
      expect(createRealTimeJudgementQuestion(seeded(seed)), `seed ${seed}`).toEqual(q);
      const grade = gradeCalc(q, answersOf(q));
      expect(grade.correctCount, `seed ${seed}`).toBe(grade.total);
      const d = (k: string) => q.fields.find((f) => f.key === k)?.display;
      verdicts.add(`${d("edf")}/${d("rm")}`);
    }
    expect(verdicts.has("Yes/Yes") && verdicts.has("Yes/No") && verdicts.has("No/No")).toBe(true);
  });
});
