import { describe, expect, it } from "vitest";
import { RandomSource } from "@domain/shared/numbers";
import { createArrayAddressingQuestion } from "./array-addressing-question";
import { gradeCalc } from "./calc-question";

function seeded(seed: number): RandomSource {
  let state = seed;
  return new RandomSource(() => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  });
}

describe("createArrayAddressingQuestion", () => {
  it("is fully gradable from its own displayed answers for many seeds", () => {
    for (let seed = 1; seed <= 300; seed += 1) {
      const question = createArrayAddressingQuestion(seeded(seed));
      expect(question.fields).toHaveLength(11);
      const answers = Object.fromEntries(question.fields.map((f) => [f.key, f.display]));
      const grade = gradeCalc(question, answers);
      expect(grade.correctCount).toBe(grade.total);
    }
  });
});
