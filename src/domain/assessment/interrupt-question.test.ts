import { describe, expect, it } from "vitest";
import { RandomSource } from "@domain/shared/numbers";
import { createInterruptQuestion, encode, gradeInterruptAnswer, parseHex } from "./interrupt-question";

function seeded(seed: number): RandomSource {
  let state = seed;
  for (let i = 0; i < 8; i += 1) state = (state * 1664525 + 1013904223) % 4294967296;
  return new RandomSource(() => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  });
}

describe("encode", () => {
  it("follows Table 1", () => {
    expect(encode({ d2: true, d1: true, d0: true })).toMatchObject({ a0: 0, a1: 0, valid: true });
    expect(encode({ d2: false, d1: false, d0: true })).toMatchObject({ a0: 1, a1: 0 });
    expect(encode({ d2: false, d1: true, d0: true })).toMatchObject({ a0: 0, a1: 1 });
    expect(encode({ d2: false, d1: false, d0: false }).valid).toBe(false);
  });
});

describe("createInterruptQuestion", () => {
  it("is deterministic and covers every vector across seeds", () => {
    expect(createInterruptQuestion(seeded(5))).toEqual(createInterruptQuestion(seeded(5)));
    const vectors = new Set<number>();
    for (let seed = 1; seed <= 200; seed += 1) {
      const q = createInterruptQuestion(seeded(seed));
      vectors.add(q.expected.vectorAddress);
      expect(q.expected.physical).toBe(q.expected.cs * 16 + q.expected.ip);
      expect(q.expected.physical).toBeLessThan(0x100000);
    }
    expect([...vectors].sort((a, b) => a - b)).toEqual([0, 4, 8]);
  });

  it("reproduces the Test 2A worked example", () => {
    const q = { ...createInterruptQuestion(seeded(1)), memory: [0x20, 0x1f, 0x1e, 0x1d, 0x1c, 0x1b, 0x1a, 0x19, 0x18, 0x17, 0x16, 0x15, 0x14, 0x13, 0x12, 0x11] };
    const e = { ...q.expected, a0: 0, a1: 0, vectorAddress: 0, ip: 0x1f20, cs: 0x1d1e, physical: 0x1f100 };
    expect(0x1d1e * 16 + 0x1f20).toBe(0x1f100);
    expect(gradeInterruptAnswer({ ...q, expected: e }, { a0: "0", a1: "0", vectorAddress: "0", ip: "1F20H", cs: "0x1d1e", physical: "1F100" }).correctCount).toBe(6);
  });
});

describe("grading", () => {
  it("parses hex forms and rejects junk", () => {
    expect(parseHex("1F100H")).toBe(0x1f100);
    expect(parseHex(" 0x1f100 ")).toBe(0x1f100);
    expect(parseHex("")).toBeNull();
    expect(parseHex("xyz")).toBeNull();
  });

  it("marks each field independently", () => {
    const q = createInterruptQuestion(seeded(3));
    const grade = gradeInterruptAnswer(q, { a0: String(q.expected.a0), a1: "", vectorAddress: "", ip: q.expected.ip.toString(16), cs: "", physical: "" });
    expect(grade.fields).toMatchObject({ a0: true, a1: false, ip: true, physical: false });
    expect(grade.correctCount).toBe(2);
  });
});
