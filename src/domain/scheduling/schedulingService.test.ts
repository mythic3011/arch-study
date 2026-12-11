import { describe, expect, it } from "vitest";
import { InitiationDenialStrategy, PipelineStrategy } from "./schedulingService";
import { pipelineSpeedup } from "@domain/assessment/pipeline-analysis-questions";

describe("pipeline minimum-n solver", () => {
  const stages = [0.2, 0.2, 0.3];
  const sequential = 0.6;
  const ratio = 1.8;

  it("finds n = 12 for stages 0.2, 0.2, 0.3, sequential 0.6, ratio 1.8", () => {
    const result = new PipelineStrategy().calculate({ stageTimes: stages, sequentialTime: sequential, operationCount: null, requiredSpeedup: ratio });
    expect(result.minimumExact).toBeCloseTo(12, 9);
    expect(result.minimumOperations).toBe(12);
  });

  it("plugs n back in: speedup(12) >= 1.8 and speedup(11) < 1.8", () => {
    const tolerance = 1e-9;
    expect(pipelineSpeedup(stages, sequential, 12)).toBeGreaterThanOrEqual(ratio - tolerance);
    expect(pipelineSpeedup(stages, sequential, 11)).toBeLessThan(ratio);
    const atTwelve = new PipelineStrategy().calculate({ stageTimes: stages, sequentialTime: sequential, operationCount: 12, requiredSpeedup: ratio });
    expect(atTwelve.speedup ?? 0).toBeGreaterThanOrEqual(ratio - tolerance);
  });

  it("agrees with a brute-force search over many inputs", () => {
    for (const [s, t, r] of [
      [[2, 3, 4], 9, 2],
      [[1, 1, 1, 1], 4, 3.5],
      [[0.1, 0.4, 0.2], 0.7, 1.5],
      [[5], 5, 1],
    ] as const) {
      const result = new PipelineStrategy().calculate({ stageTimes: s, sequentialTime: t, operationCount: null, requiredSpeedup: r });
      let brute = 1;
      while (pipelineSpeedup(s, t, brute) < r - 1e-9) brute += 1;
      expect(result.minimumOperations, `${s} ${t} ${r}`).toBe(brute);
    }
  });
});

describe("process initiation denial (cumulative)", () => {
  it("compares the running total of started claims with R", () => {
    const result = new InitiationDenialStrategy().calculate({
      resources: [6, 8, 5],
      resourceCount: 3,
      claims: [[2, 3, 1], [3, 2, 3], [3, 2, 2]],
      allocations: [[0, 0, 0], [0, 0, 0], [0, 0, 0]],
    });
    expect(result.admissions.map((a) => [a.candidateTotal, a.admitted])).toEqual([
      [[2, 3, 1], true],
      [[5, 5, 4], true],
      [[8, 7, 6], false],
    ]);
    expect(result.admissions[2]?.startedClaim).toEqual([5, 5, 4]);
    expect(result.allAdmissible).toBe(false);
  });
});
