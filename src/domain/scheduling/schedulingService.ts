export type CalculationResult<T> =
  | { readonly ok: true; readonly value: T }
  | { readonly ok: false; readonly error: SchedulingError };

export type SchedulingError = "resource-vector-length" | "missing-pipeline-parameters";

export interface SchedulingStrategy<Input, Output> {
  validate(input: Input): SchedulingError | null;
  calculate(input: Input): Output;
}

/** Template Method base: subclasses supply validation and calculation hooks. */
export abstract class SchedulingTemplate<Input, Output> {
  execute(input: Input): CalculationResult<Output> {
    const error = this.validate(input);
    if (error) return { ok: false, error };
    return { ok: true, value: this.calculate(input) };
  }

  protected abstract validate(input: Input): SchedulingError | null;
  protected abstract calculate(input: Input): Output;
}

/** Strategy-backed concrete template for selecting a scheduling algorithm. */
export class SchedulingCalculator<Input, Output> extends SchedulingTemplate<Input, Output> {
  constructor(private readonly strategy: SchedulingStrategy<Input, Output>) {
    super();
  }

  protected validate(input: Input): SchedulingError | null {
    return this.strategy.validate(input);
  }

  protected calculate(input: Input): Output {
    return this.strategy.calculate(input);
  }
}

export interface BankerInput {
  readonly resources: readonly number[];
  readonly resourceCount: number;
  readonly claims: readonly (readonly number[])[];
  readonly allocations: readonly (readonly number[])[];
}

export interface AllocationSafetyResult {
  readonly kind: "allocation-safety";
  readonly available: readonly number[];
  readonly remainingNeed: readonly (readonly number[])[];
  readonly safeSequences: readonly (readonly number[])[];
}

export interface ProcessAdmission {
  readonly processIndex: number;
  readonly claim: readonly number[];
  /** Sum of claims of the processes already started before this one. */
  readonly startedClaim: readonly number[];
  /** startedClaim + claim: the total that must fit within R to start this process. */
  readonly candidateTotal: readonly number[];
  readonly admitted: boolean;
}

export interface InitiationDenialResult {
  readonly kind: "initiation-denial";
  readonly resources: readonly number[];
  readonly admissions: readonly ProcessAdmission[];
  readonly totalClaim: readonly number[];
  readonly allAdmissible: boolean;
}

abstract class BankerStrategy<Output> implements SchedulingStrategy<BankerInput, Output> {
  validate(input: BankerInput): SchedulingError | null {
    return input.resources.length === input.resourceCount ? null : "resource-vector-length";
  }

  abstract calculate(input: BankerInput): Output;
}

/** Strategy implementation for Banker's resource-allocation safety test. */
export class AllocationSafetyStrategy extends BankerStrategy<AllocationSafetyResult> {
  calculate(input: BankerInput): AllocationSafetyResult {
    const available = input.resources.map(
      (resource, resourceIndex) =>
        resource - input.allocations.reduce((sum, row) => sum + (row[resourceIndex] ?? 0), 0),
    );
    const remainingNeed = input.claims.map((claim, processIndex) =>
      claim.map((value, resourceIndex) => value - (input.allocations[processIndex]?.[resourceIndex] ?? 0)),
    );
    const safeSequences = permutations(input.claims.map((_, index) => index)).filter((sequence) => {
      const work = [...available];
      for (const processIndex of sequence) {
        if (!remainingNeed[processIndex].every((need, resourceIndex) => need <= work[resourceIndex])) {
          return false;
        }
        input.allocations[processIndex].forEach((allocation, resourceIndex) => {
          work[resourceIndex] += allocation;
        });
      }
      return true;
    });

    return { kind: "allocation-safety", available, remainingNeed, safeSequences };
  }
}

/** Strategy implementation for process-initiation denial. */
export class InitiationDenialStrategy extends BankerStrategy<InitiationDenialResult> {
  calculate(input: BankerInput): InitiationDenialResult {
    // Start P_k only if R >= C_k + sum of the claims of the processes already started.
    let started: readonly number[] = input.resources.map(() => 0);
    const admissions: ProcessAdmission[] = input.claims.map((claim, processIndex) => {
      const startedClaim = started;
      const candidateTotal = startedClaim.map((value, resourceIndex) => value + (claim[resourceIndex] ?? 0));
      const admitted = candidateTotal.every((value, resourceIndex) => value <= input.resources[resourceIndex]);
      if (admitted) started = candidateTotal;
      return { processIndex, claim, startedClaim, candidateTotal, admitted };
    });
    const totalClaim = input.resources.map((_, resourceIndex) =>
      input.claims.reduce((sum, claim) => sum + (claim[resourceIndex] ?? 0), 0),
    );

    return {
      kind: "initiation-denial",
      resources: input.resources,
      admissions,
      totalClaim,
      allAdmissible: totalClaim.every((value, resourceIndex) => value <= input.resources[resourceIndex]),
    };
  }
}

