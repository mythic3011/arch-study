import { describe, expect, it } from "vitest";
import { RandomSource } from "@domain/shared/numbers";
import { gradeCalc, type CalcQuestion } from "./calc-question";
import { createPipelineAnalysisQuestion, firstOperationsWithGap, pipelinedTime, pipelineSpeedup, splitSlowestStage } from "./pipeline-analysis-questions";

function seeded(seed: number): RandomSource {
  let state = seed >>> 0;
  const next = () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 2 ** 32;
  };
  for (let i = 0; i < 8; i += 1) next();
  return new RandomSource(next);
}

describe("pipeline analysis", () => {
  it("computes a worked example", () => {
    // stages 2,3,4: total 9, slowest 4
    expect(pipelinedTime([2, 3, 4], 100)).toBe(9 + 99 * 4);
    expect(pipelineSpeedup([2, 3, 4], 9, 100)).toBeCloseTo(900 / 405, 6);
    expect(splitSlowestStage([2, 3, 4])).toEqual([2, 3, 2, 2]);
    // P: 9 + 4(n-1), Q: 9 + 3(n-1) -> gap n-1 >= 3 -> n = 4
    expect(firstOperationsWithGap([2, 3, 4], [2, 3, 2, 2], 3)).toBe(4);
  });

  it("is deterministic, grades its own answers perfect, and covers all three variants", () => {
    const shapes = new Set<number>();
    for (let seed = 1; seed <= 300; seed += 1) {
      const q: CalcQuestion = createPipelineAnalysisQuestion(seeded(seed));
      expect(createPipelineAnalysisQuestion(seeded(seed)), `seed ${seed}`).toEqual(q);
      const answers = Object.fromEntries(q.fields.map((f) => [f.key, f.display]));
      const grade = gradeCalc(q, answers);
      expect(grade.correctCount, `seed ${seed}`).toBe(grade.total);
      shapes.add(q.fields.length);
    }
    expect(shapes).toEqual(new Set([1, 2, 3]));
  });
});
