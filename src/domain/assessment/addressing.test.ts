import { describe, expect, it } from "vitest";
import { RandomSource } from "@domain/shared/numbers";
import { addressingQuestionDefinitions } from "@lib/registries/assessment";
import { AddressingQuestionFactory } from "./addressing";

function seeded(seed: number): RandomSource { let s = seed >>> 0; const next = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 2 ** 32; }; for (let i = 0; i < 8; i++) next(); return new RandomSource(next); }

describe("AddressingQuestionFactory", () => {
  it("only asks 16-bit register questions (no 32/64-bit names)", () => {
    const wide = /\b[RE](?:AX|BX|CX|DX|SI|DI|BP|SP)\b/i;
    for (let seed = 1; seed <= 40; seed++) {
      const factory = new AddressingQuestionFactory(addressingQuestionDefinitions, seeded(seed));
      for (let i = 0; i < 50; i++) {
        const q = factory.create();
        expect(JSON.stringify(q)).not.toMatch(wide);
        expect(q.kind).not.toBe("eax32");
      }
    }
  });
});
