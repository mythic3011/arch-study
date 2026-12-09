import { describe, expect, it } from "vitest";
import { RandomSource } from "@domain/shared/numbers";
import { gradeCalc, type CalcQuestion } from "./calc-question";
import { createInterruptEncoderQuestion } from "./interrupt-encoder-question";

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

describe("interrupt encoder + mask", () => {
  it("is deterministic, grades its own answers perfect, and varies priority and the served device", () => {
    const orders = new Set<string>();
    const served = new Set<string>();
    for (let seed = 1; seed <= 300; seed += 1) {
      const q = createInterruptEncoderQuestion(seeded(seed));
      expect(createInterruptEncoderQuestion(seeded(seed)), `seed ${seed}`).toEqual(q);
      const grade = gradeCalc(q, Object.fromEntries(q.fields.map((f) => [f.key, f.display === display(q, "priority") ? display(q, "priority").split(" > ").join(" ") : f.display])));
      expect(grade.correctCount, `seed ${seed}`).toBe(grade.total);
      orders.add(display(q, "priority"));
      served.add(display(q, "served"));
    }
    expect(orders.size).toBeGreaterThan(10);
    expect(served.has("None") && served.has("D0") && served.has("D3")).toBe(true);
  });

  it("the table encodes the priority: a device row has higher-priority inputs at 0 and lower ones x", () => {
    for (let seed = 1; seed <= 100; seed += 1) {
      const q = createInterruptEncoderQuestion(seeded(seed));
      const table = q.blocks[0];
      if (table?.type !== "table") throw new Error("expected a table");
      expect(table.rows).toHaveLength(5);
      table.rows.slice(0, 4).forEach((row, rank) => {
        expect(row.slice(0, 4).filter((c) => c === "1")).toHaveLength(1);
        expect(row.slice(0, 4).filter((c) => c === "0")).toHaveLength(rank);
        expect(row.slice(0, 4).filter((c) => c === "x")).toHaveLength(3 - rank);
      });
      expect(table.rows[4]).toEqual(["0", "0", "0", "0", "x", "x", "0"]);
    }
  });
});
