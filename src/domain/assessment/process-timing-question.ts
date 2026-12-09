/**
 * Game 1: process state timing question generator. Pure; randomness is
 * injected. Every time value is a multiple of 0.1 so the 0.1-snapping board
 * can express the full answer.
 *
 * Required queue instants: every box start (all simulator snapshots) is
 * required for process-level questions. The official solutions print a line
 * for each box start at process level (Test 2A Q2a prints all of them).
 */
import {
  formatQueueLine,
  simulateStates,
  toQueueRecords,
  type QueueRecord,
  type StateSimulationResult,
  type StateSimulatorConfig,
  type TaskSpec,
} from "@domain/scheduling/state-simulator";
import { TICKS_PER_UNIT } from "@domain/scheduling/ticks";
import type { RandomSource } from "@domain/shared/numbers";

export interface ProcessTimingQuestion {
  readonly tasks: readonly TaskSpec[];
  readonly config: StateSimulatorConfig;
  readonly result: StateSimulationResult;
  readonly expectedQueue: readonly QueueRecord[];
  /** Instants (units) whose queue the student must report. */
  readonly requiredTs: readonly number[];
  /** Board length in whole units. */
  readonly maxTime: number;
  readonly prompt: string;
}

export function createProcessTimingQuestion(random: RandomSource): ProcessTimingQuestion {
  const count = random.int(3, 4);
  const useRatio = random.int(0, 1) === 1;
  const highSlot = random.int(0, count - 1);
  const lowSlot = (highSlot + random.int(1, count - 1)) % count;
  let arrivalTenths = 0;
  const tasks: TaskSpec[] = [];
  for (let i = 0; i < count; i += 1) {
    if (i > 0) arrivalTenths += random.int(1, 3);
    const service = random.int(2, 5);
    const hasSyscall = random.int(0, 1) === 1;
    const priority = !useRatio ? undefined : i === highSlot ? "high" : i === lowSlot ? "low" : random.int(0, 1) === 1 ? "high" : "low";
    const id = `P${i + 1}`;
    tasks.push({
      id,
      processId: id,
      service,
      arrival: arrivalTenths / 10,
      ...(priority === undefined ? {} : { priority }),
      ...(hasSyscall ? { request: { kind: "syscall", atUnit: random.int(1, service - 1) } as const } : {}),
    });
  }
  const config: StateSimulatorConfig = {
    level: "process",
    syscallDuration: random.int(10, 35) / 10,
    quantum: { kind: "fixed", units: random.int(1, 2) },
    dispatch: useRatio ? { kind: "priority-ratio", high: 2, low: 1 } : { kind: "fifo" },
  };
  const result = simulateStates(tasks, config);
  const expectedQueue = toQueueRecords(result.snapshots);
  const lastTick = Math.max(...result.segments.map((segment) => segment.end));
  return {
    tasks,
    config,
    result,
    expectedQueue,
    requiredTs: expectedQueue.map((record) => record.t),
    maxTime: Math.ceil(lastTick / TICKS_PER_UNIT),
    prompt: describeConfig(config),
  };
}

function describeConfig(config: StateSimulatorConfig): string {
  const quantum = config.quantum.kind === "fixed" ? config.quantum.units : config.quantum.high;
  const dispatch =
    config.dispatch.kind === "priority-ratio"
      ? `The dispatcher takes ${config.dispatch.high} high-priority process(es) for every ${config.dispatch.low} low-priority one.`
      : "The dispatcher is first-come first-served.";
  return `Round-robin time slicing, quantum ${quantum}. A system call blocks the process for ${config.syscallDuration} units. ${dispatch} Draw the timing diagram, then record the ready queue at each time a box starts.`;
}

/** Official-style answer lines, for the review panel. */
export function expectedQueueLines(question: ProcessTimingQuestion): string[] {
  return question.result.snapshots.map(formatQueueLine);
}
