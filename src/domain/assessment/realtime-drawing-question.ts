/**
 * Game 4: real-time scheduling drawing question generator (RM / EDF / fixed
 * priority). Fully generated from the injected RandomSource; the answer comes
 * from ./scheduling/realtime-simulator. The board length is the hyperperiod,
 * which stays <= 24 because periods are drawn from {2,3,4,6,8,12}. About half
 * of the questions give some tasks a relative deadline D < period (as in the
 * past papers); the simulator grades misses against release + D.
 */
import {
  simulateRealTime,
  type RealTimePolicy,
  type RealTimeSchedule,
  type RealTimeTask,
} from "@domain/scheduling/realtime-simulator";
import type { RandomSource } from "@domain/shared/numbers";

const PERIODS = [2, 3, 4, 6, 8, 12] as const;
const MIN_UTILISATION = 0.6;
const MAX_UTILISATION = 1.1;
const MAX_ATTEMPTS = 200;

export interface RealTimeDrawingQuestion {
  readonly policy: RealTimePolicy;
  readonly tasks: readonly RealTimeTask[];
  readonly schedule: RealTimeSchedule;
  readonly horizon: number;
  readonly allDeadlinesMet: boolean;
  readonly prompt: string;
}

function gcd(a: number, b: number): number {
  return b === 0 ? a : gcd(b, a % b);
}

export function createRealTimeDrawingQuestion(random: RandomSource): RealTimeDrawingQuestion {
  const policy = (["rm", "edf", "fp"] as const)[random.int(0, 2)] ?? "rm";
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt += 1) {
    const count = random.int(2, 3);
    const pool = [...PERIODS];
    const periods: number[] = [];
    for (let i = 0; i < count; i += 1) periods.push(pool.splice(random.int(0, pool.length - 1), 1)[0] ?? 2);
    const order = periods.map((_, i) => i);
    for (let i = order.length - 1; i > 0; i -= 1) {
      const j = random.int(0, i);
      [order[i], order[j]] = [order[j] ?? 0, order[i] ?? 0];
    }
    const shortDeadlines = random.int(0, 1) === 1;
    const tasks: RealTimeTask[] = periods.map((period, i) => {
      const execution = random.int(1, Math.max(1, period - 1));
      const deadline = shortDeadlines && execution < period && random.int(0, 1) === 1 ? random.int(execution, period - 1) : undefined;
      return {
        period,
        execution,
        ...(deadline !== undefined && deadline < period ? { deadline } : {}),
        ...(policy === "fp" ? { priority: (order[i] ?? 0) + 1 } : {}),
      };
    });
    const utilisation = tasks.reduce((sum, task) => sum + task.execution / task.period, 0);
    if (utilisation < MIN_UTILISATION || utilisation > MAX_UTILISATION) continue;
    const horizon = periods.reduce((acc, period) => (acc * period) / gcd(acc, period), 1);
    const schedule = simulateRealTime(tasks, policy, horizon);
    return {
      policy,
      tasks,
      schedule,
      horizon,
      allDeadlinesMet: schedule.misses.length === 0,
      prompt: describe(policy),
    };
  }
  throw new Error(`Could not generate a real-time task set in ${MAX_ATTEMPTS} attempts`);
}

function describe(policy: RealTimePolicy): string {
  const rule =
    policy === "rm"
      ? "Rate monotonic: the shorter the period, the higher the priority."
      : policy === "edf"
        ? "Earliest deadline first: the job with the nearest absolute deadline runs."
        : "Fixed priority: use the priority column (1 = highest).";
  return `Periodic tasks all release their first job at 0; each job must finish within its deadline D (default: the period, measured from its release). ${rule} Scheduling is preemptive, one unit at a time; equal priority goes to the lower-numbered task; a job unfinished at its deadline is a miss and is dropped. Draw one hyperperiod, then say whether every deadline is met.`;
}
