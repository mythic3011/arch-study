import { formatHex } from "@domain/shared/numbers";
import { combineLittleEndianWord } from "@domain/shared/little-endian";
import { segmentBase } from "@domain/shared/real-mode";
import type { AddressingModeId } from "@domain/shared/addressing-modes";
import type { StepContract } from "@lib/contracts/presentation";
import {
  immediateDemo,
  initialMemory,
  initialRegisters,
} from "@lib/registries/x86Memory";

export type { AddressingModeId } from "@domain/shared/addressing-modes";

export interface AddressingStep extends StepContract {
  readonly memoryAddress?: number;
  readonly word?: boolean;
}

export interface AddressingResult {
  readonly instruction: string;
  readonly steps: readonly AddressingStep[];
  readonly result: { readonly value: string; readonly note: string };
}

export class X86MemoryRepository {
  private registers: Record<string, number>;
  private readonly memory: Readonly<Record<number, number>>;

  constructor(
    registers: Record<string, number> = { ...initialRegisters },
    memory: Readonly<Record<number, number>> = initialMemory,
  ) {
    this.registers = registers;
    this.memory = memory;
  }

  getRegister(name: string): number { return this.registers[name] ?? 0; }
  setRegister(name: string, value: number): void { this.registers[name] = value; }
  getRegisters(): Readonly<Record<string, number>> { return { ...this.registers }; }
  readByte(address: number): number { return this.memory[address] ?? 0xff; }
  readWord(address: number): number { return combineLittleEndianWord(this.readByte(address), this.readByte(address + 1)); }
}

/**
 * Command pattern: each addressing mode is a command object that computes steps,
 * mutates register state, and reports memory highlights.
 */
export class AddressingCommandService {
  constructor(private readonly repository: X86MemoryRepository) {}

  execute(mode: AddressingModeId): AddressingResult {
    const r = this.repository;
    const ds = r.getRegister("DS");
    const base = segmentBase(ds);

    switch (mode) {
      case "immediate": {
        const hex = immediateDemo.hexLabel;
        const steps: AddressingStep[] = [
          { label: "Instruction", value: immediateDemo.instruction, note: "Value encoded directly in instruction — no memory access" },
          { label: "Operand type", value: "Immediate literal", tone: "accent", note: "EA calculation not required" },
          { label: "Value to load", value: hex, tone: "accent", note: "Literal goes straight to destination register" },
          { label: `AX ← ${hex}`, value: hex, tone: "ok", note: "Register updated" },
        ];
        r.setRegister("AX", immediateDemo.value);
        return { instruction: immediateDemo.instruction, steps, result: { value: `AX = ${hex}`, note: "Immediate — fastest mode, no memory access" } };
      }
      case "register": {
        const bx = r.getRegister("BX");
        const steps: AddressingStep[] = [
          { label: "Instruction", value: "MOV AX, BX", note: "Source is a register — no memory access" },
          { label: "Read BX", value: formatHex(bx), tone: "accent", note: "BX = current value" },
          { label: "AX ← BX", value: formatHex(bx), tone: "ok", note: "Copied to AX" },
        ];
        r.setRegister("AX", bx);
        return { instruction: "MOV AX, BX", steps, result: { value: `AX = ${formatHex(bx)}`, note: "Register — no EA, no memory" } };
      }
      case "direct": {
        const address = base + 8;
        const loaded = r.readByte(address);
        const ax = (loaded << 8) | (r.getRegister("AX") & 0xff);
        r.setRegister("AX", ax);
        return {
          instruction: "MOV AH, [8H]",
          steps: [
            { label: "Instruction", value: "MOV AH, [8H]", note: "Fixed offset from DS segment" },
            { label: "DS × 10H", value: `${formatHex(ds)}H × 10H = ${formatHex(base, 5)}H`, tone: "accent", note: "Segment base (20-bit)" },
            { label: "Displacement (direct address)", value: "0008H", note: "Fixed in instruction" },
            { label: "Physical = DS×10H + disp", value: `${formatHex(address, 5)}H`, tone: "accent", note: `${formatHex(base, 5)}H + 0008H = ${formatHex(address, 5)}H` },
            { label: "Read byte from memory", value: `${formatHex(loaded, 2)}H`, tone: "ok", memoryAddress: address, note: `Memory[${formatHex(address, 5)}H] = ${formatHex(loaded, 2)}H` },
            { label: "AH ← value → AX", value: formatHex(ax), tone: "ok", note: "AH updated; AL unchanged" },
          ],
          result: { value: `AX = ${formatHex(ax)}`, note: `Direct — phys = DS×10H + 8H = ${formatHex(address, 5)}H` },
        };
      }
      case "based":
      case "index":
      case "based-index":
        return this.executeRegisterAddressing(mode, ds, base);
    }
  }

