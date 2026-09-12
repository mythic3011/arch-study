export type RegisterState = Record<keyof typeof initialRegisters, number>;

const initialRegistersValue = {
  AX: 0xaa00,
  BX: 0x0006,
  CX: 0,
  DX: 0,
  DS: 0x2000,
  ES: 0x3000,
  SS: 0x4000,
  BP: 0,
  SI: 0,
  DI: 0x000c,
  SP: 0,
  IP: 0,
};

export const initialRegisters: Readonly<Record<string, number>> = Object.freeze(initialRegistersValue);

export const registerNames = Object.freeze([
  "AX", "BX", "CX", "DX", "DS", "ES", "SS", "BP", "SI", "DI", "SP", "IP",
]);

const initialMemoryValue: Record<number, number> = {
  0x20000: 0x23, 0x20001: 0xaa, 0x20002: 0x01, 0x20003: 0x22,
  0x20004: 0x19, 0x20005: 0x00, 0x20006: 0xfe, 0x20007: 0x64,
  0x20008: 0x04, 0x20009: 0x32, 0x2000a: 0xb2, 0x2000b: 0x78,
  0x2000c: 0x15, 0x2000d: 0x01, 0x2000e: 0xf2, 0x2000f: 0x3f,
  0x20010: 0x24, 0x20011: 0x5b, 0x20012: 0xed, 0x20013: 0x02,
  0x20014: 0x89, 0x20015: 0x50, 0x20016: 0xc3, 0x20017: 0xbb,
  0x20018: 0x11, 0x20019: 0x21, 0x2001a: 0x45, 0x2001b: 0xfd,
  0x2001c: 0xa2, 0x2001d: 0x00, 0x2001e: 0x00, 0x2001f: 0x00,
};

export const initialMemory: Readonly<Record<number, number>> = Object.freeze(initialMemoryValue);

export const memoryRows = Object.freeze([0x20000, 0x20008, 0x20010, 0x20018]);

export interface AddressingModeDefinition {
  readonly id: "immediate" | "register" | "direct" | "based" | "index" | "based-index";
  readonly label: string;
}

export const addressingModes = Object.freeze([
  { id: "immediate", label: "Immediate" },
  { id: "register", label: "Register" },
  { id: "direct", label: "Direct" },
  { id: "based", label: "Based" },
  { id: "index", label: "Index" },
  { id: "based-index", label: "Based-Index" },
]);
