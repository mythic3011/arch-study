import { createArrayAddressingQuestion } from "@domain/assessment/array-addressing-question";
import { TEST1_KINDS } from "@domain/assessment/test1-questions";
import { ADDRESSING_MODES, type AddressingModeId } from "@domain/shared/addressing-modes";
import { segmentBase } from "@domain/shared/real-mode";
import {
  memoryWidthRegisters,
  REGISTER_FAMILY,
  registerFamilyWidths,
  type RegisterFamilyName,
} from "@domain/shared/register-family";
import { classLittleEndianParts } from "@lib/registries/classLittleEndian";
import { demoCpuDefaults } from "@lib/registries/x86Memory";
import type { ChoiceContract, StepContract } from "@lib/contracts/presentation";
import { formatHex } from "@domain/shared/numbers";
import type { AddressingCopy, ExecutionContext, MemoryExecutionContext } from "@domain/assessment/addressing";
import type { MemoryWidthCopy } from "@domain/assessment/memory-width";
import type {
  AddressingKind,
  AddressingQuestionDefinition,
  ImmediateWidthBits,
  MemoryOperandForm,
  MemoryRegister,
} from "@domain/assessment/types";

const hex = (value: number, width = 4): string => `${formatHex(value, width)}H`;

type ImmediateDestination = Exclude<RegisterFamilyName, "RAX">;

const IMMEDIATE_DESTINATIONS = ["AX", "AL", "AH", "EAX"] as const satisfies readonly ImmediateDestination[];

const IMMEDIATE_KIND = {
  AX: "imm16",
  AL: "imm8",
  AH: "ah8",
  EAX: "eax32",
} as const satisfies Record<ImmediateDestination, AddressingKind>;

const IMMEDIATE_NOTES = {
  AX: { fitNote: "No memory lookup", executeNote: "Only lower 16 bits change" },
  AL: { fitNote: "Fits AL", executeNote: "Only bits 7–0 change" },
  AH: { fitNote: "Fits AH", executeNote: "Only bits 15–8 change" },
  EAX: { fitNote: "Fits EAX", executeNote: "x86-64 rule: upper RAX[63:32] becomes 00000000H" },
} as const satisfies Record<ImmediateDestination, { fitNote: string; executeNote: string }>;

const REGISTER_QUESTIONS = [
  { mode: "register", destination: "AX", kind: "reg16", source: { type: "register", name: "BX" } },
  { mode: "register", destination: "AL", kind: "reg8", source: { type: "register", name: "DL" }, sourceValue: 0x34 },
] as const satisfies readonly AddressingQuestionDefinition[];

const OVERFLOW_QUESTIONS = [
  { mode: "immediate", destination: "AL", kind: "overflow8", source: { type: "immediate", bits: 16, overflow: true } },
  { mode: "immediate", destination: "AX", kind: "overflow16", source: { type: "immediate", bits: 32, overflow: true } },
] as const satisfies readonly AddressingQuestionDefinition[];

const MEMORY_OPERANDS: Record<
  Exclude<AddressingModeId, "immediate" | "register">,
  { form: MemoryOperandForm; destinations: readonly { destination: string; kind: AddressingKind }[] }
> = {
  direct: { form: "disp", destinations: [{ destination: "AL", kind: "direct8" }, { destination: "AX", kind: "direct16" }] },
  based: { form: "bx+disp", destinations: [{ destination: "AX", kind: "based16" }] },
  index: { form: "di+disp", destinations: [{ destination: "AX", kind: "index16" }] },
  "based-index": { form: "bx+di", destinations: [{ destination: "AX", kind: "bidx16" }] },
};

function immediateBits(destination: ImmediateDestination): ImmediateWidthBits {
  return registerFamilyWidths[destination] as ImmediateWidthBits;
}

function immediateQuestions(): readonly AddressingQuestionDefinition[] {
  return IMMEDIATE_DESTINATIONS.map((destination) => ({
    mode: "immediate",
    destination,
    kind: IMMEDIATE_KIND[destination],
    source: { type: "immediate", bits: immediateBits(destination) },
  }));
}

