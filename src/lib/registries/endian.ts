import { formatHex } from "@domain/shared/numbers";
import type { EndianQuestionStrategy } from "@domain/endian/EndianFakeOutService";

const hex = (value: number, width: number): string => `${formatHex(value, width)}H`;
const option = (label: string, correct = false) => ({ label, correct });

export const endianQuestionRanges = {
  byteMin: 0x10,
  byteMax: 0xef,
  addressMin: 0x1800,
  addressMax: 0x18f0,
} as const;

export const endianMessages = {
  selectFirst: "Select an answer first.",
  correct: "Correct",
  incorrect: "Fake到你",
  emptyQuestion: "Press Generate Trick",
  emptyAnswer: "— Select —",
} as const;

export const endianQuestionStrategies: readonly EndianQuestionStrategy[] = [
  {
    kind: "mem_to_ax",
    create: ({ lowByte, highByte, address, value }) => ({
      prompt: `Intel x86: MOV AX, [${hex(address, 4)}]. What value goes into AX?`,
      visual: { kind: "memory", cells: [{ address: hex(address, 4), value: hex(lowByte, 2) }, { address: hex(address + 1, 4), value: hex(highByte, 2) }] },
      options: [option(hex(value, 4), true), option(hex((lowByte << 8) | highByte, 4)), option(hex(lowByte, 2)), option(hex(highByte, 2))],
      explanation: `Lower address ${hex(address, 4)} holds ${hex(lowByte, 2)} → AL.\nHigher address ${hex(address + 1, 4)} holds ${hex(highByte, 2)} → AH.\nTherefore AX = ${hex(value, 4)}.`,
    }),
  },
  {
    kind: "ax_to_mem",
    create: ({ lowByte, highByte, value }) => ({
      prompt: `AX = ${hex(value, 4)}. On Intel x86, what is stored at the LOWER memory address?`,
      visual: { kind: "hint", text: `Register view: AH=${hex(highByte, 2)} · AL=${hex(lowByte, 2)}` },
      options: [option(hex(lowByte, 2), true), option(hex(highByte, 2)), option(hex(value, 4))],
      explanation: `AX=${hex(value, 4)} means AH=${hex(highByte, 2)} and AL=${hex(lowByte, 2)}.\nLittle-endian stores AL/low byte at the lower address.`,
    }),
  },
  {
    kind: "which_low",
    create: ({ lowByte, highByte, address }) => ({
      prompt: `Memory shows ${hex(address, 4)} → ${hex(lowByte, 2)} and ${hex(address + 1, 4)} → ${hex(highByte, 2)}. Which byte is the LOW byte?`,
      visual: { kind: "none" }, options: [option(hex(lowByte, 2), true), option(hex(highByte, 2))],
      explanation: "Intel little-endian: byte at the lower address is the low byte.",
    }),
  },
  {
    kind: "which_high",
    create: ({ lowByte, highByte, value }) => ({
      prompt: `AX = ${hex(value, 4)}. Which byte is AH?`, visual: { kind: "none" },
      options: [option(hex(highByte, 2), true), option(hex(lowByte, 2))],
      explanation: `AX=${hex(value, 4)} → AH=${hex(highByte, 2)}, AL=${hex(lowByte, 2)}.`,
    }),
  },
  {
    kind: "little_or_big",
    create: ({ lowByte, highByte, value }) => ({
      prompt: `Memory low→high address contains ${hex(lowByte, 2)} then ${hex(highByte, 2)}, while register value is ${hex(value, 4)}. Which endian is this?`,
      visual: { kind: "none" }, options: [option("Little-endian", true), option("Big-endian")],
      explanation: "Low byte first in memory = little-endian.",
    }),
  },
  {
    kind: "al_only",
    create: ({ lowByte, highByte, address, value }) => ({
      prompt: `MOV AL, [${hex(address, 4)}]. Memory[${hex(address, 4)}] = ${hex(lowByte, 2)} and next byte = ${hex(highByte, 2)}. What happens?`,
      visual: { kind: "none" }, options: [option(`AL = ${hex(lowByte, 2)}; next address not needed`, true), option(`AL = ${hex(highByte, 2)}`), option(`AX = ${hex(value, 4)}`)],
      explanation: "AL is only 8-bit, so the CPU reads one byte only.",
    }),
  },
  {
    kind: "ah_only",
    create: ({ highByte, value }) => ({
      prompt: `MOV AH, ${hex(highByte, 2)}. AX was ${hex(value, 4)}. Which part changes?`, visual: { kind: "none" },
      options: [option("AH only", true), option("AL only"), option("Whole AX is cleared first")],
      explanation: "AH is bits 15–8 of AX. Updating AH leaves AL unchanged.",
    }),
  },
];

export const endianContent = {
  introTitle: "Endian Fake-out — 專登fake你",
  intro: "Rule from class: Intel x86 uses little-endian. Lower memory address stores the low byte; higher memory address stores the high byte. The quiz deliberately mixes register view, memory view, and byte order so you have to identify which view you are reading.",
  quizTitle: "Random trick question", answerLabel: "Your answer", generate: "Generate Trick", check: "Check answer",
  visualTitle: "Core visual", visualHeading: "Memory view → Register view", flow: "↓ little-endian load into AX ↓",
  coreCells: [{ address: "low address", value: "69H", role: "LOW byte" }, { address: "high address", value: "18H", role: "HIGH byte" }],
  registerBytes: [{ name: "AH", value: "18H", role: "high byte" }, { name: "AL", value: "69H", role: "low byte" }],
  result: { label: "AX", value: "1869H" }, whyTitle: "Why this fakes people",
  traps: [{ label: "Memory order", value: "69 18", note: "low address → high address", bad: false }, { label: "Register value", value: "1869H", note: "human-readable high byte first", bad: false }, { label: "Common trap", value: "6918H", note: "copying memory display order directly into AX", bad: true }],
  comparisonTitle: "Little vs Big Endian",
  comparisons: [{ title: "Little-endian — Intel x86", text: "Value = 1869H\n\n1867H → 69H   (low byte)\n1868H → 18H   (high byte)" }, { title: "Big-endian — comparison", text: "Value = 1869H\n\n1867H → 18H   (high byte)\n1868H → 69H   (low byte)" }],
  explanationTitle: "Answer explanation",
} as const;
