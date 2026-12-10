import { parseHexBytes, type PriorityEncoder } from "@domain/interrupts/ivt";

export const interruptCopy = {
  title: "Interrupt IVT lab",
  intro: "Decode real-mode IVT entries and priority encoders the way EIE3343 tests ask them.",
  memoryTitle: "IVT memory dump",
  vectorLabel: "Vector",
  decodeTitle: "Decode steps",
  tableTitle: "IVT table",
  encoderTitle: "Priority encoder",
  intTitle: "INT n IVT slot",
  intLabel: "INT (hex)",
  runDecode: "Decode vector",
  runEncoder: "Resolve priority",
  runInt: "Show INT slot",
  subtitle: "Decode real-mode IVT entries: 4 bytes per vector, offset (IP) then segment (CS).",
  rules: "Slot = vector × 4. Bytes are little-endian: IP low, IP high, CS low, CS high. Physical address = CS × 10h + IP.",
  railTitle: "Memory and vector",
  strip: "IVT bytes",
  table: "Vectors",
  breakdown: "Physical address",
  editRaw: "Edit raw hex",
  hideRaw: "Hide raw hex",
  tableHint: "Click a row to select the vector.",
  base: { hex: "Hex", dec: "Dec" },
  cols: { vec: "Vector", slot: "Slot", ip: "Offset (IP)", cs: "Segment (CS)", phys: "Physical" },
  byteLabels: ["IP lo", "IP hi", "CS lo", "CS hi"],
} as const;

export const ivtPresets = [
  {
    id: "test2a",
    label: "Test 2A dump",
    bytes: parseHexBytes("20 2F 2E 2D 2C 2B 2A 29 28 27 26 25 24 23 22 21"),
    note: "LSB-first; D2 wins encoder → vector 0",
  },
  {
    id: "tut04-3",
    label: "Tut04 Fig.3",
    bytes: parseHexBytes("10 03 22 44 21 10 54 57 12 54 03 10 38 29 00 10"),
    note: "Tutorial 4 Figure 3",
  },
] as const;

export const encoderTest2a: PriorityEncoder = {
  deviceLabels: ["D0", "D1", "D2"],
  rows: [
    { inputs: [null, null, 1], addressBits: [0, 0], valid: true },
    { inputs: [null, 1, 0], addressBits: [1, 0], valid: true },
    { inputs: [1, 0, 0], addressBits: [0, 1], valid: true },
    { inputs: [0, 0, 0], addressBits: [0, 0], valid: false },
  ],
  vectorFromCode: { 0: 0, 1: 1, 2: 2 },
};

export const encoderTut3: PriorityEncoder = {
  deviceLabels: ["D0", "D1", "D2"],
  rows: [
    { inputs: [null, null, 1], addressBits: [0, 0], valid: true },
    { inputs: [1, 0, 0], addressBits: [1, 0], valid: true },
    { inputs: [0, 1, 0], addressBits: [0, 1], valid: true },
    { inputs: [1, 1, 0], addressBits: [1, 1], valid: true },
    { inputs: [0, 0, 0], addressBits: [0, 0], valid: false },
  ],
  vectorFromCode: { 0: 0, 1: 1, 2: 2, 3: 3 },
};
