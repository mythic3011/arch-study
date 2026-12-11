import { describe, expect, it } from "vitest";
import { simulatePageReplacement } from "./page-replacement";

const refs = [7, 0, 1, 2, 0, 3, 0, 4, 2, 3, 0, 3, 2];

describe("simulatePageReplacement policy switch", () => {
  it("same input gives each policy its own fault count", () => {
    expect(simulatePageReplacement(refs, 3, "fifo").faults).toBe(10);
    expect(simulatePageReplacement(refs, 3, "lru").faults).toBe(9);
  });
});
