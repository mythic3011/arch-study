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

  it("the table figure encodes the priority: a device row has higher-priority inputs at 0 and lower ones x", () => {
    for (let seed = 1; seed <= 100; seed += 1) {
      const q = createInterruptEncoderQuestion(seeded(seed));
      const table = q.blocks[0];
      if (table?.type !== "figure" || table.figure.kind !== "encoder-table") throw new Error("expected the truth-table figure");
      expect(table.figure.devices).toEqual(["D3", "D2", "D1", "D0"]);
      expect(table.figure.outputs).toEqual(["A0", "A1"]);
      const rows = table.figure.rows;
      expect(rows).toHaveLength(5);
      rows.slice(0, 4).forEach((row, rank) => {
        if (row.inputs === "Others") throw new Error("no Others row expected");
        expect(row.inputs.filter((c) => c === "1")).toHaveLength(1);
        expect(row.inputs.filter((c) => c === "0")).toHaveLength(rank);
        expect(row.inputs.filter((c) => c === "x")).toHaveLength(3 - rank);
        expect(row.valid).toBe("1");
      });
      expect(rows[4]).toEqual({ inputs: ["0", "0", "0", "0"], outputs: ["x", "x"], valid: "0" });
    }
  });

  it("the served device is the highest-priority unmasked requester (or None), and the memory figure holds the dump", () => {
    for (let seed = 1; seed <= 200; seed += 1) {
      const q = createInterruptEncoderQuestion(seeded(seed));
      const order = display(q, "priority").split(" > ");
      const mask = /mask register for D3\.\.D0 is ([01]{4})/.exec(q.prompt)?.[1];
      const requesting = /Devices (.+) request at the same time/.exec(q.prompt)?.[1]?.split(", ");
      if (mask === undefined || requesting === undefined) throw new Error(`seed ${seed}: prompt is missing the mask or requests`);
      const enabled = (d: string): boolean => mask[3 - Number(d.slice(1))] === "1";
      const expected = order.find((d) => requesting.includes(d) && enabled(d)) ?? "None";
      expect(display(q, "served"), `seed ${seed}`).toBe(expected);
      const dump = q.blocks[1];
      if (dump?.type !== "figure" || dump.figure.kind !== "ivt-dump") throw new Error("expected the memory figure");
      expect(dump.figure.rows[0]?.bytes).toHaveLength(16);
    }
  });
});
