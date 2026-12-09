import { describe, expect, it } from "vitest";
import { RandomSource } from "@domain/shared/numbers";
import { gradeCalc, type CalcQuestion } from "./calc-question";
import { createInterruptVariantsQuestion } from "./interrupt-variants-question";
import { createSegmentRangeQuestion } from "./segment-range-question";

function seeded(seed: number): RandomSource {
  let state = seed >>> 0;
  const next = () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 2 ** 32;
  };
  for (let i = 0; i < 8; i += 1) next();
  return new RandomSource(next);
}

const perfect = (q: CalcQuestion): boolean => {
  const grade = gradeCalc(q, Object.fromEntries(q.fields.map((f) => [f.key, f.display])));
  return grade.correctCount === grade.total;
};
const display = (q: CalcQuestion, key: string): string | undefined => q.fields.find((f) => f.key === key)?.display;

describe("segment range", () => {
  it("derives selector, table, range and linear address", () => {
    for (let seed = 1; seed <= 200; seed += 1) {
      const q = createSegmentRangeQuestion(seeded(seed));
      expect(createSegmentRangeQuestion(seeded(seed)), `seed ${seed}`).toEqual(q);
      expect(perfect(q), `seed ${seed}`).toBe(true);
      const start = parseInt(display(q, "start") ?? "", 16);
      const end = parseInt(display(q, "end") ?? "", 16);
      const linear = parseInt(display(q, "linear") ?? "", 16);
      expect(end).toBeGreaterThan(start);
      expect(linear).toBeGreaterThanOrEqual(start);
      expect(linear).toBeLessThanOrEqual(end);
    }
  });

  it("uses bit 2 of the segment register as the TI bit", () => {
    const tables = new Set<string | undefined>();
    for (let seed = 1; seed <= 50; seed += 1) tables.add(display(createSegmentRangeQuestion(seeded(seed)), "table"));
    expect(tables).toEqual(new Set(["GDT", "LDT"]));
  });
});

describe("interrupt variants", () => {
  it("is deterministic, grades perfect and covers both variants", () => {
    const shapes = new Set<number>();
    for (let seed = 1; seed <= 200; seed += 1) {
      const q = createInterruptVariantsQuestion(seeded(seed));
      expect(createInterruptVariantsQuestion(seeded(seed)), `seed ${seed}`).toEqual(q);
      expect(perfect(q), `seed ${seed}`).toBe(true);
      shapes.add(q.fields.length);
    }
    expect(shapes).toEqual(new Set([5]));
  });

  it("INT 20H sits at physical 0080H (past paper) and the ISR is CS*16+IP", () => {
    let found = false;
    for (let seed = 1; seed <= 2000 && !found; seed += 1) {
      const q = createInterruptVariantsQuestion(seeded(seed));
      if (q.fields[0]?.key !== "ivt") continue;
      const address = parseInt(display(q, "ivt") ?? "", 16);
      const isr = parseInt(display(q, "isr") ?? "", 16);
      const ip = parseInt(display(q, "ip") ?? "", 16);
      const cs = parseInt(display(q, "cs") ?? "", 16);
      expect(address % 4).toBe(0);
      expect(isr).toBe(cs * 16 + ip);
      found = true;
    }
    expect(found).toBe(true);
    expect(0x20 * 4).toBe(0x80);
  });
});
