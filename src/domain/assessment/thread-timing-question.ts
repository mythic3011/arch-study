/**
 * Game 2: thread timing question generator (Test Q3 style). One thread table
 * is scheduled twice: (a) user-level threads, (b) kernel-level threads. Pure;
 * randomness is injected.
 *
 * Required queue instants: every box start is required in both parts. Six of
 * the eight official thread-level solutions print a line at every box start;
 * the two Tutorial 5 solutions that skip some are treated as incomplete.
 *
 * Requests: events only wait on a later sibling thread of the same process
 * (T1 waits for T2, never the reverse), so a generated question can never
 * deadlock. Thread arrivals are 0.01 apart, as in the official tables; they
 * are not drawn, so the board only needs 0.1 snapping.
 */
import {
  simulateStates,
  toQueueRecords,
  type QueueRecord,
  type StateSimulationResult,
  type StateSimulatorConfig,
  type TaskRequest,
  type TaskSpec,
} from "@domain/scheduling/state-simulator";
import { TICKS_PER_UNIT } from "@domain/scheduling/ticks";
import type { RandomSource } from "@domain/shared/numbers";

export interface ThreadTimingPart {
  readonly level: "user-level-threads" | "kernel-level-threads";
  readonly label: string;
  readonly config: StateSimulatorConfig;
  readonly result: StateSimulationResult;
  readonly expectedQueue: readonly QueueRecord[];
  readonly requiredTs: readonly number[];
  readonly maxTime: number;
}

export interface ThreadTimingQuestion {
  readonly tasks: readonly TaskSpec[];
  readonly slot: number;
  readonly syscallDuration: number;
  readonly parts: readonly [ThreadTimingPart, ThreadTimingPart];
  readonly prompt: string;
}

export function createThreadTimingQuestion(random: RandomSource): ThreadTimingQuestion {
  const threadCounts = random.int(0, 1) === 1 ? [2, 2, 1] : [2, 1, 1];
  const specs: { id: string; processId: string; service: number }[] = [];
  threadCounts.forEach((count, p) => {
    for (let t = 1; t <= count; t += 1) {
      specs.push({ id: `P${p + 1}-T${t}`, processId: `P${p + 1}`, service: random.int(2, 6) });
    }
  });
  const tasks: TaskSpec[] = specs.map((spec, index) => {
    const sibling = specs.find((other) => other.processId === spec.processId && other.id > spec.id);
    let request: TaskRequest | undefined;
    const roll = random.int(0, 3);
    if (roll === 1) {
      request = { kind: "syscall", atUnit: random.int(1, spec.service - 1) };
    } else if (roll === 2 && sibling !== undefined) {
      request = { kind: "event", atUnit: random.int(1, spec.service - 1), waitFor: sibling.id, untilUnits: random.int(1, sibling.service) };
    }
    return {
      id: spec.id,
      processId: spec.processId,
      service: spec.service,
      arrival: index / 100,
      ...(request === undefined ? {} : { request }),
    };
  });
  const slot = random.int(2, 4);
  const syscallDuration = random.int(10, 70) / 10;
  const part = (level: ThreadTimingPart["level"], label: string): ThreadTimingPart => {
    const config: StateSimulatorConfig = { level, syscallDuration, quantum: { kind: "fixed", units: slot }, dispatch: { kind: "fifo" } };
    const result = simulateStates(tasks, config);
    const expectedQueue = toQueueRecords(result.snapshots);
    const lastTick = Math.max(...result.segments.map((segment) => segment.end));
    return { level, label, config, result, expectedQueue, requiredTs: expectedQueue.map((r) => r.t), maxTime: Math.ceil(lastTick / TICKS_PER_UNIT) };
  };
  return {
    tasks,
    slot,
    syscallDuration,
    parts: [part("user-level-threads", "(a) User-level threads"), part("kernel-level-threads", "(b) Kernel-level threads")],
    prompt: `Round-robin, time slot ${slot}; a system call blocks for ${syscallDuration} units. An event request blocks the thread until the named thread has run the stated units. Draw the timing diagram for (a) user-level and (b) kernel-level threads, and record the ready queue at each box start.`,
  };
}