  private executeRegisterAddressing(
    mode: Exclude<AddressingModeId, "immediate" | "register" | "direct">,
    ds: number,
    base: number,
  ): AddressingResult {
    const r = this.repository;
    const bx = r.getRegister("BX");
    const di = r.getRegister("DI");

    type RegisterAddressingSpec = {
      readonly instruction: string;
      readonly ea: number;
      readonly label: string;
      readonly value: number;
      readonly modeName: string;
      readonly operand: string;
      readonly eaNote: string;
    };

    const specs: Readonly<Record<"based" | "index" | "based-index", RegisterAddressingSpec>> = {
      based: { instruction: "MOV AX, [BX + 3H]", ea: bx + 3, label: "BX (base register)", value: bx, modeName: "Based", operand: "BX + 3H", eaNote: "Base register + displacement" },
      index: { instruction: "MOV AX, [DI + 3H]", ea: di + 3, label: "DI (index register)", value: di, modeName: "Index", operand: "DI + 3H", eaNote: "Index register + displacement" },
      "based-index": { instruction: "MOV AX, [BX][DI]", ea: bx + di, label: "BX (base)", value: bx, modeName: "Based-Index", operand: "BX + DI", eaNote: "Base + index register, no displacement" },
    } as const;

    const spec = specs[mode];
    const ea = spec.ea & 0xffff;
    const physical = base + ea;
    const word = r.readWord(physical);
    r.setRegister("AX", word);

    const steps: AddressingStep[] = [
      { label: "Instruction", value: spec.instruction, note: spec.eaNote },
      { label: "DS × 10H", value: `${formatHex(base, 5)}H`, tone: "accent", note: "Segment base" },
      { label: spec.label, value: formatHex(spec.value), tone: "accent", note: "Current value" },
    ];

    if (mode !== "based-index") {
      steps.push(
        { label: "Displacement", value: "0003H", note: "Literal in instruction" },
        { label: `EA = ${spec.operand.split(" + ")[0]} + disp`, value: formatHex(ea), tone: "accent", note: `${formatHex(spec.value)}H + 0003H = ${formatHex(ea)}` },
      );
    } else {
      steps.push({ label: "EA = BX + DI", value: formatHex(ea), tone: "accent", note: `${formatHex(bx)}H + ${formatHex(di)}H = ${formatHex(ea)}` });
      steps.push({ label: "DI (index)", value: formatHex(di), tone: "accent", note: "Current value" });
    }

    steps.push(
      { label: "Physical = DS×10H + EA", value: `${formatHex(physical, 5)}H`, tone: "accent", note: `${formatHex(base, 5)}H + ${formatHex(ea)}H = ${formatHex(physical, 5)}H` },
      { label: "Read word", value: formatHex(word), tone: "ok", memoryAddress: physical, word: true, note: `lo=${formatHex(r.readByte(physical), 2)} hi=${formatHex(r.readByte(physical + 1), 2)} (little-endian)` },
      { label: "AX ← word", value: formatHex(word), tone: "ok", note: "AX updated" },
    );

    return {
      instruction: spec.instruction,
      steps,
      result: { value: `AX = ${formatHex(word)}`, note: `${spec.modeName} — EA=${formatHex(ea)}H phys=${formatHex(physical, 5)}H` },
    };
  }
}
