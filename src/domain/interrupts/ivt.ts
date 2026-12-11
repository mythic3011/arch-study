import { combineLittleEndianWord } from "@domain/shared/little-endian";
import { formatHex } from "@domain/shared/numbers";
import { physicalAddress20 } from "@domain/shared/real-mode";
import type { StepContract } from "@lib/contracts/presentation";

export interface IvtEntry {
  readonly vector: number;
  readonly slotAddress: number;
  readonly offset: number;
  readonly segment: number;
  readonly physical: number;
}

export function parseHexBytes(text: string): number[] {
  return text
    .trim()
    .split(/[\s,]+/)
    .filter(Boolean)
    .map((token) => {
      const value = Number.parseInt(token.replace(/h$/i, ""), 16);
      if (!Number.isFinite(value) || value < 0 || value > 0xff) throw new Error(`Invalid byte: ${token}`);
      return value;
    });
}

export function decodeIvtEntry(memory: readonly number[], vector: number, base = 0): IvtEntry {
  const slotAddress = base + vector * 4;
  const i = slotAddress - base;
  const byte = (k: number): number => {
    const value = memory[i + k];
    if (value === undefined) throw new Error(`Vector ${vector} needs byte ${formatHex(slotAddress + k, 5)}H, which is outside the dump`);
    return value;
  };
  const offset = combineLittleEndianWord(byte(0), byte(1));
  const segment = combineLittleEndianWord(byte(2), byte(3));
  return { vector, slotAddress, offset, segment, physical: physicalAddress20(segment, offset) };
}

export function decodeIvtTable(memory: readonly number[], count: number, base = 0): readonly IvtEntry[] {
  return Array.from({ length: count }, (_, vector) => decodeIvtEntry(memory, vector, base));
}

export function ivtDecodeSteps(entry: IvtEntry, memory: readonly number[], base = 0): readonly StepContract[] {
  const i = entry.slotAddress - base;
  const bytes = [memory[i] ?? 0, memory[i + 1] ?? 0, memory[i + 2] ?? 0, memory[i + 3] ?? 0];
  return [
    { label: `IVT slot INT ${formatHex(entry.vector, 2)}H`, value: `${formatHex(entry.slotAddress, 5)}H .. +3`, tone: "accent", note: "vector × 4" },
    { label: "Bytes (LE)", value: bytes.map((b) => formatHex(b, 2)).join(" "), note: "off lo, off hi, seg lo, seg hi" },
    { label: "Offset:Segment", value: `${formatHex(entry.offset, 4)}:${formatHex(entry.segment, 4)}`, tone: "ok" },
    { label: "ISR physical", value: `${formatHex(entry.physical, 5)}H`, tone: "ok", note: `(seg<<4)+off` },
  ];
}

export function intVectorAddresses(vector: number) {
  const physical = vector * 4;
  return {
    physical,
    logical: `0000:${formatHex(physical, 4)}`,
    steps: [
      { label: `INT ${formatHex(vector, 2)}H`, value: `${vector}`, tone: "accent" as const },
      { label: "Physical IVT address", value: `${formatHex(physical, 5)}H`, tone: "ok" as const, note: "vector × 4" },
      { label: "Logical", value: `0000:${formatHex(physical, 4)}` },
    ] satisfies StepContract[],
  };
}
