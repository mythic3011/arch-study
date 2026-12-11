import { describe, expect, it } from "vitest";
import { initialRegisters } from "@lib/registries/x86Memory";
import { runAddressing } from "./services";

describe("runAddressing", () => {
  it("resets registers from inputs on every run (AL does not leak)", () => {
    const first = runAddressing("immediate", initialRegisters);
    expect(first.registers.AX).toBe(0xf231);

    const second = runAddressing("direct", initialRegisters);
    // AH <- Memory[20008H] = 04H, AL = input AL (00H), not previous F231H's 31H
    expect(second.registers.AX & 0xff).toBe(initialRegisters.AX & 0xff);
    expect(second.registers.AX).toBe(0x0400);
    expect(second.output.error).toBeUndefined();
  });

  it("reports outside shown memory for DS=2000 BX=0040 instead of reading FFFF", () => {
    const { output, registers } = runAddressing("based", { ...initialRegisters, DS: 0x2000, BX: 0x0040 });
    expect(output.error).toMatch(/outside shown memory/);
    expect(output.error).toContain("20043H");
    expect(output.result.value).not.toMatch(/FFFF/i);
    expect(JSON.stringify(output)).not.toMatch(/FFFF/i);
    expect(registers.AX).toBe(initialRegisters.AX);
  });
});
