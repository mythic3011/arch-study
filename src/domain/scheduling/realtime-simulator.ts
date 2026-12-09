/**
 * Preemptive unit-slot simulator for periodic real-time tasks (Tutorial 7).
 * Pure and deterministic; integer units only.
 *
 * Model
 * - Task i releases a job at 0, period, 2*period, ... Each job needs
 *   `execution` units and its absolute deadline is release + relative deadline (default: the period).
 * - At every unit boundary the highest-priority ready job runs.
 *   - 'rm': shorter period = higher priority.
 *   - 'edf': earlier absolute deadline = higher priority.
 *   - 'fp': explicit `priority` per task, smaller number = higher priority.
 * - RM_EDF_TIE: equal priority goes to the lower-numbered task.
 * - DROP_ON_MISS: a job still unfinished at its deadline is a miss and is
 *   dropped at that instant; it does not delay later jobs.
 * Segments are returned in ticks (see ./ticks) on rows "T1", "T2", ...
 */
import type { StateSegment } from "./state-simulator";
import { TICKS_PER_UNIT } from "./ticks";

export type RealTimePolicy = "rm" | "edf" | "fp";

export interface RealTimeTask {
  readonly period: number;
  readonly execution: number;
  /** Relative deadline in 1..period; omitted = the period. */
  readonly deadline?: number;
  /** Only used by 'fp'; unique, smaller = higher priority. */
  readonly priority?: number;
}

export interface DeadlineMiss {
  readonly task: number;
  /** Deadline instant (units) at which the job was dropped. */
  readonly deadline: number;
}

export interface RealTimeSchedule {
  readonly rows: readonly string[];
  readonly segments: readonly StateSegment[];
  readonly misses: readonly DeadlineMiss[];
  readonly horizon: number;
  readonly utilisation: number;
}

export function taskRow(index: number): string {
  return `T${index + 1}`;
}

export function simulateRealTime(tasks: readonly RealTimeTask[], policy: RealTimePolicy, horizon: number): RealTimeSchedule {
  if (tasks.length === 0) throw new RangeError("At least one task is required");
  if (!Number.isInteger(horizon) || horizon < 1) throw new RangeError(`Horizon must be a positive integer, got ${horizon}`);
  tasks.forEach((task, index) => {
    if (!Number.isInteger(task.period) || task.period < 1) throw new RangeError(`${taskRow(index)} period must be a positive integer`);
    if (!Number.isInteger(task.execution) || task.execution < 1 || task.execution > task.period) {
      throw new RangeError(`${taskRow(index)} execution must be an integer in 1..period`);
    }
    const relative = task.deadline ?? task.period;
    if (!Number.isInteger(relative) || relative < task.execution || relative > task.period) {
      throw new RangeError(`${taskRow(index)} deadline must be an integer in execution..period`);
    }
  });
  if (policy === "fp") {
    const priorities = tasks.map((task) => task.priority);
    if (priorities.some((p) => p === undefined || !Number.isInteger(p))) throw new RangeError("'fp' needs an integer priority on every task");
    if (new Set(priorities).size !== tasks.length) throw new RangeError("'fp' priorities must be unique");
  }

  interface Job {
    readonly task: number;
    readonly deadline: number;
    left: number;
  }
  const jobs: Job[] = [];
  const misses: DeadlineMiss[] = [];
  const runs: number[] = []; // task index per unit, -1 = idle
  const rank = (job: Job): number =>
    policy === "rm" ? (tasks[job.task]?.period ?? 0) : policy === "edf" ? job.deadline : (tasks[job.task]?.priority ?? 0);

  for (let t = 0; t < horizon; t += 1) {
    for (let i = jobs.length - 1; i >= 0; i -= 1) {
      const job = jobs[i];
      if (job !== undefined && job.deadline <= t) {
        misses.push({ task: job.task, deadline: job.deadline });
        jobs.splice(i, 1);
      }
    }
    tasks.forEach((task, index) => {
      if (t % task.period === 0) jobs.push({ task: index, deadline: t + (task.deadline ?? task.period), left: task.execution });
    });
    const next = [...jobs].sort((a, b) => rank(a) - rank(b) || a.task - b.task)[0];
    if (next === undefined) {
      runs.push(-1);
      continue;
    }
    next.left -= 1;
    runs.push(next.task);
    if (next.left === 0) jobs.splice(jobs.indexOf(next), 1);
  }
  for (const job of jobs) if (job.deadline <= horizon) misses.push({ task: job.task, deadline: job.deadline });

  const segments: StateSegment[] = [];
  runs.forEach((task, unit) => {
    if (task < 0) return;
    const row = taskRow(task);
    const last = segments[segments.length - 1];
    if (last !== undefined && last.row === row && last.end === unit * TICKS_PER_UNIT) {
      segments[segments.length - 1] = { ...last, end: (unit + 1) * TICKS_PER_UNIT };
    } else {
      segments.push({ row, type: "run", start: unit * TICKS_PER_UNIT, end: (unit + 1) * TICKS_PER_UNIT });
    }
  });
  misses.sort((a, b) => a.deadline - b.deadline || a.task - b.task);
  return {
    rows: tasks.map((_, index) => taskRow(index)),
    segments,
    misses,
    horizon,
    utilisation: tasks.reduce((sum, task) => sum + task.execution / task.period, 0),
  };
}
