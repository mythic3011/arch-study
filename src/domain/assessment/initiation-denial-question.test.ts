import { describe, expect, it } from "vitest";
import { RandomSource } from "@domain/shared/numbers";
import {
  createInitiationDenialQuestion,
  gradeInitiationDenialAnswer,
  isAdmissible,
  type InitiationDenialQuestion,
} from "./initiation-denial-question";

function seeded(seed: number): RandomSource {
  let state = seed >>> 0;
  const next = () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 2 ** 32;
  };
  for (let i = 0; i < 8; i += 1) next();
  return new RandomSource(next);
}

describe("initiation denial question", () => {
  const fixed: InitiationDenialQuestion = {
    processes: ["P1", "P2", "P3"],
    resourceNames: ["R1", "R2"],
    resources: [9, 6],
    claims: [[3, 2], [6, 1], [3, 3]],
    totalClaim: [12, 6],
    maximalSets: [[0, 1], [0, 2]],
    prompt: "",
  };

  it("grades a worked example", () => {
    const ok = gradeInitiationDenialAnswer(fixed, { totalClaim: [12, 6], admitted: [1, 0], remaining: [0, 3] });
    expect(ok).toMatchObject({ totalClaimCorrect: true, admissible: true, maximal: true, remainingCorrect: true });
    const tooMany = gradeInitiationDenialAnswer(fixed, { totalClaim: [12, 6], admitted: [0, 1, 2], remaining: [0, 0] });
    expect(tooMany.admissible).toBe(false);
    expect(tooMany.remainingCorrect).toBe(false);
    const notMaximal = gradeInitiationDenialAnswer(fixed, { totalClaim: [null, null], admitted: [1], remaining: [3, 5] });
    expect(notMaximal).toMatchObject({ totalClaimCorrect: false, admissible: true, maximal: false, remainingCorrect: true });
  });

  it("is deterministic, denies something, offers several answers, and grades its own answers perfect", () => {
    for (let seed = 1; seed <= 200; seed += 1) {
      const q = createInitiationDenialQuestion(seeded(seed));
      expect(createInitiationDenialQuestion(seeded(seed)), `seed ${seed}`).toEqual(q);
      expect(q.totalClaim.some((v, j) => v > (q.resources[j] ?? 0))).toBe(true);
      expect(q.maximalSets.length).toBeGreaterThanOrEqual(2);
      for (const set of q.maximalSets) {
        expect(isAdmissible(q, set)).toBe(true);
        const remaining = q.resources.map((total, j) => total - set.reduce((s, i) => s + (q.claims[i]?.[j] ?? 0), 0));
        expect(gradeInitiationDenialAnswer(q, { totalClaim: q.totalClaim, admitted: set, remaining })).toMatchObject({
          totalClaimCorrect: true,
          maximal: true,
          remainingCorrect: true,
        });
      }
    }
  });
});
