import { describe, expect, it } from "vitest";
import { endianCoreVisual, type EndianQuestion } from "@domain/endian/EndianFakeOutService";

describe("endianCoreVisual", () => {
  it("reflects the question's bytes in little-endian order (not the 1869H class example)", () => {
    const question = { context: { address: 0x1a20, lowByte: 0x34, highByte: 0x12, value: 0x1234 } } as Pick<EndianQuestion, "context">;
    expect(endianCoreVisual(question)).toEqual({
      lowAddress: "1A20H",
      highAddress: "1A21H",
      lowByte: "34H",
      highByte: "12H",
      word: "1234H",
    });
  });
});
