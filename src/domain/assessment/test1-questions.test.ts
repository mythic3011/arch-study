import { describe, expect, it } from "vitest";
import { RandomSource } from "@domain/shared/numbers";
import { fieldCorrect, gradeCalc, parseDecimal } from "./calc-question";
import { TEST1_KINDS, createCacheQuestion, minimumOperations } from "./test1-questions";

function seeded(seed: number): RandomSource {
  let state = seed;
  for (let i = 0; i < 8; i += 1) state = (state * 1664525 + 1013904223) % 4294967296;
  return new RandomSource(() => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  });
}

describe("every Test 1 generator", () => {
  for (const kind of TEST1_KINDS) {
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

describe("pipeline", () => {
  it("reproduces Test 1A and 1B", () => {
    expect(minimumOperations([2, 2, 3], 6, 12)).toBe(2);
    expect(minimumOperations([2, 2, 3], 6, 15)).toBe(4);
  });
});

describe("cache", () => {
  it("produces both hits and misses in either order", () => {
    const orders = new Set<string>();
    for (let seed = 1; seed <= 100; seed += 1) {
      const q = createCacheQuestion(seeded(seed));
      orders.add(q.fields.filter((f) => f.key.startsWith("result")).map((f) => f.display).join());
    }
    expect([...orders].sort()).toEqual(["Hit,Miss", "Miss,Hit"]);
  });
});

describe("answer parsing", () => {
  it("accepts percent and decimal forms", () => {
    expect(parseDecimal("84%")).toBeCloseTo(0.84);
    expect(parseDecimal("0.84")).toBe(0.84);
    expect(parseDecimal("abc")).toBeNull();
    expect(fieldCorrect({ kind: "number", value: 313.33, tolerance: 0.06 }, "313.3")).toBe(true);
    expect(fieldCorrect({ kind: "int", value: 4 }, "4.0")).toBe(false);
    expect(fieldCorrect({ kind: "hex", value: 0x6 }, "0006H")).toBe(true);
  });
});
