import { describe, expect, it } from "vitest";
import { RandomSource } from "@domain/shared/numbers";
import { gradeCalc } from "./calc-question";
import { createCacheFormatQuestion, decomposeAddress, firstPassEvents, createDescriptorQuestion, createDirectMappedLoopQuestion, createDirectMappedSlotsQuestion, simulateBlocks, simulateLoop } from "./test1-paper-questions";

function seeded(seed: number): RandomSource {
  let state = seed;
  for (let i = 0; i < 8; i += 1) state = (state * 1664525 + 1013904223) % 4294967296;
  return new RandomSource(() => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  });
}

describe("direct-mapped simulation", () => {
  it("matches the past-paper loop (38..70, 20 loops, 8-byte blocks, 4 slots)", () => {
    expect(simulateLoop({ blockBytes: 8, cacheBlocks: 4, start: 38, end: 70, loops: 20 })).toEqual({ accesses: 660, misses: 43 });
  });
  it("matches the past-paper slot example (blocks 2, 8, 10, 18; 8 slots)", () => {
    expect(simulateBlocks(8, [2, 8, 10, 18]).map((r) => r.slot)).toEqual([2, 0, 2, 2]);
  });
});

describe("set-associative LRU", () => {
  it("2-way, 2 sets: LRU evicts the least recently used block", () => {
    // blocks 0,2,4 all map to set 0 of 2 sets; 0 is touched again so 2 is evicted by 4
    const r = simulateBlocks(4, [0, 2, 0, 4, 2, 0], 2);
    expect(r.map((x) => x.miss)).toEqual([true, true, false, true, true, true]);
    expect(r.every((x) => x.slot === 0)).toBe(true);
  });
  it("direct-mapped is the 1-way case", () => {
    expect(simulateBlocks(4, [1, 5, 1], 1).map((x) => x.miss)).toEqual([true, true, true]);
  });
  it("the generators produce 1, 2 and 4 ways", () => {
    const seen = new Set<string>();
    for (let seed = 1; seed <= 100; seed += 1) seen.add(/direct-mapped|\d-way/.exec(createDirectMappedLoopQuestion(seeded(seed)).prompt)?.[0] ?? "");
    expect([...seen].sort()).toEqual(["2-way", "4-way", "direct-mapped"]);
  });
});

describe("address format", () => {
  it("matches Test 1A: 13-bit address, 8 sets, 4-byte blocks, 0x08A7", () => {
    expect(decomposeAddress(3, 2, 0x08a7)).toEqual({ tag: 0x45, set: 1, byte: 3 });
    expect(decomposeAddress(3, 2, 0x1d68)).toEqual({ tag: 0xeb, set: 2, byte: 0 });
  });
  it("covers direct, N-way and fully associative, and bit widths add up", () => {
    const kinds = new Set<string>();
    for (let seed = 1; seed <= 200; seed += 1) {
      const q = createCacheFormatQuestion(seeded(seed));
      kinds.add(/direct-mapped|fully associative|\d-way/.exec(q.prompt)?.[0] ?? "");
      const bits = (k: string) => Number(q.fields.find((f) => f.key === k)?.display);
      expect(bits("tag") + bits("set") + bits("byte"), `seed ${seed}`).toBe(bits("addr"));
      expect(bits("tag")).toBeGreaterThan(0);
    }
    expect(kinds.has("direct-mapped") && kinds.has("fully associative") && kinds.has("2-way")).toBe(true);
  });
});

describe("first pass", () => {
  it("matches the past-paper table (8-byte blocks, 4 slots, 38..70)", () => {
    const events = firstPassEvents(8, 4, 38, 70);
    const at = (a: number) => events.find((e) => e.address === a);
    expect(at(38)).toMatchObject({ miss: true, block: 4, slot: 0 });
    expect(at(39)?.miss).toBe(false);
    expect(at(40)).toMatchObject({ miss: true, block: 5, slot: 1 });
    expect(at(64)).toMatchObject({ miss: true, block: 8, slot: 0 });
    expect(at(70)?.miss).toBe(false);
    expect(events.filter((e) => e.miss).length).toBe(5);
  });
});

describe("generators", () => {
  for (const create of [createCacheFormatQuestion, createDescriptorQuestion, createDirectMappedSlotsQuestion, createDirectMappedLoopQuestion]) {
    it(`${create.name}: deterministic and self-grades perfect`, () => {
      expect(create(seeded(6))).toEqual(create(seeded(6)));
      for (let seed = 1; seed <= 300; seed += 1) {
        const q = create(seeded(seed));
        const grade = gradeCalc(q, Object.fromEntries(q.fields.map((f) => [f.key, f.display])));
        expect(grade.correctCount, `seed ${seed}`).toBe(grade.total);
      }
    });
  }

  it("loop questions sample hits and misses, and score a hit as needing no block/slot", () => {
    for (let seed = 1; seed <= 100; seed += 1) {
      const q = createDirectMappedLoopQuestion(seeded(seed));
      const outcomes = q.fields.filter((f) => f.key.startsWith("hm")).map((f) => f.display);
      expect(outcomes.length, `seed ${seed}`).toBe(6);
      expect(outcomes.includes("Hit") && outcomes.includes("Miss"), `seed ${seed}`).toBe(true);
      expect(gradeCalc(q, { ...Object.fromEntries(q.fields.map((f) => [f.key, f.display])), [q.fields.find((f) => f.key.startsWith("blk"))?.key ?? ""]: "" }).total).toBe(q.fields.length);
    }
  });

  it("descriptor questions cover possible and impossible offsets and several types", () => {
    const answers = new Set<string>();
    const types = new Set<string>();
    for (let seed = 1; seed <= 100; seed += 1) {
      const q = createDescriptorQuestion(seeded(seed));
      answers.add(q.fields.find((f) => f.key === "possible")?.display ?? "");
      types.add(q.fields.find((f) => f.key === "type")?.display ?? "");
    }
    expect([...answers].sort()).toEqual(["No", "Yes"]);
    expect(types.size).toBe(4);
  });
});
