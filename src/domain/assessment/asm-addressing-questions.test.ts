import { describe, expect, it } from "vitest";
import { RandomSource } from "@domain/shared/numbers";
import { gradeCalc } from "./calc-question";
import { createAsmDependentQuestion, createAsmIndependentQuestion, solveDependent } from "./asm-addressing-questions";

function seeded(seed: number): RandomSource {
  let state = seed;
  for (let i = 0; i < 8; i += 1) state = (state * 1664525 + 1013904223) % 4294967296;
  return new RandomSource(() => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  });
}

describe("solveDependent", () => {
  it("reproduces 2023/24 Q1a", () => {
    const steps = solveDependent(
      { ax: 0x2400, bx: 0x28df, bp: 8, ds: 0x0100, es: 0x0200, ss: 0xff00, load: "AH", direct: 4, op: "ADD", override: "ES", base: "BP", disp: 2 },
      (p) => (p === 0x1004 ? 0x14 : 0),
    );
    expect(steps[0]).toMatchObject({ mode: "Direct addressing", destination: { type: "reg", name: "AH" }, data: 0x14 });
    expect(steps[1]).toMatchObject({ mode: "Register addressing", destination: { type: "reg", name: "AX" }, data: 0x3cdf });
    expect(steps[2]).toMatchObject({ mode: "Based addressing", destination: { type: "mem", physical: 0x200a }, data: 0x3cdf });
  });

  it("uses SS for BP without an override and wraps SUB at 16 bits", () => {
    const steps = solveDependent(
      { ax: 0x0000, bx: 0x0001, bp: 4, ds: 0x100, es: 0x200, ss: 0x300, load: "AL", direct: 0, op: "SUB", override: null, base: "BP", disp: 2 },
      () => 0,
    );
    expect(steps[1]?.data).toBe(0xffff);
    expect(steps[2]?.destination).toEqual({ type: "mem", physical: 0x3000 + 6 });
  });
});

describe("asm generators", () => {
  for (const create of [createAsmIndependentQuestion, createAsmDependentQuestion]) {
    it(`${create.name}: deterministic and self-grades perfect`, () => {
      expect(create(seeded(4))).toEqual(create(seeded(4)));
      for (let seed = 1; seed <= 300; seed += 1) {
        const q = create(seeded(seed));
        const grade = gradeCalc(q, Object.fromEntries(q.fields.map((f) => [f.key, f.display])));
        expect(grade.correctCount, `seed ${seed}`).toBe(grade.total);
      }
    });
  }
});
