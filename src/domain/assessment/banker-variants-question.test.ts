import { describe, expect, it } from "vitest";
import { RandomSource } from "@domain/shared/numbers";
import { fieldCorrect, gradeCalc, parseSequenceList } from "./calc-question";
import { createBankerVariantsQuestion } from "./banker-variants-question";

function seeded(seed: number): RandomSource {
  let state = seed >>> 0;
  const next = () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 2 ** 32;
  };
  for (let i = 0; i < 8; i += 1) next();
  return new RandomSource(next);
}

describe("sequenceList matching", () => {
  const match = { kind: "sequenceList", values: ["P1,P3,P2", "P3,P1,P2"] } as const;
  it("accepts any order, separator and arrow style; rejects missing, extra and wrong", () => {
    expect(fieldCorrect(match, "P3 P1 P2; P1 P3 P2")).toBe(true);
    expect(fieldCorrect(match, "p1->p3->p2 | p3, p1, p2")).toBe(true);
    expect(fieldCorrect(match, "P1 P3 P2")).toBe(false);
    expect(fieldCorrect(match, "P1 P3 P2; P3 P1 P2; P2 P1 P3")).toBe(false);
    expect(fieldCorrect(match, "P1 P3 P2; P3 P2 P1")).toBe(false);
    expect(fieldCorrect(match, "none")).toBe(false);
    expect(fieldCorrect(match, "")).toBe(false);
  });
  it("none or - is the empty list, blank is unanswered", () => {
    expect(fieldCorrect({ kind: "sequenceList", values: [] }, "none")).toBe(true);
    expect(fieldCorrect({ kind: "sequenceList", values: [] }, "-")).toBe(true);
    expect(fieldCorrect({ kind: "sequenceList", values: [] }, "")).toBe(false);
    expect(parseSequenceList("  ")).toBeNull();
  });
});

describe("banker variants", () => {
  it("is deterministic, grades its own answers perfect, and covers safe and unsafe states, 4 resources, and both verdicts", () => {
    const counts = new Set<boolean>();
    const verdicts = new Set<string>();
    let fourResources = false;
    for (let seed = 1; seed <= 300; seed += 1) {
      const q = createBankerVariantsQuestion(seeded(seed));
      expect(createBankerVariantsQuestion(seeded(seed)), `seed ${seed}`).toEqual(q);
      const grade = gradeCalc(q, Object.fromEntries(q.fields.map((f) => [f.key, f.display])));
      expect(grade.correctCount, `seed ${seed}`).toBe(grade.total);
      counts.add(q.fields.find((f) => f.key === "count")?.display === "0");
      verdicts.add(q.fields.find((f) => f.key === "given")?.display ?? "");
      if (q.fields.some((f) => f.key === "avail3")) fourResources = true;
    }
    expect(counts).toEqual(new Set([true, false]));
    expect(verdicts).toEqual(new Set(["Yes", "No"]));
    expect(fourResources).toBe(true);
  });
});
