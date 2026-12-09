/**
 * Game 6: Banker's algorithm safe-sequence question. Fully generated from the
 * injected RandomSource; the answer comes from AllocationSafetyStrategy.
 * Pure; no display concerns.
 *
 * The student fills Available and the Need matrix, then either orders the
 * processes into a safe sequence or declares the state unsafe. Any valid safe
 * sequence is accepted, not only the first one the solver finds.
 */
import { AllocationSafetyStrategy } from "@domain/scheduling/schedulingService";
import type { RandomSource } from "@domain/shared/numbers";

export interface BankerQuestion {
  readonly processes: readonly string[];
  readonly resourceNames: readonly string[];
  readonly resources: readonly number[];
  readonly claims: readonly (readonly number[])[];
  readonly allocations: readonly (readonly number[])[];
  readonly available: readonly number[];
  readonly need: readonly (readonly number[])[];
  /** Every safe sequence as process indices; empty when the state is unsafe. */
  readonly safeSequences: readonly (readonly number[])[];
  readonly prompt: string;
}

const MAX_ATTEMPTS = 500;

export function createBankerQuestion(random: RandomSource): BankerQuestion {
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt += 1) {
    const n = random.int(3, 5);
    const m = random.int(2, 3);
    const resources = Array.from({ length: m }, () => random.int(6, 12));
    const claims = Array.from({ length: n }, () => resources.map((total) => random.int(1, Math.min(total, 9))));
    const allocations = claims.map((claim) => claim.map((c) => random.int(0, c)));
    const available = resources.map((total, j) => total - allocations.reduce((sum, row) => sum + (row[j] ?? 0), 0));
    if (available.some((a) => a < 0 || a > 4)) continue;
    const result = new AllocationSafetyStrategy().calculate({ resources, resourceCount: m, claims, allocations });
    return {
      processes: claims.map((_, i) => `P${i + 1}`),
      resourceNames: resources.map((_, j) => `R${j + 1}`),
      resources,
      claims,
      allocations,
      available: result.available,
      need: result.remainingNeed,
      safeSequences: result.safeSequences,
      prompt:
        "Fill in the Available vector and the Need matrix (Need = Claim - Allocation). Then drag the processes into a safe sequence, or declare that there is none.",
    };
  }
  throw new Error(`Could not generate a Banker's algorithm state in ${MAX_ATTEMPTS} attempts`);
}

export interface BankerAnswer {
  readonly available: readonly (number | null)[];
  readonly need: readonly (readonly (number | null)[])[];
  /** Process indices in the order dragged; ignored when declaredUnsafe. */
  readonly sequence: readonly number[];
  readonly declaredUnsafe: boolean;
}

export interface BankerGrade {
  readonly availableCorrect: boolean;
  /** Per-cell correctness, same shape as Need. */
  readonly needCells: readonly (readonly boolean[])[];
  readonly needCorrect: boolean;
  readonly safetyCorrect: boolean;
}

export function gradeBankerAnswer(question: BankerQuestion, answer: BankerAnswer): BankerGrade {
  const availableCorrect = question.available.length === answer.available.length && question.available.every((v, j) => answer.available[j] === v);
  const needCells = question.need.map((row, i) => row.map((v, j) => answer.need[i]?.[j] === v));
  const safe = question.safeSequences.length > 0;
  const key = answer.sequence.join(",");
  const safetyCorrect = safe
    ? !answer.declaredUnsafe && question.safeSequences.some((sequence) => sequence.join(",") === key)
    : answer.declaredUnsafe;
  return { availableCorrect, needCells, needCorrect: needCells.every((row) => row.every(Boolean)), safetyCorrect };
}
