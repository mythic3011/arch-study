import { describe, expect, it } from "vitest";
import { DirectMappedCacheSimulation } from "./cache-service";

const params = { hitTime: 1, missTime: 10 };

describe("DirectMappedCacheSimulation block/set/tag", () => {
  it("4 sets: block 13 -> set 1, tag 3", () => {
    const r = new DirectMappedCacheSimulation().run([13], { cacheBlocks: 4, ...params });
    expect(r?.accesses[0]).toMatchObject({ block: 13, set: 1, tag: 3, hit: false });
  });

  it("same set, different tag evicts; same block hits", () => {
    const r = new DirectMappedCacheSimulation().run([13, 1, 13, 13], { cacheBlocks: 4, ...params });
    expect(r?.accesses.map((a) => [a.set, a.tag, a.hit])).toEqual([
      [1, 3, false],
      [1, 0, false],
      [1, 3, false],
      [1, 3, true],
    ]);
  });

  it("single set (cacheBlocks=1): set always 0, tag = block", () => {
    const r = new DirectMappedCacheSimulation().run([5, 6], { cacheBlocks: 1, ...params });
    expect(r?.accesses.map((a) => [a.set, a.tag])).toEqual([[0, 5], [0, 6]]);
  });
});
