import { describe, expect, it } from "vitest";
import { RandomSource } from "@domain/shared/numbers";
import { fieldCorrect, gradeCalc, parseHexList, type CalcQuestion } from "./calc-question";
import { createCacheFollowupQuestion } from "./cache-followup-question";

function seeded(seed: number): RandomSource {
  let state = seed >>> 0;
  const next = () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 2 ** 32;
  };
  for (let i = 0; i < 8; i += 1) next();
  return new RandomSource(next);
}

const display = (q: CalcQuestion, key: string): string => q.fields.find((f) => f.key === key)?.display ?? "";

describe("hexList matching", () => {
  const match = { kind: "hexList", values: [0x10, 0x11, 0x12] } as const;
  it("accepts any order and separators, rejects missing, extra, duplicate and invalid items", () => {
    expect(fieldCorrect(match, "12, 10 11")).toBe(true);
    expect(fieldCorrect(match, "0x10;11;12h")).toBe(true);
    expect(fieldCorrect(match, "10, 11")).toBe(false);
    expect(fieldCorrect(match, "10, 11, 12, 13")).toBe(false);
    expect(fieldCorrect(match, "10, 10, 11")).toBe(false);
    expect(fieldCorrect(match, "10, 11, zz")).toBe(false);
    expect(fieldCorrect(match, "")).toBe(false);
    expect(parseHexList("  ")).toBeNull();
  });
});

describe("cache follow-up", () => {
  it("is deterministic, grades its own answers perfect, and shows both hits and misses", () => {
    const results = new Set<string>();
    for (let seed = 1; seed <= 300; seed += 1) {
      const q = createCacheFollowupQuestion(seeded(seed));
      expect(createCacheFollowupQuestion(seeded(seed)), `seed ${seed}`).toEqual(q);
      const grade = gradeCalc(q, Object.fromEntries(q.fields.map((f) => [f.key, f.display])));
      expect(grade.correctCount, `seed ${seed}`).toBe(grade.total);
      results.add(display(q, "result"));
    }
    expect(results).toEqual(new Set(["Hit", "Miss"]));
  });

  it("a hit returns a byte shown in the figure and a miss updates the accessed set", () => {
    for (let seed = 1; seed <= 100; seed += 1) {
      const q = createCacheFollowupQuestion(seeded(seed));
      const figure = q.blocks[0];
      if (figure?.type !== "table") throw new Error("expected a table");
      if (display(q, "result") === "Hit") {
        const shown = figure.rows.flatMap((row) => row.join(" ").split(" "));
        expect(shown, `seed ${seed}`).toContain(display(q, "value").replace("H", ""));
        expect(display(q, "setUpdated")).toBe("-");
      } else {
        expect(display(q, "value")).toBe("-");
        expect(Number(display(q, "setUpdated"))).toBeLessThan(figure.rows.length);
      }
    }
  });
});
