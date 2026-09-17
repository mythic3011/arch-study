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
}

export function createSchedulingQuiz(random: RandomSource): SchedulingQuizQuestion {
  const preset = uniprocessorPresets[random.int(0, uniprocessorPresets.length - 1)]!;
  const algorithm = (["fcfs", "spn", "hrrn"] as const)[random.int(0, 2)]!;
  const processes = preset.processes.map((p) => ({ id: p.id, arrival: p.arrival, service: p.service }));
  const schedule = scheduleUniprocessor(processes, algorithm);
  return {
    algorithm,
    processes,
    expected: occupancyTimeline(schedule),
    prompt: `Paint the ${algorithm.toUpperCase()} Gantt for “${preset.label}”.`,
  };
}

export function gradeSchedulingDrawing(question: SchedulingQuizQuestion, actual: readonly (number | null)[]) {
  return gradeOccupancy(question.expected, actual);
}