function permutations(values: readonly number[]): number[][] {
  if (values.length <= 1) return [[...values]];
  return values.flatMap((value, index) =>
    permutations([...values.slice(0, index), ...values.slice(index + 1)]).map((tail) => [value, ...tail]),
  );
}

export interface PipelineInput {
  readonly stageTimes: readonly number[];
  readonly sequentialTime: number;
  readonly operationCount: number | null;
  readonly requiredSpeedup: number;
}

export interface PipelineResult {
  readonly stageTimes: readonly number[];
  readonly clockCycle: number;
  readonly stageTimeSum: number;
  readonly sequentialTime: number;
  readonly operationCount: number | null;
  readonly pipelineTime: number | null;
  readonly totalSequentialTime: number | null;
  readonly speedup: number | null;
  readonly requiredSpeedup: number;
  readonly minimumExact: number | null;
  readonly minimumOperations: number | null;
  readonly maximumSpeedup: number;
}

/** Absorbs floating-point error before rounding a bound up (e.g. 12.000000000000002 -> 12). */
const CEILING_EPSILON = 1e-9;

/** Strategy implementation for pipeline timing and speedup calculations. */
export class PipelineStrategy implements SchedulingStrategy<PipelineInput, PipelineResult> {
  validate(input: PipelineInput): SchedulingError | null {
    return input.stageTimes.length > 0 && input.sequentialTime !== 0
      ? null
      : "missing-pipeline-parameters";
  }

  calculate(input: PipelineInput): PipelineResult {
    const clockCycle = Math.max(...input.stageTimes);
    const stageTimeSum = input.stageTimes.reduce((sum, time) => sum + time, 0);
    const pipelineTime =
      input.operationCount === null
        ? null
        : (input.operationCount - 1) * clockCycle + stageTimeSum;
    const totalSequentialTime =
      input.operationCount === null ? null : input.operationCount * input.sequentialTime;
    const denominator = input.sequentialTime - input.requiredSpeedup * clockCycle;
    // n*T / (sumStages + (n-1)*clock) >= r  <=>  n(T - r*clock) >= r(sumStages - clock)
    const numerator = input.requiredSpeedup * (stageTimeSum - clockCycle);
    const minimumExact =
      denominator > CEILING_EPSILON
        ? numerator / denominator
        : Math.abs(denominator) <= CEILING_EPSILON && numerator <= CEILING_EPSILON
          ? 1 // single-stage limit: the speedup is constant and equals the ratio for every n
          : null;

    return {
      stageTimes: input.stageTimes,
      clockCycle,
      stageTimeSum,
      sequentialTime: input.sequentialTime,
      operationCount: input.operationCount,
      pipelineTime,
      totalSequentialTime,
      speedup:
        pipelineTime === null || totalSequentialTime === null ? null : totalSequentialTime / pipelineTime,
      requiredSpeedup: input.requiredSpeedup,
      minimumExact,
      minimumOperations: minimumExact === null ? null : Math.max(1, Math.ceil(minimumExact - CEILING_EPSILON)),
      maximumSpeedup: input.sequentialTime / clockCycle,
    };
  }
}

export interface PeriodicTask {
  readonly period: number;
  readonly execution: number;
  readonly deadline: number;
}

export interface RealTimeResult {
  readonly tasks: readonly PeriodicTask[];
  readonly utilisations: readonly number[];
  readonly totalUtilisation: number;
  readonly underCapacity: boolean;
  /** Liu & Layland RMS utilisation bound n(2^(1/n) - 1). */
  readonly rmsBound: number;
  /** True when U <= rmsBound: RMS schedulability is guaranteed. False means "not guaranteed", not "unschedulable". */
  readonly rmsGuaranteed: boolean;
  /** EDF with implicit deadlines (D = P) is schedulable iff U <= 1. */
  readonly edfSchedulable: boolean;
}

/** Liu & Layland bound for n tasks under rate-monotonic scheduling. */
export function rmsUtilisationBound(taskCount: number): number {
  if (!Number.isInteger(taskCount) || taskCount < 1) throw new RangeError(`Task count must be a positive integer, got ${taskCount}`);
  return taskCount * (2 ** (1 / taskCount) - 1);
}

/** Strategy implementation for the real-time CPU utilisation capacity test. */
export class RealTimeCapacityStrategy implements SchedulingStrategy<readonly PeriodicTask[], RealTimeResult> {
  validate(): SchedulingError | null {
    return null;
  }

  calculate(tasks: readonly PeriodicTask[]): RealTimeResult {
    const utilisations = tasks.map((task) => task.execution / task.period);
    const totalUtilisation = utilisations.reduce((sum, utilisation) => sum + utilisation, 0);
    const rmsBound = rmsUtilisationBound(tasks.length);
    return {
      tasks,
      utilisations,
      totalUtilisation,
      underCapacity: totalUtilisation <= 1,
      rmsBound,
      rmsGuaranteed: totalUtilisation <= rmsBound,
      edfSchedulable: totalUtilisation <= 1,
    };
  }
}
