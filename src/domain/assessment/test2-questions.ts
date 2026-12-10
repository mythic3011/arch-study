/**
 * Generators for the Test 2 question types: CPU scheduling metrics (FCFS, SPN,
 * HRRN, round robin), Banker's resource-request check, plus the Banker's
 * safe-sequence and real-time schedulability generators shared with Test 1.
 * Fully generated from the injected RandomSource; answers come from the
 * scheduling simulators. Pure; no display concerns.
 */
import { scheduleUniprocessor, type UniAlgorithm, type UniProcess } from "@domain/scheduling/uniprocessor";
import { AllocationSafetyStrategy } from "@domain/scheduling/schedulingService";
import type { RandomSource } from "@domain/shared/numbers";
import type { CalcField, CalcQuestion } from "./calc-question";
import { createBankerVariantsQuestion } from "./banker-variants-question";
import { createRealTimeJudgementQuestion } from "./realtime-judgement-question";

const MAX_ATTEMPTS = 500;
const AVERAGE_TOLERANCE = 0.01;

const ALGORITHMS: readonly { readonly id: UniAlgorithm; readonly name: string }[] = [
  { id: "fcfs", name: "First-come first-served (FCFS)" },
  { id: "spn", name: "Shortest process next (SPN, non-preemptive)" },
  { id: "hrrn", name: "Highest response ratio next (HRRN)" },
  { id: "rr", name: "Round robin" },
];

const round2 = (value: number): number => Math.round(value * 100) / 100;

/** CPU scheduling: finish time of every process plus average turnaround and waiting time. */
export function createCpuScheduleQuestion(random: RandomSource): CalcQuestion {
  const algorithm = ALGORITHMS[random.int(0, ALGORITHMS.length - 1)];
  if (algorithm === undefined) throw new Error("No scheduling algorithms");
  const quantum = random.int(2, 3);
  const count = random.int(4, 5);
  const processes: UniProcess[] = Array.from({ length: count }, (_, i) => ({
    id: `P${i + 1}`,
    arrival: i === 0 ? 0 : random.int(0, 6),
    service: random.int(1, 7),
  }));
  const schedule = scheduleUniprocessor(processes, algorithm.id, quantum);
  const algorithmText = algorithm.id === "rr" ? `${algorithm.name} with quantum ${quantum}` : algorithm.name;

  const fields: CalcField[] = [
    ...schedule.metrics.map((m): CalcField => ({
      key: `finish-${m.id}`,
      label: `Finish time of ${m.id}`,
      match: { kind: "int", value: m.finish },
      display: String(m.finish),
    })),
    {
      key: "avg-turnaround",
      label: "Average turnaround time",
      match: { kind: "number", value: round2(schedule.averageTurnaround), tolerance: AVERAGE_TOLERANCE },
      display: round2(schedule.averageTurnaround).toFixed(2),
    },
    {
      key: "avg-waiting",
      label: "Average waiting time",
      match: { kind: "number", value: round2(schedule.averageWaiting), tolerance: AVERAGE_TOLERANCE },
      display: round2(schedule.averageWaiting).toFixed(2),
    },
  ];
  return {
    kind: "cpu-schedule",
    prompt: `Schedule the processes below with ${algorithmText}. Turnaround time = finish - arrival; waiting time = turnaround - service. Give each finish time and the two averages (2 decimal places).${algorithm.id === "rr" ? " A process arriving at the same time a quantum expires joins the ready queue before the preempted one." : ""}`,
    blocks: [
      {
        type: "table",
        head: ["Process", "Arrival", "Service"],
        rows: processes.map((p) => [p.id, String(p.arrival), String(p.service)]),
      },
    ],
    fields,
  };
}

/** Banker's algorithm: Need matrix cell, then decide whether a resource request can be granted safely. */
export function createBankerRequestQuestion(random: RandomSource): CalcQuestion {
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt += 1) {
    const n = random.int(3, 4);
    const m = random.int(2, 3);
    const resources = Array.from({ length: m }, () => random.int(6, 12));
    const claims = Array.from({ length: n }, () => resources.map((total) => random.int(1, Math.min(total, 9))));
    const allocations = claims.map((claim) => claim.map((c) => random.int(0, c)));
    const available = resources.map((total, j) => total - allocations.reduce((sum, row) => sum + (row[j] ?? 0), 0));
    if (available.some((a) => a < 0 || a > 4)) continue;
    const strategy = new AllocationSafetyStrategy();
    const initial = strategy.calculate({ resources, resourceCount: m, claims, allocations });
    if (initial.safeSequences.length === 0) continue;

    const requester = random.int(0, n - 1);
    const need = initial.remainingNeed[requester] ?? [];
    const request = need.map((value) => random.int(0, Math.min(value, 3)));
    if (request.every((r) => r === 0)) continue;
    const withinAvailable = request.every((r, j) => r <= (available[j] ?? 0));

    let grantable = false;
    if (withinAvailable) {
      const afterAllocations = allocations.map((row, i) => (i === requester ? row.map((a, j) => a + (request[j] ?? 0)) : row));
      grantable = strategy.calculate({ resources, resourceCount: m, claims, allocations: afterAllocations }).safeSequences.length > 0;
    }

    const names = claims.map((_, i) => `P${i + 1}`);
    const resourceNames = resources.map((_, j) => `R${j + 1}`);
    const who = names[requester] ?? "P1";
    const yesNo = (value: boolean) => ({ kind: "choice" as const, value: value ? "Yes" : "No", options: ["Yes", "No"] });
    const fields: CalcField[] = [
      ...resourceNames.map((name, j): CalcField => ({
        key: `need-${j}`,
        label: `Need of ${who} for ${name}`,
        match: { kind: "int", value: need[j] ?? 0 },
        display: String(need[j] ?? 0),
      })),
      ...resourceNames.map((name, j): CalcField => ({
        key: `avail-${j}`,
        label: `Available ${name}`,
        match: { kind: "int", value: available[j] ?? 0 },
        display: String(available[j] ?? 0),
      })),
      { key: "within", label: `Is the request within what is available?`, match: yesNo(withinAvailable), display: withinAvailable ? "Yes" : "No" },
      { key: "grant", label: `Can the request be granted (state stays safe)?`, match: yesNo(grantable), display: grantable ? "Yes" : "No" },
    ];
    return {
      kind: "banker-request",
      prompt: `The system has ${resources.map((t, j) => `${t} units of R${j + 1}`).join(", ")}. ${who} requests (${request.join(", ")}) for (${resourceNames.join(", ")}). Work out Need and Available, then decide whether the request can be granted: it must fit within Available, and the state after granting it must still have a safe sequence.`,
      blocks: [
        {
          type: "table",
          head: ["Process", ...resourceNames.map((r) => `Claim ${r}`), ...resourceNames.map((r) => `Alloc ${r}`)],
          rows: claims.map((claim, i) => [names[i] ?? "", ...claim.map(String), ...(allocations[i] ?? []).map(String)]),
        },
      ],
      fields,
    };
  }
  throw new Error(`Could not generate a Banker's request question in ${MAX_ATTEMPTS} attempts`);
}

export const TEST2_KINDS = [
  { id: "cpu-schedule", label: "CPU scheduling metrics", create: createCpuScheduleQuestion },
  { id: "banker-variants", label: "Banker (all safe sequences)", create: createBankerVariantsQuestion },
  { id: "banker-request", label: "Banker (resource request)", create: createBankerRequestQuestion },
  { id: "realtime-judgement", label: "Real-time schedulability", create: createRealTimeJudgementQuestion },
] as const;
