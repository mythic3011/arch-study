import { ADDRESSING_MODES } from "@domain/shared/addressing-modes";
import { segmentBase } from "@domain/shared/real-mode";
import { memoryWidthRegisters, REGISTER_FAMILY } from "@domain/shared/register-family";
import { demoCpuDefaults } from "@lib/registries/x86Memory";
import type { ChoiceContract, StepContract } from "@lib/contracts/presentation";
import { formatHex } from "@domain/shared/numbers";
import type { AddressingCopy, MemoryExecutionContext } from "@domain/assessment/addressing";
import type { MemoryWidthCopy } from "@domain/assessment/memory-width";
import type { AddressingQuestionDefinition, MemoryRegister } from "@domain/assessment/types";

const hex = (value: number, width = 4): string => `${formatHex(value, width)}H`;

export const addressingQuestionDefinitions: readonly AddressingQuestionDefinition[] = [
  { mode: "immediate", destination: "AX", sourceTemplate: "IMM16", kind: "imm16" },
  { mode: "immediate", destination: "AL", sourceTemplate: "IMM8", kind: "imm8" },
  { mode: "immediate", destination: "AH", sourceTemplate: "IMM8", kind: "ah8" },
  { mode: "immediate", destination: "EAX", sourceTemplate: "IMM32", kind: "eax32" },
  { mode: "register", destination: "AX", sourceTemplate: "BX", kind: "reg16" },
  { mode: "register", destination: "AL", sourceTemplate: "DL", kind: "reg8", sourceValue: 0x34 },
  { mode: "direct", destination: "AL", sourceTemplate: "[DISP]", kind: "direct8" },
  { mode: "direct", destination: "AX", sourceTemplate: "[DISP]", kind: "direct16" },
  { mode: "based", destination: "AX", sourceTemplate: "[BX + DISP]", kind: "based16" },
  { mode: "index", destination: "AX", sourceTemplate: "[DI + DISP]", kind: "index16" },
  { mode: "based-index", destination: "AX", sourceTemplate: "[BX + DI]", kind: "bidx16" },
  { mode: "immediate", destination: "AL", sourceTemplate: "IMM16_BAD", kind: "overflow8" },
  { mode: "immediate", destination: "AX", sourceTemplate: "IMM32_BAD", kind: "overflow16" },
];

export const addressingModeChoices: readonly ChoiceContract[] = [
  { value: "", label: "— Select —" },
  ...ADDRESSING_MODES.map((mode) => ({ value: mode.id, label: mode.label })),
];

const immediateSteps = (
  register: string,
  value: number,
  bits: number,
  fitNote: string,
  executeNote: string,
): readonly StepContract[] => [
  { label: "Immediate value", value: hex(value, bits / 4), tone: "accent", note: fitNote },
  { label: "Execute", value: `${register} ← ${hex(value, bits / 4)}`, tone: "ok", note: executeNote },
];

