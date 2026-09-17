import {
  decodeIvtEntry,
  intVectorAddresses,
  ivtDecodeSteps,
  resolvePriority,
} from "@domain/interrupts/ivt";
import { formatHex, type RandomSource } from "@domain/shared/numbers";
import type { StepContract } from "@lib/contracts/presentation";
import { encoderTest2a, ivtPresets } from "@lib/registries/interrupts";

export interface InterruptQuizQuestion {
  readonly kind: "isr-physical" | "int-slot";
  readonly prompt: string;
  readonly expectedHex: string;
  readonly steps: readonly StepContract[];
}

export function createInterruptQuiz(random: RandomSource): InterruptQuizQuestion {
  if (random.int(0, 1) === 0) {
    const preset = ivtPresets[random.int(0, ivtPresets.length - 1)]!;
    const requests = encoderTest2a.deviceLabels.map((_, index) => index === encoderTest2a.deviceLabels.length - 1);
    const priority = resolvePriority(encoderTest2a, requests);
    const vector = priority.vector ?? 0;
    const entry = decodeIvtEntry(preset.bytes, vector);
    return {
      kind: "isr-physical",
      prompt: `Dump “${preset.label}”, ${encoderTest2a.deviceLabels.at(-1)} requesting. ISR physical start?`,
      expectedHex: formatHex(entry.physical, 5),
      steps: [...priority.steps, ...ivtDecodeSteps(entry, preset.bytes)],
    };
  }
  const vector = [0x08, 0x10, 0x20, 0x21][random.int(0, 3)]!;
  const info = intVectorAddresses(vector);
  return {
    kind: "int-slot",
    prompt: `Physical address of the IVT entry for INT ${formatHex(vector, 2)}H?`,
    expectedHex: formatHex(info.physical, 5),
    steps: info.steps,
  };
}

export function gradeInterruptQuiz(question: InterruptQuizQuestion, answer: string): boolean {
  const norm = (value: string) => value.trim().replace(/^0x/i, "").replace(/h$/i, "").toUpperCase().replace(/^0+/, "") || "0";
  return norm(answer) === norm(question.expectedHex);
}
