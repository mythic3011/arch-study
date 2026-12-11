import { describe, expect, it } from "vitest";
import { RandomSource } from "@domain/shared/numbers";
import { FIXTURE_8086, FIXTURE_8088, resolveEncoder } from "@domain/interrupts/encoder";
import {
  createInterruptQuestion,
  createInterruptQuestionFor,
  expectedDisplay,
  gradeInterruptAnswer,
  interruptFields,
  parseHex,
  type InterruptQuestion,
} from "./interrupt-question";

function seeded(seed: number): RandomSource {
  let state = seed;
  for (let i = 0; i < 8; i += 1) state = (state * 1664525 + 1013904223) % 4294967296;
  return new RandomSource(() => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  });
}

const perfect = (q: InterruptQuestion): Record<string, string> =>
  Object.fromEntries(interruptFields(q.encoder).map(({ key }) => [key, expectedDisplay(q, key)]));

/** Same question with chosen requests and memory, answers recomputed by the encoder. */
function withRequests(base: InterruptQuestion, on: readonly string[], memory: readonly number[]): InterruptQuestion {
  const requests = base.encoder.devices.map((d) => on.includes(d));
  const r = resolveEncoder(base.encoder, requests);
  if (r.vector === null || r.outputs === null) throw new Error("no interrupt");
  const a = r.vector * 4;
  const ip = memory[a]! | (memory[a + 1]! << 8);
  const cs = memory[a + 2]! | (memory[a + 3]! << 8);
  return { ...base, requests, memory, expected: { outputs: r.outputs, vector: r.vector, vectorAddress: a, ip, cs, physical: cs * 16 + ip } };
}

describe("createInterruptQuestion", () => {
  it("is deterministic, uses both paper fixtures and matches resolveEncoder", () => {
    expect(createInterruptQuestion(seeded(5))).toEqual(createInterruptQuestion(seeded(5)));
    const seen = new Map<string, Set<number>>();
    for (let seed = 1; seed <= 300; seed += 1) {
      const q = createInterruptQuestion(seeded(seed));
      const r = resolveEncoder(q.encoder, q.requests);
      expect(r.vector, `seed ${seed}`).toBe(q.expected.vector);
      expect(q.expected.vectorAddress).toBe(q.expected.vector * 4);
      expect(q.expected.physical).toBe(q.expected.cs * 16 + q.expected.ip);
      expect(q.memory).toHaveLength(q.encoder.id === FIXTURE_8086.id ? 16 : 24);
      expect(q.figures.map((f) => f.kind)).toEqual(["interrupt-circuit", "encoder-table", "ivt-dump"]);
      expect(gradeInterruptAnswer(q, perfect(q)).correctCount, `seed ${seed}`).toBe(interruptFields(q.encoder).length);
      seen.set(q.encoder.id, (seen.get(q.encoder.id) ?? new Set()).add(q.expected.vector));
    }
    expect([...(seen.get(FIXTURE_8086.id) ?? [])].sort()).toEqual([0, 1, 2, 3]);
    expect([...(seen.get(FIXTURE_8088.id) ?? [])].sort()).toEqual([3, 4, 5]);
  });

  it("asks for A0 A1 on the 8086 and A2 A1 A0 on the 8088", () => {
    expect(interruptFields(FIXTURE_8086).map((f) => f.key)).toEqual(["a0", "a1", "vectorAddress", "ip", "cs", "physical"]);
    expect(interruptFields(FIXTURE_8088).map((f) => f.key)).toEqual(["a2", "a1", "a0", "vectorAddress", "ip", "cs", "physical"]);
  });

  it("8086 D0 alone -> A0=0 A1=1, vector 2, vector address 8H (not 4H)", () => {
    const memory = Array.from({ length: 16 }, (_, i) => 0x10 + i);
    const q = withRequests(createInterruptQuestionFor(seeded(1), FIXTURE_8086), ["D0"], memory);
    expect(q.expected).toMatchObject({ outputs: { A0: 0, A1: 1 }, vector: 2, vectorAddress: 8, ip: 0x1918, cs: 0x1b1a });
  });

  it("reproduces the Test 2A worked example (D2 -> vector 0 -> 1F100H)", () => {
    const memory = [0x20, 0x1f, 0x1e, 0x1d, 0x1c, 0x1b, 0x1a, 0x19, 0x18, 0x17, 0x16, 0x15, 0x14, 0x13, 0x12, 0x11];
    const q = withRequests(createInterruptQuestionFor(seeded(1), FIXTURE_8086), ["D2"], memory);
    expect(q.expected).toMatchObject({ vectorAddress: 0, ip: 0x1f20, cs: 0x1d1e, physical: 0x1f100 });
    expect(gradeInterruptAnswer(q, { a0: "0", a1: "0", vectorAddress: "0", ip: "1F20H", cs: "0x1d1e", physical: "1F100" }).correctCount).toBe(6);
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
    const q = createInterruptQuestionFor(seeded(3), FIXTURE_8086);
    const grade = gradeInterruptAnswer(q, { a0: expectedDisplay(q, "a0"), ip: q.expected.ip.toString(16) });
    expect(grade.fields).toMatchObject({ a0: true, a1: false, ip: true, physical: false });
    expect(grade.correctCount).toBe(2);
  });
});