export const addressingCopy: AddressingCopy = {
  invalidRax: "RAX must be 1–16 hex digits",
  gradeMissing: "No MC answer selected. CPU simulation still runs.",
  gradeCorrect: (mode) => `Correct: ${mode}`,
  gradeWrong: (selected, correct) => `Wrong: selected ${selected}; correct is ${correct}.`,
  decodeLabel: "Decode",
  decodeNote: "CPU follows the actual instruction, not your MC choice.",
  stepText: {
    overflow8: (context) => [
      { label: "Destination", value: "AL = 8-bit", note: "Capacity: 00H–FFH" },
      { label: "Source", value: `${hex(context.question.immediate16)} needs 16-bit`, tone: "warn", note: "Too wide for AL" },
      { label: "Assembler check", value: "Immediate mode is correct, operand width is invalid", tone: "bad", note: "Instruction rejected; register state unchanged." },
    ],
    overflow16: (context) => [
      { label: "Destination", value: "AX = 16-bit", note: "Capacity: 0000H–FFFFH" },
      { label: "Source", value: `${hex(context.question.immediate32, 8)} needs more than 16-bit`, tone: "warn", note: "Too wide for AX" },
      { label: "Assembler check", value: "Immediate mode is correct, operand width is invalid", tone: "bad", note: "Instruction rejected; register state unchanged." },
    ],
    imm16: (context) => immediateSteps("AX", context.question.immediate16, 16, "No memory lookup", "Only lower 16 bits change"),
    imm8: (context) => immediateSteps("AL", context.question.immediate8, 8, "Fits AL", "Only bits 7–0 change"),
    ah8: (context) => immediateSteps("AH", context.question.immediate8, 8, "Fits AH", "Only bits 15–8 change"),
    eax32: (context) => immediateSteps("EAX", context.question.immediate32, 32, "Fits EAX", "x86-64 rule: upper RAX[63:32] becomes 00000000H"),
    reg16: (context) => [
      { label: "Read source", value: `BX = ${hex(context.bx)}`, tone: "accent", note: "Source remains unchanged" },
      { label: "Execute", value: "AX ← BX", tone: "ok", note: "16-bit → 16-bit" },
    ],
    reg8: (context) => [
      { label: "Read source", value: `DL = ${hex(context.question.sourceValue ?? 0, 2)}`, tone: "accent", note: "Teaching state" },
      { label: "Execute", value: "AL ← DL", tone: "ok", note: "8-bit → 8-bit" },
    ],
    direct8: [], direct16: [], based16: [], index16: [], bidx16: [],
  },
  memorySteps: (context: MemoryExecutionContext) => [
    { label: "Segment base", value: `DS ${hex(context.ds)} × 10H = ${hex(segmentBase(context.ds), 5)}`, tone: "accent", note: "Real Mode" },
    { label: "Effective address", value: `EA = ${hex(context.effectiveAddress)}`, tone: "accent", note: "Offset inside DS" },
    { label: "Physical address", value: hex(context.physicalAddress, 5), tone: "ok", note: "DS base + EA" },
    {
      label: "Memory read",
      value: `${context.bytes === 1 ? "byte" : "word"} = ${hex(context.value, context.bytes * 2)}`,
      tone: "ok",
      note: context.bytes === 1 ? "Teaching simulator value" : "Little-endian teaching value",
    },
    {
      label: "Execute",
      value: `${context.bytes === 1 ? "AL" : "AX"} ← ${hex(context.value, context.bytes * 2)}`,
      tone: "ok",
      note: "Partial update",
    },
  ],
};

export const memoryWidthStrategies: Readonly<Record<MemoryRegister, { readonly bytes: number }>> = Object.freeze(
  Object.fromEntries(memoryWidthRegisters.map((member) => [member.register, { bytes: member.byteWidth }])) as Record<MemoryRegister, { readonly bytes: number }>,
);

export const memoryWidthCopy: MemoryWidthCopy = {
  invalidAddress: "Start address must be hex",
  invalidByte: "Each memory byte must be 00–FF",
  insufficientBytes: (register, needed, supplied) => `${register} needs ${needed} byte(s), but only ${supplied} byte(s) were supplied.`,
  destinationStep: (register, bytes) => ({
    label: "Destination width",
    value: `${register} = ${bytes * 8}-bit = ${bytes} byte(s)`,
    tone: "accent",
    note: `CPU must collect ${bytes} consecutive byte(s).`,
  }),
  readStep: (address, byte, first) => ({
    label: `Read memory [${hex(address)}]`, value: hex(byte, 2), tone: first ? "accent" : "neutral",
    note: first ? "Lowest address → least-significant byte (little-endian)" : "Next higher address",
  }),
  combineStep: (bytes, result) => ({
    label: "Combine bytes (little-endian)", value: `${[...bytes].reverse().map((byte) => hex(byte, 2)).join(" ")} → ${result}H`,
    tone: "ok", note: "Low address byte appears on the right side of the final register value.",
  }),
  finalStep: (register, result) => ({ label: "Final register value", value: `${register} = ${result}H`, tone: "ok" }),
};

