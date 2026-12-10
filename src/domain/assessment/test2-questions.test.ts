import { describe, expect, it } from "vitest";
import { RandomSource } from "@domain/shared/numbers";
import { gradeCalc } from "./calc-question";
import { TEST2_KINDS } from "./test2-questions";

function seeded(seed: number): RandomSource {
  let state = seed;
  for (let i = 0; i < 8; i += 1) state = (state * 1664525 + 1013904223) % 4294967296;
  return new RandomSource(() => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  });
}

describe("every Test 2 generator", () => {
  for (const kind of TEST2_KINDS) {
    it(`${kind.id}: deterministic, well-formed, own answer grades perfect`, () => {
      expect(kind.create(seeded(9))).toEqual(kind.create(seeded(9)));
      for (let seed = 1; seed <= 300; seed += 1) {
        const q = kind.create(seeded(seed));
        expect(q.fields.length, `seed ${seed}`).toBeGreaterThan(0);
        const answers = Object.fromEntries(q.fields.map((f) => [f.key, f.display]));
        const grade = gradeCalc(q, answers);
        expect(grade.correctCount, `${kind.id} seed ${seed}: ${JSON.stringify(grade.fields)}`).toBe(grade.total);
        expect(gradeCalc(q, {}).correctCount, `${kind.id} seed ${seed} blank`).toBe(0);
      }
    });
  }
});
