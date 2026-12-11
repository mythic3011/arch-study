import { formatHex } from "@domain/shared/numbers";
import { combineLittleEndianWord } from "@domain/shared/little-endian";
import { segmentBase } from "@domain/shared/real-mode";
import type { AddressingModeId, RegisterMemoryModeId } from "@domain/shared/addressing-modes";
import { asByte8, asWord16 } from "@domain/shared/words";
import type { StepContract } from "@lib/contracts/presentation";
import {
  addressingModeLabel,
  immediateDemo,
  initialMemory,
  initialRegisters,
  outsideShownMemoryMessage,
  registerAddressingLabs,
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
  /** Set when the access cannot be performed (e.g. address outside shown memory); no value is read. */
  readonly error?: string;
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
  isShown(address: number): boolean { return this.memory[address] !== undefined; }
  readByte(address: number): number {
    const byte = this.memory[address];
    if (byte === undefined) throw new RangeError(outsideShownMemoryMessage(formatHex(address, 5)));
    return byte;
  }
  readWord(address: number): number { return combineLittleEndianWord(this.readByte(address), this.readByte(address + 1)); }
}

/**
 * Runs one addressing mode on a fresh repository built from the input registers,
 * so no state (e.g. AL) leaks from a previous run.
 */
export function runAddressing(
  mode: AddressingModeId,
  inputs: Readonly<Record<string, number>> = initialRegisters,
  memory: Readonly<Record<number, number>> = initialMemory,
): { readonly output: AddressingResult; readonly registers: Readonly<Record<string, number>> } {
  const repository = new X86MemoryRepository({ ...inputs }, memory);
  const output = new AddressingCommandService(repository).execute(mode);
  return { output, registers: repository.getRegisters() };
}

function outsideMemory(instruction: string, steps: readonly AddressingStep[], physical: number): AddressingResult {
  const error = outsideShownMemoryMessage(formatHex(physical, 5));
  return { instruction, steps, result: { value: "—", note: error }, error };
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
        if (!r.isShown(address)) {
          return outsideMemory("MOV AH, [8H]", [
            { label: "Instruction", value: "MOV AH, [8H]", note: "Fixed offset from DS segment" },
            { label: "Physical = DS×10H + disp", value: `${formatHex(address, 5)}H`, tone: "bad", note: outsideShownMemoryMessage(formatHex(address, 5)) },
          ], address);
        }
        const loaded = r.readByte(address);
        const ax = (loaded << 8) | asByte8(r.getRegister("AX"));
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
        return this.executeRegisterAddressing(mode, base);
    }
  }

  private executeRegisterAddressing(mode: RegisterMemoryModeId, base: number): AddressingResult {
    const r = this.repository;
    const bx = r.getRegister("BX");
    const di = r.getRegister("DI");
    const lab = registerAddressingLabs[mode];
    const sourceValue = lab.sourceRegister === "BX" ? bx : di;
    const ea = asWord16(
      mode === "based-index" ? bx + di : sourceValue + (lab.displacement ?? 0),
    );
    const physical = base + ea;
    if (!r.isShown(physical) || !r.isShown(physical + 1)) {
      const bad = r.isShown(physical) ? physical + 1 : physical;
      return outsideMemory(lab.instruction, [
        { label: "Instruction", value: lab.instruction, note: lab.eaNote },
        { label: "EA", value: formatHex(ea), tone: "accent", note: `Source value ${formatHex(sourceValue)}H` },
        { label: "Physical = DS×10H + EA", value: `${formatHex(physical, 5)}H`, tone: "bad", note: outsideShownMemoryMessage(formatHex(bad, 5)) },
      ], bad);
    }
    const word = r.readWord(physical);
    r.setRegister("AX", word);
    const modeName = addressingModeLabel(mode);

    const sourceLabel =
      lab.sourceRegister === "DI"
        ? "DI (index register)"
        : mode === "based-index"
          ? "BX (base)"
          : "BX (base register)";

    const steps: AddressingStep[] = [
      { label: "Instruction", value: lab.instruction, note: lab.eaNote },
      { label: "DS × 10H", value: `${formatHex(base, 5)}H`, tone: "accent", note: "Segment base" },
      { label: sourceLabel, value: formatHex(sourceValue), tone: "accent", note: "Current value" },
    ];

    if (lab.displacement !== null) {
      steps.push(
        { label: "Displacement", value: "0003H", note: "Literal in instruction" },
        {
          label: `EA = ${lab.operand.split(" + ")[0]} + disp`,
          value: formatHex(ea),
          tone: "accent",
          note: `${formatHex(sourceValue)}H + 0003H = ${formatHex(ea)}`,
        },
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
      instruction: lab.instruction,
      steps,
      result: { value: `AX = ${formatHex(word)}`, note: `${modeName} — EA=${formatHex(ea)}H phys=${formatHex(physical, 5)}H` },
    };
  }
}
