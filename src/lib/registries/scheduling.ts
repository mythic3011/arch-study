import type { ChoiceContract, StepContract } from "@lib/contracts/presentation";
import type {
  AllocationSafetyResult,
  InitiationDenialResult,
  PipelineResult,
  RealTimeResult,
} from "@domain/scheduling/schedulingService";

export type BankerAlgorithm = "alloc" | "init";

const bankerRegistryValue = {
  defaults: {
    processCount: 3,
    resourceCount: 3,
    resources: "6 8 5",
    claimByProcess: [2, 3, 3],
    allocationByProcess: [2, 1, 1],
  },
  example: {
    processCount: 3,
    resourceCount: 3,
    resources: "6 8 5",
    claims: [[2, 3, 1], [3, 2, 3], [3, 2, 2]],
    allocations: [[2, 0, 0], [1, 1, 3], [1, 2, 2]],
  },
  limits: { processMin: 1, processMax: 8, resourceMin: 1, resourceMax: 6 },
  algorithms: [
    { value: "alloc", label: "Resource allocation denial (Banker's safety)" },
    { value: "init", label: "Process initiation denial" },
  ] satisfies readonly ChoiceContract[],
  text: {
    configuration: "System configuration",
    processCount: "Number of processes",
    resourceCount: "Number of resource types",
    algorithm: "Algorithm",
    resourceVector: "Resource vector R (space separated)",
    claim: "Claim C",
    allocation: "Allocation A",
    run: "Run algorithm",
    loadExample: "Load Test 2 example",
    result: "Result",
    animation: "Safety walk",
    work: "Work vector V",
    running: "Running",
  },
} as const;

export function bankerError(resourceCount: number): string {
  return `R vector must have ${resourceCount} values`;
}

export function formatAllocationResult(result: AllocationSafetyResult) {
  return {
    availableTitle: "Available vector V = R − sum(A)",
    available: `(${result.available.join(", ")})`,
    needTitle: "Q = C − A (remaining need)",
    needs: result.remainingNeed.map((need, index) => `P${index + 1}: (${need.join(", ")})`),
    state: result.safeSequences.length > 0 ? "SAFE STATE" : "UNSAFE STATE",
    safe: result.safeSequences.length > 0,
    summary:
      result.safeSequences.length > 0
        ? `${result.safeSequences.length} safe sequence(s) found:`
        : "No safe sequence exists — deadlock risk",
    sequences: result.safeSequences.map((sequence) =>
      sequence.map((processIndex) => `P${processIndex + 1}`).join(" → "),
    ),
  };
}

export function formatInitiationResult(result: InitiationDenialResult) {
  return {
    title: "Process initiation denial",
    admissions: result.admissions.map((admission) => ({
      text: `P${admission.processIndex + 1}: started (${admission.startedClaim.join(",")}) + claim (${admission.claim.join(",")}) = total (${admission.candidateTotal.join(",")}) ${admission.admitted ? "≤" : "not ≤"} R (${result.resources.join(",")})`,
      admitted: admission.admitted,
      status: admission.admitted ? "ADMIT" : "DENY",
    })),
    total: `Sum of all claims: (${result.totalClaim.join(", ")})`,
    allAdmissible: result.allAdmissible,
    status: result.allAdmissible
      ? "All admissible simultaneously"
      : "Cannot admit all — total claim exceeds R",
  };
}

const pipelineRegistryValue = {
  defaults: { stageTimes: "0.2, 0.2, 0.3", sequentialTime: "0.6", operationCount: "", requiredSpeedup: "1.8" },
  input: { sequentialStep: "0.01", speedupStep: "0.1", operationPlaceholder: "e.g. 12" },
  text: {
    parameters: "Pipeline parameters",
    stageTimes: "Stage times (ms, comma separated)",
    sequentialTime: "Sequential time per operation (ms)",
    operationCount: "Number of operations n (leave blank to find minimum)",
    requiredSpeedup: "Required speedup ratio (for minimum n)",
    calculate: "Calculate",
    results: "Results",
    error: "Enter stage times and sequential time",
    animation: "Pipeline reservation",
    capped: "Showing the first 8 operations",
  },
} as const;

/** Drops floating-point noise from a displayed operand (0.7000000000000001 -> 0.7). */
const trim = (value: number): string => String(Number(value.toFixed(6)));