export const assessmentUi = {
  addressing: {
    title: "Random Addressing Mode MC",
    intro: "Question code is randomly generated from an instruction library. You choose the addressing mode first. The CPU simulator then executes the actual instruction anyway, so a wrong MC answer does not stop execution. Operand-width errors are shown separately.",
    questionTitle: "Random question", emptyInstruction: "Press Generate Question", choiceLabel: "Your addressing mode",
    generate: "Generate Question", run: "Run + Check", cpuTitle: "CPU state",
    fields: { rax: "RAX", bx: "BX", di: "DI", ds: "DS" },
    defaults: { ...demoCpuDefaults },
    familyTitle: "Register family — big → small",
    family: REGISTER_FAMILY.filter((member) => member.inFamilyDiagram).map((member) => {
      const notes: Record<string, { note: string; transition?: string }> = {
        RAX: { note: "full register" },
        EAX: { note: "write clears upper 32 bits in x86-64", transition: "↓ lower 32 bits" },
        AX: { note: "contains AH + AL", transition: "↓ lower 16 bits" },
        AH: { note: "bits 15–8" },
        AL: { note: "bits 7–0" },
      };
      const copy = notes[member.name];
      return { name: member.name, width: `${member.widthBits}-bit`, note: copy.note, ...(copy.transition ? { transition: copy.transition } : {}) };
    }),
    familyHint: "Think Docker partial update: RAX = whole container state. AX/AH/AL update only a slice. EAX is special in x86-64: writing it zeroes the upper half of RAX.",
    mcTitle: "MC result", executionTitle: "Execution trace", registerTitle: "Register result",
    raxTransition: (before: string, after: string) => `RAX: ${before} → ${after}`,
    partName: (name: string, width: number) => `${name} (${width}-bit)`,
    valueTransition: (before: string, after: string) => `${before} → ${after}`,
    gradeHint: "The addressing mode describes where the source operand comes from. Operand-width validity is checked separately.",
  },
  memory: {
    title: "Memory Width Rule — destination decides how many bytes to read",
    intro: "Core rule from class: if the destination is wider than one memory byte, continue reading the next higher memory address until the destination width is filled. On Intel x86, little-endian means the byte at the lower address becomes the low byte.",
    exampleTitle: "Class example", exampleInstruction: "MOV AX, [1867H]",
    exampleMemory: [
      { address: "1867H", byte: "69H", role: "low byte" },
      { address: "1868H", byte: "18H", role: "high byte" },
    ],
    memoryArrow: "→ next higher address →",
    exampleSteps: [
      { label: "Destination width", value: "AX = 16-bit = 2 bytes", note: "So one memory byte is not enough." },
      { label: "Read starting address", value: "[1867H] = 69H", note: "Lower address gives the low byte in little-endian." },
      { label: "Need one more byte", value: "[1868H] = 18H", note: "Read the next higher memory address." },
      { label: "Combine into AX", value: "AX = 1869H", tone: "ok", note: "high byte 18H + low byte 69H → 1869H" },
    ] satisfies readonly StepContract[],
    comparisonTitle: "Why MOV AX, 69H is different",
    comparisons: [
      { instruction: "MOV AX, 69H", hint: "Immediate value 69H is a number, not a one-byte memory cell. It can be represented as 0069H and loaded into AX." },
      { instruction: "MOV AX, [1867H]", hint: "Memory access is different: AX asks for a 16-bit word, so the CPU reads two consecutive bytes." },
    ],
    alInstruction: "MOV AL, [1867H]",
    alSteps: [
      { label: "AL width", value: "8-bit = 1 byte" },
      { label: "Read only one byte", value: "AL = 69H", tone: "ok", note: "No need to read 1868H." },
    ] satisfies readonly StepContract[],
    ruleTitle: "General rule — 8 / 16 / 32 / 64-bit destination",
    rules: memoryWidthRegisters.map((member) => ({
      register: member.register,
      width: `${member.widthBits}-bit`,
      bytes: `${member.byteWidth} byte${member.byteWidth > 1 ? "s" : ""}`,
      range: member.byteWidth === 1
        ? "read [addr]"
        : `read [addr]..[addr+${member.byteWidth - 1}]`,
    })),
    ruleHint: "Networking mental model: destination width is like asking for a packet containing N bytes. If one address stores one byte, the CPU walks through consecutive addresses until it has all N bytes.",
    testerTitle: "Interactive rule tester", registerLabel: "Destination register", addressLabel: "Start address (hex)",
    bytesLabel: "Memory bytes (hex, low → high address)", run: "Run read",
    defaults: { register: "AX" as MemoryRegister, address: "1867", bytes: "69 18 34 12 78 56 34 12" },
    registerOption: (name: string, bits: number) => `${name} (${bits}-bit)`,
  },
} as const;
