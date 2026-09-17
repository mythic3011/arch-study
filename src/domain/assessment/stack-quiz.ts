import { gradeStackLabels, interruptPushOps, runStack, type StackOp } from "@domain/stack/stack";
import { formatHex, type RandomSource } from "@domain/shared/numbers";
import type { StepContract } from "@lib/contracts/presentation";

export interface StackQuizQuestion {
  readonly prompt: string;
  readonly ss: number;
  readonly sp: number;
  readonly ops: readonly StackOp[];
  readonly expectedLabelsLowToHigh: readonly string[];
  readonly steps: readonly StepContract[];
}

export function createStackQuiz(random: RandomSource): StackQuizQuestion {
  const ss = 0x1000;
  const sp = 0x0100;
  if (random.int(0, 1) === 0) {
    const flags = random.int(0x200, 0x2ff);
    const cs = random.int(0x1000, 0x1fff);
    const ip = random.int(0x0100, 0x0fff);
    const ops = interruptPushOps(flags, cs, ip);
    const snap = runStack(ss, sp, ops);
    return {
      prompt: `Interrupt FLAGS=${formatHex(flags, 4)}H CS=${formatHex(cs, 4)}H IP=${formatHex(ip, 4)}H. Arrange stack low→high (TOS top).`,
      ss, sp, ops,
      expectedLabelsLowToHigh: snap.wordsLowToHigh.map((w) => w.label),
      steps: snap.steps,
    };
  }
  const ops: StackOp[] = [
    { kind: "push", label: "AX", value: random.int(0x1000, 0x1fff) },
    { kind: "push", label: "BX", value: random.int(0x2000, 0x2fff) },
    { kind: "push", label: "CX", value: random.int(0x3000, 0x3fff) },
  ];
  const snap = runStack(ss, sp, ops);
  return {
    prompt: "PUSH AX, PUSH BX, PUSH CX — arrange low→high (TOS top).",
    ss, sp, ops,
    expectedLabelsLowToHigh: snap.wordsLowToHigh.map((w) => w.label),
    steps: snap.steps,
  };
}

export function gradeStackQuiz(question: StackQuizQuestion, actual: readonly string[]) {
  return gradeStackLabels(question.expectedLabelsLowToHigh, actual);
}