export function formatPipelineSteps(result: PipelineResult): StepContract[] {
  const steps: StepContract[] = [
    { label: "Stage times", value: `[${result.stageTimes.join(", ")}] ms`, tone: "accent" },
    { label: "Clock cycle = max stage", value: `${result.clockCycle} ms`, tone: "accent", note: "Slowest stage determines cycle time" },
    { label: "Sequential time per op", value: `${result.sequentialTime} ms`, note: "Without pipeline" },
  ];
  if (result.operationCount !== null && result.pipelineTime !== null && result.totalSequentialTime !== null && result.speedup !== null) {
    steps.push(
      {
        label: `Pipeline time for n=${result.operationCount} ops`,
        value: `(${result.operationCount}-1)×${result.clockCycle}+${result.stageTimeSum} = ${result.pipelineTime.toFixed(3)} ms`,
        tone: "ok",
        note: "(n-1)×clock + sum_stages",
      },
      {
        label: `Sequential time for n=${result.operationCount} ops`,
        value: `${result.operationCount}×${result.sequentialTime} = ${result.totalSequentialTime.toFixed(3)} ms`,
      },
      {
        label: "Speedup ratio",
        value: result.speedup.toFixed(4),
        tone: "ok",
        note: `${result.totalSequentialTime.toFixed(3)} / ${result.pipelineTime.toFixed(3)}`,
      },
    );
  }
  steps.push({
    label: `Minimum n for speedup ≥ ${result.requiredSpeedup}`,
    value: `Solving: n×T / ((n-1)×clock + sumStages) ≥ ${result.requiredSpeedup}`,
    tone: "warn",
    note: "Rearrange: n(T - ratio×clock) ≥ ratio×(sumStages - clock)",
  });
  if (result.minimumExact === null) {
    steps.push({
      label: "Target speedup unreachable",
      value: "No finite n can satisfy the requested ratio",
      tone: "bad",
      note: `As n grows, maximum speedup approaches T/clock = ${result.maximumSpeedup.toFixed(4)}, which is below or equal to the requested ${result.requiredSpeedup}`,
    });
  } else {
    steps.push({
      label: "Minimum n",
      value: `n(${trim(result.sequentialTime)} - ${result.requiredSpeedup}×${trim(result.clockCycle)}) ≥ ${result.requiredSpeedup}×(${trim(result.stageTimeSum)} - ${trim(result.clockCycle)}) → n ≥ ${result.minimumExact.toFixed(4)} → minimum n = ${result.minimumOperations}`,
      tone: "ok",
      note: "Smallest integer satisfying the inequality",
    });
  }
  return steps;
}

const realTimeRegistryValue = {
  defaults: { taskCount: 2, task: { period: 30, execution: 14, deadline: 30 } },
  example: [
    { period: 20, execution: 10, deadline: 20 },
    { period: 30, execution: 14, deadline: 30 },
  ],
  limits: { taskMin: 1, taskMax: 6, valueMin: 1 },
  headings: ["Task", "Period P", "Execution E", "Deadline D"],
  text: {
    periodicTasks: "Periodic tasks",
    taskCount: "Number of tasks",
    check: "Check schedulability",
    loadExample: "Load Test 2 example",
    result: "Result",
    animation: "EDF timeline",
    missed: "Deadline miss",
    idle: "idle",
  },
} as const;

/** First RMS deadline miss (task index, deadline instant) from a simulation, or null when none occurs. */
export interface RmsFirstMiss {
  readonly task: number;
  readonly deadline: number;
}

