import {
  gradeOccupancy,
  occupancyTimeline,
  scheduleUniprocessor,
  type UniAlgorithm,
  type UniProcess,
} from "@domain/scheduling/uniprocessor";
import type { RandomSource } from "@domain/shared/numbers";
import { uniprocessorPresets } from "@lib/registries/scheduling";

export interface SchedulingQuizQuestion {
  readonly algorithm: UniAlgorithm;
  readonly processes: readonly UniProcess[];
  readonly expected: readonly (number | null)[];
  readonly prompt: string;
  readonly presetLabel: string;
  readonly quantum?: number;
}

export function createSchedulingQuiz(random: RandomSource): SchedulingQuizQuestion {
  const preset = uniprocessorPresets[random.int(0, uniprocessorPresets.length - 1)]!;
  const roll = random.int(0, 3);
  const algorithm = (["fcfs", "spn", "hrrn", "rr"] as const)[roll]!;
  const quantum = algorithm === "rr" ? ([2, 3] as const)[random.int(0, 1)]! : undefined;
  const processes = preset.processes.map((p) => ({ id: p.id, arrival: p.arrival, service: p.service }));
  const schedule = scheduleUniprocessor(processes, algorithm, quantum ?? 2);
  const algoLabel = algorithm === "rr" ? `RR (q=${quantum})` : algorithm.toUpperCase();
  return {
    algorithm,
    processes,
    expected: occupancyTimeline(schedule),
    presetLabel: preset.label,
    quantum,
    prompt: `Paint the ${algoLabel} Gantt for the process table below.`,
  };
}

export function gradeSchedulingDrawing(
  question: SchedulingQuizQuestion,
  actual: readonly (number | null)[],
) {
  const grade = gradeOccupancy(question.expected, actual);
  return { correct: grade.correct, mismatches: grade.mismatches };
}
