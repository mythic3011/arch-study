import { intVectorAddresses } from "@domain/interrupts/ivt";
import { simulatePageReplacement } from "@domain/memory/page-replacement";
import { scheduleUniprocessor } from "@domain/scheduling/uniprocessor";
import { interruptPushOps, runStack } from "@domain/stack/stack";
import { formatHex, type RandomSource } from "@domain/shared/numbers";
import type { StepContract } from "@lib/contracts/presentation";

export type MixedKind = "mc" | "blank";

export interface MixedChoice {
  readonly id: string;
  readonly label: string;
}

export interface MixedQuestion {
  readonly id: string;
  readonly kind: MixedKind;
  readonly topic: string;
  readonly prompt: string;
  readonly choices?: readonly MixedChoice[];
  readonly accepted: readonly string[];
  readonly steps: readonly StepContract[];
}

function normalize(value: string): string {
  return value.trim().replace(/^0x/i, "").replace(/h$/i, "").toUpperCase().replace(/\s+/g, "");
}

export function gradeMixedAnswer(question: MixedQuestion, answer: string): boolean {
  const got = normalize(answer);
  return question.accepted.some((item) => normalize(item) === got);
}

function shuffle<T>(random: RandomSource, items: readonly T[]): T[] {
  const next = [...items];
  for (let i = next.length - 1; i > 0; i -= 1) {
    const j = random.int(0, i);
    const tmp = next[i]!;
    next[i] = next[j]!;
    next[j] = tmp;
  }
  return next;
}

export function createMixedMcQuestion(random: RandomSource): MixedQuestion {
  const roll = random.int(0, 4);
  if (roll === 0) {
    const vector = [0x08, 0x10, 0x20, 0x21][random.int(0, 3)]!;
    const info = intVectorAddresses(vector);
    const correct = formatHex(info.physical, 5);
    const options = shuffle(random, [
      correct,
      formatHex(vector, 5),
      formatHex(vector * 4 + 2, 5),
      formatHex((vector + 1) * 4, 5),
    ]);
    return {
      id: `mc-ivt-${vector}`,
      kind: "mc",
      topic: "Interrupts",
      prompt: `Real-mode physical address of the IVT entry for INT ${formatHex(vector, 2)}H?`,
      choices: options.map((label, index) => ({ id: String(index), label: `${label}H` })),
      accepted: [correct, `${correct}H`],
      steps: info.steps,
    };
  }
  if (roll === 1) {
    const processes = [
      { id: "A", arrival: 0, service: 3 },
      { id: "B", arrival: 1, service: 2 },
      { id: "C", arrival: 3, service: 1 },
    ];
    const schedule = scheduleUniprocessor(processes, "spn");
    const correct = processes[schedule.segments[0]!.processIndex]!.id;
    return {
      id: "mc-spn-first",
      kind: "mc",
      topic: "Scheduling",
      prompt: "A(0,3), B(1,2), C(3,1). Under SPN, who runs first?",
      choices: shuffle(random, ["A", "B", "C", "idle"]).map((label, index) => ({ id: String(index), label })),
      accepted: [correct],
      steps: [
        { label: "t=0 ready", value: "Only A has arrived", tone: "accent" },
        { label: "First to run", value: correct, tone: "ok" },
      ],
    };
  }
  if (roll === 2) {
    const snap = runStack(0x1000, 0x0100, interruptPushOps(0x246, 0x1000, 0x0200));
    const tos = snap.wordsLowToHigh[0]!.label;
    return {
      id: "mc-stack-tos",
      kind: "mc",
      topic: "Stack",
      prompt: "After 8086 interrupt entry, which word is at TOS (lowest address)?",
      choices: shuffle(random, ["IP", "CS", "FLAGS", "SP"]).map((label, index) => ({ id: String(index), label })),
      accepted: [tos, "IP"],
      steps: snap.steps,
    };
  }
  if (roll === 3) {
    const result = simulatePageReplacement([1, 2, 3, 2, 1, 4], 3, "fifo");
    const correct = String(result.faults);
    return {
      id: "mc-fifo-faults",
      kind: "mc",
      topic: "Paging",
      prompt: "Refs 1 2 3 2 1 4, 3 frames, FIFO. Page faults?",
      choices: shuffle(random, [correct, String(result.faults + 1), String(Math.max(1, result.faults - 1)), "6"]).map(
        (label, index) => ({ id: String(index), label }),
      ),
      accepted: [correct],
      steps: [{ label: "FIFO faults", value: correct, tone: "ok" }],
    };
  }
  return {
    id: "mc-rr-quantum",
    kind: "mc",
    topic: "Scheduling",
    prompt: "Round robin quantum 2: a job with service 5 is first preempted after how many units?",
    choices: shuffle(random, ["2", "5", "1", "3"]).map((label, index) => ({ id: String(index), label })),
    accepted: ["2"],
    steps: [
      { label: "RR", value: "Run at most one quantum per turn", tone: "accent" },
      { label: "First slice", value: "min(2,5)=2", tone: "ok" },
    ],
  };
}

export function createFillBlankQuestion(random: RandomSource): MixedQuestion {
  const roll = random.int(0, 3);
  if (roll === 0) {
    const vector = [0x08, 0x10, 0x20][random.int(0, 2)]!;
    const info = intVectorAddresses(vector);
    return {
      id: `blank-ivt-${vector}`,
      kind: "blank",
      topic: "Interrupts",
      prompt: `INT ${formatHex(vector, 2)}H IVT physical address = ______ H`,
      accepted: [formatHex(info.physical, 5), formatHex(info.physical, 4), String(info.physical)],
      steps: info.steps,
    };
  }
  if (roll === 1) {
    const processes = [
      { id: "A", arrival: 3, service: 5 },
      { id: "B", arrival: 0, service: 7 },
      { id: "C", arrival: 2, service: 4 },
      { id: "D", arrival: 1, service: 4 },
    ];
    const schedule = scheduleUniprocessor(processes, "rr", 2);
    const tatB = schedule.metrics.find((m) => m.id === "B")!.turnaround;
    return {
      id: "blank-rr-tat-b",
      kind: "blank",
      topic: "Scheduling",
      prompt: "A(3,5) B(0,7) C(2,4) D(1,4), RR q=2. Turnaround of B = ______",
      accepted: [String(tatB)],
      steps: [{ label: "B turnaround", value: String(tatB), tone: "ok", note: "finish − arrival" }],
    };
  }
  if (roll === 2) {
    const result = simulatePageReplacement([7, 0, 1, 2, 0, 3, 0, 4], 3, "lru");
    return {
      id: "blank-lru-faults",
      kind: "blank",
      topic: "Paging",
      prompt: "Refs 7 0 1 2 0 3 0 4, 3 frames, LRU. Faults = ______",
      accepted: [String(result.faults)],
      steps: [{ label: "LRU faults", value: String(result.faults), tone: "ok" }],
    };
  }
  const snap = runStack(0x3000, 0x00f0, interruptPushOps(0x320, 0x2000, 0x0100));
  const sp = formatHex(snap.sp, 4);
  return {
    id: "blank-stack-sp",
    kind: "blank",
    topic: "Stack",
    prompt: "Start SS:SP = 3000:00F0. After interrupt FLAGS/CS/IP pushes, SP = ______ H",
    accepted: [sp, `${sp}H`],
    steps: snap.steps,
  };
}