function memoryQuestions(): readonly AddressingQuestionDefinition[] {
  return ADDRESSING_MODES.flatMap((mode) => {
    if (mode.id === "immediate" || mode.id === "register") return [];
    const spec = MEMORY_OPERANDS[mode.id];
    return spec.destinations.map((destination) => ({
      mode: mode.id,
      destination: destination.destination,
      kind: destination.kind,
      source: { type: "memory" as const, form: spec.form },
    }));
  });
}

export const addressingQuestionDefinitions: readonly AddressingQuestionDefinition[] = Object.freeze([
  ...immediateQuestions(),
  ...REGISTER_QUESTIONS,
  ...memoryQuestions(),
  ...OVERFLOW_QUESTIONS,
]);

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

function immediateValue(context: ExecutionContext, bits: ImmediateWidthBits): number {
  if (bits === 8) return context.question.immediate8;
  if (bits === 16) return context.question.immediate16;
  return context.question.immediate32;
}

function immediateStepText(): Pick<AddressingCopy["stepText"], "imm16" | "imm8" | "ah8" | "eax32"> {
  return Object.fromEntries(
    IMMEDIATE_DESTINATIONS.map((destination) => {
      const bits = immediateBits(destination);
      const notes = IMMEDIATE_NOTES[destination];
      return [
        IMMEDIATE_KIND[destination],
        (context: ExecutionContext) => immediateSteps(destination, immediateValue(context, bits), bits, notes.fitNote, notes.executeNote),
      ];
    }),
  ) as Pick<AddressingCopy["stepText"], "imm16" | "imm8" | "ah8" | "eax32">;
}

function overflowSteps(
  destination: string,
  destBits: number,
  sourceBits: ImmediateWidthBits,
  sourceWidthNote: string,
): (context: ExecutionContext) => readonly StepContract[] {
  const capacity = `${hex(0, destBits / 4)}–${"F".repeat(destBits / 4)}H`;
  return (context) => [
    { label: "Destination", value: `${destination} = ${destBits}-bit`, note: `Capacity: ${capacity}` },
    { label: "Source", value: `${hex(immediateValue(context, sourceBits), sourceBits / 4)} ${sourceWidthNote}`, tone: "warn", note: `Too wide for ${destination}` },
    { label: "Assembler check", value: "Immediate mode is correct, operand width is invalid", tone: "bad", note: "Instruction rejected; register state unchanged." },
  ];
}

function registerSteps(
  sourceName: string,
  destination: string,
  bits: number,
  sourceNote: string,
  valueOf: (context: ExecutionContext) => number,
): (context: ExecutionContext) => readonly StepContract[] {
  return (context) => [
    { label: "Read source", value: `${sourceName} = ${hex(valueOf(context), bits / 4)}`, tone: "accent", note: sourceNote },
    { label: "Execute", value: `${destination} ← ${sourceName}`, tone: "ok", note: `${bits}-bit → ${bits}-bit` },
  ];
}

const MEMORY_KINDS = ["direct8", "direct16", "based16", "index16", "bidx16"] as const;

const unusedMemoryStepText = Object.fromEntries(MEMORY_KINDS.map((kind) => [kind, [] as const])) as unknown as Record<
  (typeof MEMORY_KINDS)[number],
  readonly StepContract[]
>;

