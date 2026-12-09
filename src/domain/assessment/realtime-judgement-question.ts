/**
 * Real-time schedulability judgement (Test 2 Q4b/Q5b style): given tasks with
 * execution time, period and relative deadline, decide whether a perfect
 * scheduler (EDF), rate-monotonic scheduling and a given fixed priority order
 * meet every deadline, and compute the utilisation and the RM bound.
 *
 * Fully generated from the injected RandomSource. Verdicts come from the
 * preemptive simulator over one hyperperiod (all tasks release at time 0, the
 * critical instant). Pure; no display concerns.
 */
import { simulateRealTime, type RealTimePolicy, type RealTimeTask } from "@domain/scheduling/realtime-simulator";
import type { RandomSource } from "@domain/shared/numbers";
import type { CalcField, CalcQuestion } from "./calc-question";

const PERIODS = [4, 5, 6, 8, 10, 12, 15, 20] as const;
const MAX_HYPERPERIOD = 120;
const MAX_ATTEMPTS = 500;
const NAMES = ["A", "B", "C"] as const;

const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));

/** Liu & Layland bound n(2^(1/n) - 1). */
export function rmBound(n: number): number {
  return n * (2 ** (1 / n) - 1);
}

const yesNo = (value: boolean): { kind: "choice"; value: string; options: readonly string[] } => ({
  kind: "choice",
  value: value ? "Yes" : "No",
  options: ["Yes", "No"],
});

export function createRealTimeJudgementQuestion(random: RandomSource): CalcQuestion {
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt += 1) {
    const count = random.int(2, 3);
    const pool = [...PERIODS];
    const tasks: RealTimeTask[] = [];
    for (let i = 0; i < count; i += 1) {
      const period = pool.splice(random.int(0, pool.length - 1), 1)[0] ?? 4;
      const execution = random.int(1, Math.max(1, Math.floor(period / 2)));
      const constrained = random.int(0, 1) === 1;
      tasks.push({ period, execution, deadline: constrained ? random.int(execution, period) : period });
    }
    const utilisation = tasks.reduce((sum, task) => sum + task.execution / task.period, 0);
    if (utilisation < 0.5 || utilisation > 1.15) continue;
    const horizon = tasks.reduce((acc, task) => (acc * task.period) / gcd(acc, task.period), 1);
    if (horizon > MAX_HYPERPERIOD) continue;

    // Fixed priority: a random order of the tasks, first = highest.
    const order = tasks.map((_, i) => i);
    for (let i = order.length - 1; i > 0; i -= 1) {
      const j = random.int(0, i);
      [order[i], order[j]] = [order[j] ?? 0, order[i] ?? 0];
    }
    const withPriority = tasks.map((task, i) => ({ ...task, priority: order.indexOf(i) + 1 }));
    const meets = (policy: RealTimePolicy, set: readonly RealTimeTask[]): boolean =>
      simulateRealTime(set, policy, horizon).misses.length === 0;
    const edf = meets("edf", tasks);
    const rm = meets("rm", tasks);
    const fp = meets("fp", withPriority);

    const bound = rmBound(count);
    const hasShortDeadline = tasks.some((task) => task.deadline !== task.period);
    const fields: CalcField[] = [
      { key: "u", label: "CPU utilisation U = sum(C/T)", match: { kind: "number", value: utilisation, tolerance: 0.006 }, display: utilisation.toFixed(3) },
      { key: "bound", label: `RM bound for n = ${count}: n(2^(1/n) - 1)`, match: { kind: "number", value: bound, tolerance: 0.002 }, display: bound.toFixed(3) },
      { key: "edf", label: "Perfect (EDF) scheduler meets every deadline?", match: yesNo(edf), display: edf ? "Yes" : "No" },
      { key: "rm", label: "Rate-monotonic scheduling meets every deadline?", match: yesNo(rm), display: rm ? "Yes" : "No" },
      {
        key: "fp",
        label: `Fixed priority ${order.map((i) => NAMES[i]).join(" > ")} meets every deadline?`,
        match: yesNo(fp),
        display: fp ? "Yes" : "No",
      },
    ];
    return {
      kind: "realtime-judgement",
      prompt:
        "All tasks are released together at time 0 and each job must finish within its deadline. Tasks are preemptive and the scheduler has no overhead. " +
        "Work out the utilisation and the rate-monotonic bound, then judge each scheduler." +
        (hasShortDeadline ? " Note that a deadline can be shorter than the period." : ""),
      blocks: [
        {
          type: "table",
          head: ["Task", "Execution C", "Period T", "Deadline D"],
          rows: tasks.map((task, i) => [NAMES[i] ?? `T${i + 1}`, String(task.execution), String(task.period), String(task.deadline ?? task.period)]),
        },
      ],
      fields,
    };
  }
  throw new Error(`Could not generate a real-time judgement question in ${MAX_ATTEMPTS} attempts`);
}
