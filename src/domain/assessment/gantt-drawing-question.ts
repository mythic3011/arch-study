/**
 * Game 3: uniprocessor Gantt drawing question generator. Nothing is preset:
 * the process table, algorithm and quantum are all generated from the
 * injected RandomSource. Uses the existing uniprocessor scheduler as the
 * answer source.
 *
 * Generated tables have strictly increasing integer arrivals (no simultaneous
 * arrivals) so the only tie rules a student needs are the ones printed in the
 * prompt: FCFS/SPN/HRRN ties go to the earlier arrival; in RR a process that
 * arrives as a quantum expires is queued before the preempted one.
 */
import {
  scheduleUniprocessor,
  type UniAlgorithm,
  type UniProcess,
  type UniSchedule,
} from "@domain/scheduling/uniprocessor";
import type { StateSegment } from "@domain/scheduling/state-simulator";
import { TICKS_PER_UNIT } from "@domain/scheduling/ticks";
import type { RandomSource } from "@domain/shared/numbers";

export interface GanttDrawingQuestion {
  readonly algorithm: UniAlgorithm;
  readonly quantum: number | undefined;
  readonly processes: readonly UniProcess[];
  readonly schedule: UniSchedule;
  /** Expected run boxes in ticks, one row per process id. */
  readonly expected: readonly StateSegment[];
  readonly maxTime: number;
  readonly prompt: string;
}

const ALGORITHMS: readonly UniAlgorithm[] = ["fcfs", "spn", "hrrn", "rr"];
const ALGORITHM_LABEL: Readonly<Record<UniAlgorithm, string>> = {
  fcfs: "FCFS",
  spn: "SPN (shortest process next)",
  hrrn: "HRRN (highest response ratio next)",
  rr: "Round robin",
};

export function createGanttDrawingQuestion(random: RandomSource): GanttDrawingQuestion {
  const count = random.int(4, 5);
  let arrival = 0;
  const processes: UniProcess[] = Array.from({ length: count }, (_, i) => {
    if (i > 0) arrival += random.int(1, 3);
    return { id: String.fromCharCode(65 + i), arrival, service: random.int(1, 6) };
  });
  const algorithm = ALGORITHMS[random.int(0, ALGORITHMS.length - 1)] ?? "fcfs";
  const quantum = algorithm === "rr" ? random.int(1, 3) : undefined;
  const schedule = scheduleUniprocessor(processes, algorithm, quantum ?? 2);
  const expected = schedule.segments.map((segment): StateSegment => ({
    row: processes[segment.processIndex]?.id ?? "?",
    type: "run",
    start: segment.start * TICKS_PER_UNIT,
    end: segment.end * TICKS_PER_UNIT,
  }));
  const label = algorithm === "rr" ? `${ALGORITHM_LABEL.rr} (quantum ${quantum})` : ALGORITHM_LABEL[algorithm];
  return {
    algorithm,
    quantum,
    processes,
    schedule,
    expected,
    maxTime: schedule.makespan,
    prompt: `Draw the ${label} schedule. Ties go to the earlier arrival; in round robin, a process arriving when a quantum expires is queued before the preempted one. Then give the average turnaround and waiting times.`,
  };
}

export interface AverageAnswer {
  readonly turnaround: number | null;
  readonly waiting: number | null;
}

export interface AverageGrade {
  readonly turnaroundCorrect: boolean;
  readonly waitingCorrect: boolean;
}

/** Averages are compared to 0.01, the precision the course tables use. */
export function gradeAverages(question: GanttDrawingQuestion, answer: AverageAnswer): AverageGrade {
  const close = (want: number, got: number | null): boolean => got !== null && Number.isFinite(got) && Math.abs(want - got) <= 0.01 + 1e-9;
  return {
    turnaroundCorrect: close(question.schedule.averageTurnaround, answer.turnaround),
    waitingCorrect: close(question.schedule.averageWaiting, answer.waiting),
  };
}
