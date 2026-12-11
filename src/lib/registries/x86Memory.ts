import { ADDRESSING_MODES, addressingModeLabel, type AddressingModeId, type RegisterMemoryModeId } from "@domain/shared/addressing-modes";
import { formatHex } from "@domain/shared/numbers";

function freezeRecord<T extends Record<string | number, number>>(value: T): Readonly<T> {
  return Object.freeze({ ...value });
}

function buildRegisterCatalog(
  entries: ReadonlyArray<readonly [string, number]>,
): Readonly<Record<string, number>> {
  return freezeRecord(Object.fromEntries(entries));
}

function buildMemoryImage(base: number, bytes: readonly number[]): Readonly<Record<number, number>> {
  const image: Record<number, number> = {};
  bytes.forEach((byte, offset) => {
    image[base + offset] = byte;
  });
  return freezeRecord(image);
}

function buildMemoryRows(base: number, rowCount: number, stride: number): readonly number[] {
  return Object.freeze(Array.from({ length: rowCount }, (_, index) => base + index * stride));
}

export const MEMORY_BASE = 0x20000;
export const MEMORY_ROW_STRIDE = 8;

export const outsideShownMemoryMessage = (physicalHex: string): string =>
  `Address ${physicalHex}H is outside shown memory — no value to read.`;

export const immediateDemo = Object.freeze({
  value: 0xf231,
  hexLabel: "F231H",
  instruction: "MOV AX, F231H",
});


/** Compact little-endian demo image used by the 8086 addressing lab. */
const MEMORY_BYTES = Object.freeze([
  0x23, 0xaa, 0x01, 0x22, 0x19, 0x00, 0xfe, 0x64,
  0x04, 0x32, 0xb2, 0x78, 0x15, 0x01, 0xf2, 0x3f,
  0x24, 0x5b, 0xed, 0x02, 0x89, 0x50, 0xc3, 0xbb,
  0x11, 0x21, 0x45, 0xfd, 0xa2, 0x00, 0x00, 0x00,
]);

export const initialRegisters = buildRegisterCatalog([
  ["AX", 0xaa00],
  ["BX", 0x0006],
  ["CX", 0],
  ["DX", 0],
  ["DS", 0x2000],
  ["ES", 0x3000],
  ["SS", 0x4000],
  ["BP", 0],
  ["SI", 0],
  ["DI", 0x000c],
  ["SP", 0],
  ["IP", 0],
]);

export type RegisterState = Record<keyof typeof initialRegisters, number>;

export const registerNames = Object.freeze(Object.keys(initialRegisters));

export const editableRegisters = Object.freeze(["AX", "BX", "DS", "DI", "SI", "BP"] as const);

export const initialMemory = buildMemoryImage(MEMORY_BASE, MEMORY_BYTES);

export const memoryRows = buildMemoryRows(MEMORY_BASE, MEMORY_BYTES.length / MEMORY_ROW_STRIDE, MEMORY_ROW_STRIDE);

export type AddressingModeDefinition = { readonly id: AddressingModeId; readonly label: string };

export const addressingModes: readonly AddressingModeDefinition[] = ADDRESSING_MODES;

export function memoryOffsetHeaders(stride = MEMORY_ROW_STRIDE): readonly string[] {
  return Object.freeze(Array.from({ length: stride }, (_, offset) => `+${offset}`));
}

/** Shared demo CPU hex defaults used by addressing MC and related panes. */
export const demoCpuDefaults = Object.freeze({
  rax: "1122334455667788",
  bx: formatHex(initialRegisters.BX),
  di: formatHex(initialRegisters.DI),
  ds: formatHex(initialRegisters.DS),
});

export interface RegisterAddressingLab {
  readonly instruction: string;
  readonly sourceRegister: "BX" | "DI";
  readonly operand: string;
  readonly eaNote: string;
  readonly displacement: number | null;
}

/** Lab operands for based / index / based-index demos (EA filled at runtime). */
export const registerAddressingLabs: Readonly<Record<RegisterMemoryModeId, RegisterAddressingLab>> = Object.freeze({
  based: {
    instruction: "MOV AX, [BX + 3H]",
    sourceRegister: "BX",
    operand: "BX + 3H",
    eaNote: "Base register + displacement",
    displacement: 3,
  },
  index: {
    instruction: "MOV AX, [DI + 3H]",
    sourceRegister: "DI",
    operand: "DI + 3H",
    eaNote: "Index register + displacement",
    displacement: 3,
  },
  "based-index": {
    instruction: "MOV AX, [BX][DI]",
    sourceRegister: "BX",
    operand: "BX + DI",
    eaNote: "Base + index register, no displacement",
    displacement: null,
  },
});

export { addressingModeLabel };