export function formatRealTimeSteps(result: RealTimeResult, rmsFirstMiss: RmsFirstMiss | null): StepContract[] {
  const steps: StepContract[] = result.tasks.map((task, index) => ({
    label: `T${index + 1} utilisation`,
    value: `E/P = ${task.execution}/${task.period} = ${result.utilisations[index].toFixed(4)}`,
    tone: "accent",
  }));
  const fraction = result.tasks.map((task) => `${task.execution}/${task.period}`).join(" + ");
  steps.push(
    {
      label: `Total utilisation = ${fraction}`,
      value: result.totalUtilisation.toFixed(4),
      note: `${fraction} = ${result.totalUtilisation.toFixed(4)}`,
    },
    {
      label: "CPU capacity check",
      value: `${result.totalUtilisation.toFixed(4)} ${result.underCapacity ? "≤ 1 ✓" : "> 1 ✗"}`,
      tone: result.underCapacity ? "ok" : "bad",
      note: result.underCapacity
        ? "Necessary capacity check passed"
        : "Impossible on one CPU: utilisation exceeds 100%",
    },
    {
      label: `RMS bound n(2^(1/n) - 1), n = ${result.tasks.length}`,
      value: `${result.totalUtilisation.toFixed(3)} ${result.rmsGuaranteed ? "≤" : ">"} ${result.rmsBound.toFixed(3)}`,
      tone: result.rmsGuaranteed ? "ok" : "warn",
      note: result.rmsGuaranteed
        ? "RMS schedulability guaranteed by the Liu & Layland bound"
        : "RMS not guaranteed by the bound (sufficient test only, not proof of unschedulable)",
    },
    ...(result.rmsGuaranteed
      ? []
      : [
          rmsFirstMiss === null
            ? { label: "RMS simulation", value: "No deadline miss over the simulated horizon", tone: "ok" as const }
            : { label: "RMS simulation", value: `T${rmsFirstMiss.task + 1} misses its deadline at t = ${rmsFirstMiss.deadline}`, tone: "bad" as const },
        ]),
    {
      label: "EDF check (U ≤ 1)",
      value: `${result.totalUtilisation.toFixed(3)} ${result.edfSchedulable ? "≤ 1 ✓" : "> 1 ✗"}`,
      tone: result.edfSchedulable ? "ok" : "bad",
      note: result.edfSchedulable ? "EDF with D = P is schedulable" : "EDF cannot schedule this set on one CPU",
    },
    result.underCapacity
      ? {
          label: "Conclusion",
          value: "Capacity check only — scheduler-specific test still required",
          tone: "warn",
          note: "U≤1 alone does not prove schedulability for arbitrary fixed-priority scheduling. For EDF with implicit deadlines (D=P), U≤1 is sufficient.",
        }
      : {
          label: "Conclusion",
          value: "Not schedulable on one CPU",
          tone: "bad",
          note: "Total execution demand exceeds available CPU time",
        },
  );
  return steps;
}


export const bankerRegistry: typeof bankerRegistryValue = bankerRegistryValue;

export const realTimeRegistry: typeof realTimeRegistryValue = realTimeRegistryValue;

export const pipelineRegistry: typeof pipelineRegistryValue = pipelineRegistryValue;




export const uniprocessorCopy = {
  title: "CPU scheduling lab",
  setupTitle: "Processes — edit arrival and service",
  intro: "FCFS, SPN, HRRN, and Round Robin with Gantt playback (finals-style turnaround practice).",
  presetLabel: "Process table",
  algorithmLabel: "Algorithm",
  quantumLabel: "RR quantum",
  run: "Run schedule",
  metricsTitle: "Metrics",
  ganttTitle: "Gantt",
  stepsTitle: "Steps",
} as const;

export const uniprocessorPresets = [
  {
    id: "tut07-t1",
    label: "Tut07 Table 1",
    processes: [
      { id: "A", arrival: 0, service: 3 },
      { id: "B", arrival: 2, service: 6 },
      { id: "C", arrival: 4, service: 4 },
      { id: "D", arrival: 6, service: 5 },
      { id: "E", arrival: 8, service: 2 },
    ],
  },
  {
    id: "tut07-t2",
    label: "Tut07 Table 2",
    processes: [
      { id: "A", arrival: 0, service: 3 },
      { id: "B", arrival: 1, service: 2 },
      { id: "C", arrival: 3, service: 6 },
      { id: "D", arrival: 4, service: 3 },
      { id: "E", arrival: 5, service: 1 },
    ],
  },
  {
    id: "final-style",
    label: "Final-style A–D",
    processes: [
      { id: "A", arrival: 3, service: 5 },
      { id: "B", arrival: 0, service: 7 },
      { id: "C", arrival: 2, service: 4 },
      { id: "D", arrival: 1, service: 4 },
    ],
  },
] as const;

export const uniprocessorAlgorithms = [
  { id: "fcfs", label: "FCFS" },
  { id: "spn", label: "SPN" },
  { id: "hrrn", label: "HRRN" },
  { id: "rr", label: "Round Robin" },
] as const;
