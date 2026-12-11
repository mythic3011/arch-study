import { encoderTableFigure, interruptCircuitFigure, ivtDumpFigure, type FigureSpec } from "@domain/figures/figure-spec";
import { ENCODER_FIXTURES, allRequestCombinations, resolveEncoder } from "@domain/interrupts/encoder";
import {
  decodeIvtEntry,
  intVectorAddresses,
  ivtDecodeSteps,
} from "@domain/interrupts/ivt";
import { formatHex, type RandomSource } from "@domain/shared/numbers";
import type { StepContract } from "@lib/contracts/presentation";
import { ivtPresets } from "@lib/registries/interrupts";

export interface InterruptQuizQuestion {
  readonly kind: "isr-physical" | "int-slot";
  readonly prompt: string;
  readonly expectedHex: string;
  readonly steps: readonly StepContract[];
  /** Figures the prompt refers to (circuit, truth table, memory dump); empty for INT-slot questions. */
  readonly figures: readonly FigureSpec[];
}

export function createInterruptQuiz(random: RandomSource): InterruptQuizQuestion {
  if (random.int(0, 1) === 0) {
    const preset = ivtPresets[random.int(0, ivtPresets.length - 1)]!;
    const encoder = ENCODER_FIXTURES[random.int(0, ENCODER_FIXTURES.length - 1)]!;
    // Only request sets whose whole 4-byte vector lies inside the shown dump.
    const candidates = allRequestCombinations(encoder).filter((requests) => {
      const vector = resolveEncoder(encoder, requests).vector;
      return vector !== null && (vector + 1) * 4 <= preset.bytes.length;
    });
    if (candidates.length === 0) throw new Error(`No ${encoder.id} request fits the ${preset.id} dump`);
    const requests = candidates[random.int(0, candidates.length - 1)]!;
    const priority = resolveEncoder(encoder, requests);
    const vector = priority.vector;
    if (vector === null) throw new Error("Generated requests did not raise an interrupt");
    const entry = decodeIvtEntry(preset.bytes, vector);
    const raised = encoder.devices.filter((_, i) => requests[i]).join(", ");
    return {
      kind: "isr-physical",
      prompt: `${encoder.figureCaption} (${encoder.cpu}) with the ${encoder.tableCaption} truth table and the “${preset.label}” memory dump. Requests raised: ${raised}. ISR physical start?`,
      expectedHex: formatHex(entry.physical, 5),
      steps: [...priority.steps, ...ivtDecodeSteps(entry, preset.bytes)],
      figures: [interruptCircuitFigure(encoder), encoderTableFigure(encoder), ivtDumpFigure(preset.bytes, `Memory from address 0000H (${preset.label})`)],
    };
  }
  const vector = [0x08, 0x10, 0x20, 0x21][random.int(0, 3)]!;
  const info = intVectorAddresses(vector);
  return {
    kind: "int-slot",
    prompt: `Physical address of the IVT entry for INT ${formatHex(vector, 2)}H?`,
    expectedHex: formatHex(info.physical, 5),
    steps: info.steps,
    figures: [],
  };
}

export function gradeInterruptQuiz(question: InterruptQuizQuestion, answer: string): boolean {
  const norm = (value: string) => value.trim().replace(/^0x/i, "").replace(/h$/i, "").toUpperCase().replace(/^0+/, "") || "0";
  return norm(answer) === norm(question.expectedHex);
}
