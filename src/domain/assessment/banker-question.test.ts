import { describe, expect, it } from "vitest";
import { RandomSource } from "@domain/shared/numbers";
import { createBankerQuestion, gradeBankerAnswer } from "./banker-question";

function seeded(seed: number): RandomSource {
  let state = seed;
  for (let i = 0; i < 8; i += 1) state = (state * 1664525 + 1013904223) % 4294967296;
  return new RandomSource(() => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  });
}

describe("createBankerQuestion", () => {
  it("is deterministic and internally consistent", () => {
    expect(createBankerQuestion(seeded(8))).toEqual(createBankerQuestion(seeded(8)));
    const outcomes = new Set<boolean>();
    for (let seed = 1; seed <= 300; seed += 1) {
      const q = createBankerQuestion(seeded(seed));
      outcomes.add(q.safeSequences.length > 0);
      expect(q.available.every((a) => a >= 0), `seed ${seed}`).toBe(true);
      q.need.forEach((row, i) => row.forEach((v, j) => expect(v).toBe((q.claims[i]?.[j] ?? 0) - (q.allocations[i]?.[j] ?? 0))));
      q.claims.forEach((claim) => claim.forEach((c, j) => expect(c).toBeLessThanOrEqual(q.resources[j] ?? 0)));
    }
    expect(outcomes.size).toBe(2);
  });
});

describe("gradeBankerAnswer", () => {
  const q = (() => {
    for (let seed = 1; seed < 500; seed += 1) {
      const candidate = createBankerQuestion(seeded(seed));
      if (candidate.safeSequences.length > 1) return candidate;
    }
    throw new Error("no multi-sequence question found");
  })();
  const exact = { available: q.available, need: q.need, declaredUnsafe: false };

  it("accepts any valid safe sequence, rejects invalid ones", () => {
    const second = q.safeSequences[1] ?? [];
    expect(gradeBankerAnswer(q, { ...exact, sequence: second }).safetyCorrect).toBe(true);
    expect(gradeBankerAnswer(q, { ...exact, sequence: [] }).safetyCorrect).toBe(false);
    expect(gradeBankerAnswer(q, { ...exact, declaredUnsafe: true, sequence: [] }).safetyCorrect).toBe(false);
  });

  it("grades available and need cells independently", () => {
    const wrongNeed = q.need.map((row, i) => row.map((v) => (i === 0 ? v + 1 : v)));
    const grade = gradeBankerAnswer(q, { ...exact, need: wrongNeed, available: q.available.map(() => null), sequence: [] });
    expect(grade.availableCorrect).toBe(false);
    expect(grade.needCorrect).toBe(false);
    expect(grade.needCells[0]?.every((c) => !c)).toBe(true);
    expect(grade.needCells[1]?.every(Boolean)).toBe(true);
  });

  it("an unsafe state is answered by declaring it unsafe", () => {
    for (let seed = 1; seed < 500; seed += 1) {
      const unsafe = createBankerQuestion(seeded(seed));
      if (unsafe.safeSequences.length > 0) continue;
      expect(gradeBankerAnswer(unsafe, { available: unsafe.available, need: unsafe.need, sequence: [0], declaredUnsafe: true }).safetyCorrect).toBe(true);
      expect(gradeBankerAnswer(unsafe, { available: unsafe.available, need: unsafe.need, sequence: [0, 1, 2], declaredUnsafe: false }).safetyCorrect).toBe(false);
      return;
    }
    throw new Error("no unsafe question found");
  });
});