export const addressingCopy: AddressingCopy = {
  invalidRax: "RAX must be 1–16 hex digits",
  gradeMissing: "No MC answer selected. CPU simulation still runs.",
  gradeCorrect: (mode) => `Correct: ${mode}`,
  gradeWrong: (selected, correct) => `Wrong: selected ${selected}; correct is ${correct}.`,
  decodeLabel: "Decode",
  decodeNote: "CPU follows the actual instruction, not your MC choice.",
  stepText: {
    ...immediateStepText(),
    overflow8: overflowSteps("AL", 8, 16, "needs 16-bit"),
    overflow16: overflowSteps("AX", 16, 32, "needs more than 16-bit"),
    reg16: registerSteps("BX", "AX", 16, "Source remains unchanged", (context) => context.bx),
    reg8: registerSteps("DL", "AL", 8, "Teaching state", (context) => context.question.sourceValue ?? 0),
    ...unusedMemoryStepText,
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

function memoryClassExample() {
  const { address: start, low, high, word, bytes } = classLittleEndianParts();
  const startH = hex(start);
  const nextH = hex(start + 1);
  const lowH = hex(low, 2);
  const highH = hex(high, 2);
  const wordH = hex(word);
  return {
    exampleInstruction: `MOV AX, [${startH}]`,
    exampleMemory: [
      { address: startH, byte: lowH, role: "low byte" },
      { address: nextH, byte: highH, role: "high byte" },
    ],
    exampleSteps: [
      { label: "Destination width", value: "AX = 16-bit = 2 bytes", note: "So one memory byte is not enough." },
      { label: "Read starting address", value: `[${startH}] = ${lowH}`, note: "Lower address gives the low byte in little-endian." },
      { label: "Need one more byte", value: `[${nextH}] = ${highH}`, note: "Read the next higher memory address." },
      { label: "Combine into AX", value: `AX = ${wordH}`, tone: "ok" as const, note: `high byte ${highH} + low byte ${lowH} → ${wordH}` },
    ] satisfies readonly StepContract[],
    comparisons: [
      { instruction: `MOV AX, ${lowH}`, hint: `Immediate value ${lowH} is a number, not a one-byte memory cell. It can be represented as ${hex(low)} and loaded into AX.` },
      { instruction: `MOV AX, [${startH}]`, hint: "Memory access is different: AX asks for a 16-bit word, so the CPU reads two consecutive bytes." },
    ],
    alInstruction: `MOV AL, [${startH}]`,
    alSteps: [
      { label: "AL width", value: "8-bit = 1 byte" },
      { label: "Read only one byte", value: `AL = ${lowH}`, tone: "ok" as const, note: `No need to read ${nextH}.` },
    ] satisfies readonly StepContract[],
    comparisonTitle: `Why MOV AX, ${lowH} is different`,
    defaults: {
      register: "AX" as MemoryRegister,
      address: formatHex(start),
      bytes: bytes.map((byte) => formatHex(byte, 2)).join(" "),
    },
  };
}

const classExample = memoryClassExample();

const FAMILY_NOTES: Record<RegisterFamilyName, { note: string; transition?: string }> = {
  RAX: { note: "full register" },
  EAX: { note: "write clears upper 32 bits in x86-64", transition: "↓ lower 32 bits" },
  AX: { note: "contains AH + AL", transition: "↓ lower 16 bits" },
  AH: { note: "bits 15–8" },
  AL: { note: "bits 7–0" },
};

export const assessmentUi = {
  addressing: {
    title: "Random Addressing Mode MC",
    intro: "Question code is randomly generated from an instruction library. You choose the addressing mode first. The CPU simulator then executes the actual instruction anyway, so a wrong MC answer does not stop execution. Operand-width errors are shown separately.",
    questionTitle: "Random question", emptyInstruction: "Press New question", choiceLabel: "Which addressing mode is the source operand?",
    generate: "New question", run: "Check answer", cpuTitle: "CPU state",
    stepInstruction: "Look at the source operand of this instruction.",
    givenTitle: "Given state (before the instruction runs)", editGiven: "Edit values", doneEditing: "Done",
    showFamily: "Show register family reference", hideFamily: "Hide reference",
    fields: { rax: "Accumulator (initial, hex)", bx: "BX", di: "DI", ds: "DS" },
    defaults: { ...demoCpuDefaults },
    familyTitle: "Register family — big → small",
    family: REGISTER_FAMILY.filter((member) => member.inFamilyDiagram).map((member) => {
      const copy = FAMILY_NOTES[member.name];
      return { name: member.name, width: `${member.widthBits}-bit`, note: copy.note, ...(copy.transition ? { transition: copy.transition } : {}) };
    }),
    familyHint: "Think Docker partial update: RAX = whole container state. AX/AH/AL update only a slice. EAX is special in x86-64: writing it zeroes the upper half of RAX.",
    mcTitle: "MC result", executionTitle: "Execution trace", registerTitle: "Register result",
    destinationTransition: (destination: string, before: string, after: string) => `${destination}: ${before} → ${after}`,
    partName: (name: string, width: number) => `${name} (${width}-bit)`,
    valueTransition: (before: string, after: string) => `${before} → ${after}`,
    gradeHint: "The addressing mode describes where the source operand comes from. Operand-width validity is checked separately.",
  },
  memory: {
    title: "Memory Width Rule — destination decides how many bytes to read",
    intro: "Core rule from class: if the destination is wider than one memory byte, continue reading the next higher memory address until the destination width is filled. On Intel x86, little-endian means the byte at the lower address becomes the low byte.",
    exampleTitle: "Class example",
    ...classExample,
    memoryArrow: "→ next higher address →",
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
    registerOption: (name: string, bits: number) => `${name} (${bits}-bit)`,
  },
} as const;




export const interruptQuizCopy = {
  title: "Interrupt IVT quiz",
  intro: "Decode ISR starts from dumps/encoders, or find INT n IVT slots.",
  generate: "New question",
  check: "Check",
  answerLabel: "Answer (hex)",
} as const;

export const schedulingQuizCopy = {
  title: "Scheduling Gantt quiz",
  intro: "The process table is drawn below (not just named). Pick a process, paint the timeline, then check. Covers FCFS, SPN, HRRN, and RR.",
  generate: "New question",
  check: "Check drawing",
  clear: "Clear timeline",
  palette: "Select a process, then click time cells to paint",
} as const;

export const stackQuizCopy = {
  title: "Stack assessment",
  intro: "Drag pushed words into low→high order (TOS on top). Interrupt order: FLAGS, CS, IP.",
  generate: "New question",
  check: "Check stack",
  clear: "Clear slots",
  bank: "Drag into slots",
} as const;

export const mixedMcCopy = {
  title: "Mixed multiple choice",
  intro: "IVT slots, scheduling, stack order, page faults, and Round Robin — pick one answer.",
  generate: "New question",
  check: "Check",
} as const;

export const fillBlankCopy = {
  title: "Fill in the blank",
  intro: "Type the hex address, turnaround, fault count, or SP after interrupt pushes.",
  generate: "New question",
  check: "Check",
  answerLabel: "Answer",
} as const;

export const processTimingCopy = {
  title: "Process timing (draw)",
  intro:
    "Real-test style: draw the timing diagram, record the ready queue, then submit. Nothing is graded until you submit; your answering time is shown only after. Tie rule: a process that becomes ready (arrival, syscall return) at the instant a quantum expires is queued before the expired one.",
  generate: "New question",
  submit: "Submit",
  tools: { run: "Run", syscall: "Syscall (xxx)", event: "Event (//)", erase: "Erase" },
  queueHeading: "Ready queue records (you choose the T values; running process first)",
  drawHeading: "Drag on a row to draw a box (snaps to 0.1)",
} as const;

export const threadTimingCopy = {
  title: "Thread timing (draw)",
  intro:
    "Test Q3 style: one thread table, drawn twice. User-level threads: the kernel schedules processes, a syscall blocks the whole process, and each thread gets 1 unit inside its process slot. Kernel-level threads: the kernel schedules threads and only the caller blocks. Submit when done; your answering time is shown only afterwards.",
  generate: "New question",
  submit: "Submit",
} as const;

export const ganttDrawCopy = {
  title: "CPU scheduling Gantt (draw)",
  intro:
    "Every table is generated, nothing is preset. Draw one box per run on the process rows, then enter the averages and submit. Your answering time is shown only after submitting.",
  generate: "New question",
  submit: "Submit",
  avgTurnaround: "Average turnaround",
  avgWaiting: "Average waiting",
} as const;

export const realTimeDrawCopy = {
  title: "Real-time scheduling (draw)",
  intro:
    "Every task set is generated. Draw the RM / EDF / fixed-priority schedule over one hyperperiod, say whether every job meets its deadline D (default: the period; D may be shorter), then submit. Your answering time is shown only after submitting.",
  generate: "New question",
  submit: "Submit",
  allMet: "Every job meets its deadline D?",
} as const;

export const ragDrawCopy = {
  title: "Resource allocation graph (draw)",
  intro:
    "Every scenario is generated. Drag from a resource to a process for 'holds', from a process to a resource for 'waiting for' (drag the same pair again to remove it). Resource dots are instances. Then name the deadlocked processes and submit; your answering time is shown only after.",
  generate: "New question",
  submit: "Submit",
  deadlocked: "Deadlocked processes (select none if no deadlock)",
} as const;

export const bankerDrawCopy = {
  title: "Banker's algorithm (safe sequence)",
  intro:
    "Every state is generated. Work out Available and the Need matrix, then click the processes in the order they can safely finish, or tick 'unsafe'. Any valid safe sequence is accepted. Your answering time is shown only after you submit.",
  generate: "New question",
  submit: "Submit",
  sequence: "Safe sequence (click in order; click again to remove)",
  unsafe: "No safe sequence (state is unsafe)",
} as const;

export const interruptCopy = {
  title: "Interrupt vector lookup",
  intro:
    "Every question is generated. Use the priority encoder table and the memory dump to find the interrupt service routine address: encoder outputs, vector address, IP, CS, then physical address. Your answering time is shown only after you submit.",
  generate: "New question",
  submit: "Submit",
  assumptions:
    "Requests are ANDed with the mask register (0 = masked); the first matching truth-table row wins. Vector = the encoder outputs as a binary number with A0 as the LSB (A1A0 or A2A1A0); vector address = vector x 4. Each vector is 4 bytes, LSB first: IP (2 bytes) then CS (2 bytes). Physical address = CS x 10H + IP.",
} as const;

export const test1CalcCopy = {
  title: "Test calculations",
  intro:
    "Every question is generated: addressing modes, segmentation, two-level paging, cache hit/miss, hit rate and EAT, pipeline, 80286 descriptors, direct-mapped cache, real-time schedulability (utilisation, RM bound, EDF / RM / fixed priority verdicts), and assembly code in an independent version (each instruction on its own) and a dependent version (each uses the previous result). Hex answers accept 1F100, 1F100H or 0x1f100. Your answering time is shown only after you submit.",
  generate: "New question",
  submit: "Submit",
} as const;

export const initiationDenialCopy = {
  title: "Process initiation denial",
  intro:
    "Every question is generated. A process can start only if the total resources cover the maximum claims of every started process. Type the claim sum, click the processes you can admit (as many as possible; several answers exist), then type what is left over. Your answering time is shown only after you submit.",
  generate: "New question",
  submit: "Submit",
  admit: "Admitted processes (click to add or remove)",
} as const;

/** Question-type groups for the Test 1 picker, keyed by TEST1_KINDS id (UI grouping only). */
/** Test 1 question types: the domain list plus the array addressing pattern. */
export const test1Kinds = [
  ...TEST1_KINDS,
  { id: "array-addressing", label: "Addressing: array (ARR[SI], ARR[BX+SI])", create: createArrayAddressingQuestion },
] as const;

export const test1KindGroups: Readonly<Record<string, string>> = {
  addressing: "Memory and addressing",
  "array-addressing": "Memory and addressing",
  segmentation: "Memory and addressing",
  "segment-range": "Memory and addressing",
  descriptor: "Memory and addressing",
  paging: "Memory and addressing",
  cache: "Cache",
  eat: "Cache",
  "cache-followup": "Cache",
  "cache-format": "Cache",
  "cache-slots": "Cache",
  "cache-loop": "Cache",
  pipeline: "Pipeline and assembly",
  "pipeline-speedup": "Pipeline and assembly",
  "asm-independent": "Pipeline and assembly",
  "asm-dependent": "Pipeline and assembly",
  "interrupt-variants": "Interrupts",
  "interrupt-encoder": "Interrupts",
  "banker-variants": "Scheduling and deadlock",
  "realtime-judgement": "Scheduling and deadlock",
};

export const test2CalcCopy = {
  title: "Test 2 calculations",
  intro:
    "Every question is generated: CPU scheduling (FCFS, SPN, HRRN, round robin) finish times and averages, Banker's algorithm (available, all safe sequences, resource requests) and real-time schedulability (utilisation, RM bound, EDF / RM / fixed priority verdicts). Averages accept 2 decimal places. Your answering time is shown only after you submit.",
  generate: "New question",
  submit: "Submit",
} as const;

export const examCopy = {
  title: "Exam mode",
  intro:
    "A mixed paper drawn from the Test 1 and Test 2 question types. Answer every question before the clock runs out, then submit once: nothing is marked until the end, and the paper is submitted automatically when time is up.",
  start: "Start exam",
  submit: "Submit paper",
  again: "New paper",
  scopes: [
    { id: "both", label: "Test 1 + Test 2" },
    { id: "test1", label: "Test 1 only" },
    { id: "test2", label: "Test 2 only" },
  ],
  counts: [4, 6, 8, 10],
  minutesPerQuestion: 4,
} as const;
