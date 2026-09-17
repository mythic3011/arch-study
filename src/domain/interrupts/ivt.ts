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

export interface PriorityRow {
  readonly inputs: readonly (0 | 1 | null)[];
  readonly addressBits: readonly number[];
  readonly valid: boolean;
}

export interface PriorityEncoder {
  readonly deviceLabels: readonly string[];
  readonly rows: readonly PriorityRow[];
  readonly vectorFromCode: Readonly<Record<number, number>>;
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
  const offset = combineLittleEndianWord(memory[i] ?? 0, memory[i + 1] ?? 0);
  const segment = combineLittleEndianWord(memory[i + 2] ?? 0, memory[i + 3] ?? 0);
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

export function resolvePriority(encoder: PriorityEncoder, requests: readonly boolean[]) {
  const bits = requests.map((on) => (on ? 1 : 0));
  for (const row of encoder.rows) {
    if (!row.valid) continue;
    if (!row.inputs.every((expected, index) => expected === null || expected === bits[index])) continue;
    let code = 0;
    row.addressBits.forEach((bit, index) => { code |= (bit & 1) << index; });
    let chosen = -1;
    for (let index = 0; index < requests.length; index += 1) {
      if (requests[index] && row.inputs[index] !== 0) { chosen = index; break; }
    }
    if (chosen < 0) chosen = requests.findIndex(Boolean);
    const vector = encoder.vectorFromCode[code] ?? code;
    return {
      deviceIndex: chosen >= 0 ? chosen : null,
      code,
      vector,
      steps: [
        { label: "Requests", value: encoder.deviceLabels.map((l, i) => `${l}=${requests[i] ? 1 : 0}`).join(" "), tone: "accent" as const },
        { label: "Encoder", value: `code=${code}, V=1` },
        { label: "Winner", value: chosen >= 0 ? encoder.deviceLabels[chosen]! : "none", tone: "ok" as const },
        { label: "Vector", value: `${vector} (${formatHex(vector, 2)}H)`, tone: "ok" as const },
      ] satisfies StepContract[],
    };
  }
  return { deviceIndex: null, code: null, vector: null, steps: [{ label: "No request", value: "V=0", tone: "warn" as const }] satisfies StepContract[] };
}
