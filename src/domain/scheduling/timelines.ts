import type { TimelineRow, TimelineTone } from "@lib/contracts/presentation";
import type { PeriodicTask } from "./schedulingService";

export const SCHEDULE_HORIZON_MAX = 60;
export const PIPELINE_OP_MAX = 8;

export interface PipelineReservation {
  readonly stageCount: number;
  readonly operationCount: number;
  readonly cycles: number;
  readonly cells: ReadonlyArray<ReadonlyArray<number | null>>;
}

export interface EdfMiss {
  readonly taskIndex: number;
  readonly time: number;
}

export interface EdfSchedule {
  readonly horizon: number;
  readonly hyperperiod: number;
  readonly capped: boolean;
  readonly slots: readonly (number | null)[];
  readonly missed: readonly EdfMiss[];
}

export interface SafetyWalkFrame {
  readonly processIndex: number;
  readonly workBefore: readonly number[];
  readonly workAfter: readonly number[];
}

function gcd(left: number, right: number): number {
  let x = Math.abs(left);
  let y = Math.abs(right);
  while (y) {
    const next = x % y;
    x = y;
    y = next;
  }
  return x || 1;
}

function lcm(left: number, right: number): number {
  return Math.floor(Math.abs(left) / gcd(left, right) * Math.abs(right));
}

export function ganttTone(index: number): TimelineTone {
  return (["bit0", "bit1", "bit2", "bit3"] as const)[index & 3];
}

export function buildPipelineReservation(stageCount: number, operationCount: number): PipelineReservation {
  const stages = Math.max(1, stageCount);
  const operations = Math.max(1, Math.min(operationCount, PIPELINE_OP_MAX));
  const cycles = operations + stages - 1;
  const cells = Array.from({ length: stages }, (_, stage) =>
    Array.from({ length: cycles }, (_, cycle) => {
      const operation = cycle - stage;
      return operation >= 0 && operation < operations ? operation : null;
    }),
  );
  return { stageCount: stages, operationCount: operations, cycles, cells };
}

export function pipelineTimeline(reservation: PipelineReservation): readonly TimelineRow[] {
  return reservation.cells.map((row, stage) => ({
    label: `S${stage + 1}`,
    cells: row.map((operation) => (operation === null ? null : `I${operation + 1}`)),
    tones: row.map((operation) => (operation === null ? null : ganttTone(operation))),
  }));
}

export function buildEdfSchedule(tasks: readonly PeriodicTask[], maxHorizon = SCHEDULE_HORIZON_MAX): EdfSchedule {
  if (tasks.length === 0) {
    return { horizon: 0, hyperperiod: 0, capped: false, slots: [], missed: [] };
  }
  const hyperperiod = tasks.map((task) => task.period).reduce((acc, period) => lcm(acc, period), 1);
  const horizon = Math.min(hyperperiod, maxHorizon);
  const remaining = tasks.map(() => 0);
  const slots: (number | null)[] = [];
  const missed: EdfMiss[] = [];

  for (let time = 0; time < horizon; time += 1) {
    for (let index = 0; index < tasks.length; index += 1) {
      const task = tasks[index];
      if (time >= task.deadline && (time - task.deadline) % task.period === 0 && remaining[index] > 0) {
        missed.push({ taskIndex: index, time });
      }
      if (time % task.period === 0) remaining[index] += task.execution;
    }

    let chosen: number | null = null;
    let earliest = Number.POSITIVE_INFINITY;
    for (let index = 0; index < tasks.length; index += 1) {
      if (remaining[index] <= 0) continue;
      const task = tasks[index];
      const deadline = Math.floor(time / task.period) * task.period + task.deadline;
      if (deadline < earliest || (deadline === earliest && (chosen === null || index < chosen))) {
        earliest = deadline;
        chosen = index;
      }
    }
    if (chosen !== null) remaining[chosen] -= 1;
    slots.push(chosen);
  }

  return { horizon, hyperperiod, capped: horizon < hyperperiod, slots, missed };
}

export function realTimeTimeline(schedule: EdfSchedule, taskCount: number): readonly TimelineRow[] {
  const cpu: TimelineRow = {
    label: "CPU",
    cells: schedule.slots.map((task) => (task === null ? "·" : `T${task + 1}`)),
    tones: schedule.slots.map((task) => (task === null ? "idle" : ganttTone(task))),
  };
  const rows = Array.from({ length: taskCount }, (_, index) => ({
    label: `T${index + 1}`,
    cells: schedule.slots.map((task) => (task === index ? `T${index + 1}` : null)),
    tones: schedule.slots.map((task) => (task === index ? ganttTone(index) : null)),
  }));
  return [cpu, ...rows];
}

export function walkSafeSequence(
  available: readonly number[],
  allocations: readonly (readonly number[])[],
  sequence: readonly number[],
): readonly SafetyWalkFrame[] {
  const work = [...available];
  return sequence.map((processIndex) => {
    const workBefore = [...work];
    (allocations[processIndex] ?? []).forEach((allocation, resourceIndex) => {
      work[resourceIndex] = (work[resourceIndex] ?? 0) + allocation;
    });
    return { processIndex, workBefore, workAfter: [...work] };
  });
}
