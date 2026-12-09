/**
 * Process initiation denial question (Stallings deadlock avoidance): a new
 * process is admitted only if the total resources cover the maximum claims of
 * every admitted process plus the new one, for every resource.
 *
 * Fully generated from the injected RandomSource. The student sums the claims
 * (typed), chooses a set of processes to admit, and types what is left over.
 * Several admissible sets exist; any maximal admissible set is accepted.
 * Pure; no display concerns.
 */
import type { RandomSource } from "@domain/shared/numbers";

export interface InitiationDenialQuestion {
  readonly processes: readonly string[];
  readonly resourceNames: readonly string[];
  readonly resources: readonly number[];
  readonly claims: readonly (readonly number[])[];
  /** Total claim of every process, per resource. */
  readonly totalClaim: readonly number[];
  /** Maximal admissible sets as sorted process-index lists. */
  readonly maximalSets: readonly (readonly number[])[];
  readonly prompt: string;
}

const MAX_ATTEMPTS = 500;

const sumClaims = (claims: readonly (readonly number[])[], members: readonly number[], m: number): number[] =>
  Array.from({ length: m }, (_, j) => members.reduce((sum, i) => sum + (claims[i]?.[j] ?? 0), 0));

const fits = (sum: readonly number[], resources: readonly number[]): boolean => sum.every((v, j) => v <= (resources[j] ?? 0));

/** Claim sum of the chosen processes, per resource. */
export function claimSum(question: InitiationDenialQuestion, members: readonly number[]): number[] {
  return sumClaims(question.claims, members, question.resources.length);
}

/** True when the chosen set respects the initiation-denial rule. */
export function isAdmissible(question: InitiationDenialQuestion, members: readonly number[]): boolean {
  return fits(claimSum(question, members), question.resources);
}

export function createInitiationDenialQuestion(random: RandomSource): InitiationDenialQuestion {
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt += 1) {
    const n = random.int(3, 5);
    const m = random.int(2, 3);
    const resources = Array.from({ length: m }, () => random.int(6, 12));
    const claims = Array.from({ length: n }, () => resources.map((total) => random.int(1, Math.min(total, 9))));
    const totalClaim = sumClaims(claims, claims.map((_, i) => i), m);
    if (fits(totalClaim, resources)) continue; // something must be denied

    const admissible: number[][] = [];
    for (let mask = 1; mask < 2 ** n; mask += 1) {
      const members = Array.from({ length: n }, (_, i) => i).filter((i) => (mask >> i) & 1);
      if (fits(sumClaims(claims, members, m), resources)) admissible.push(members);
    }
    const isMaximal = (members: number[]): boolean =>
      claims.every((_, i) => members.includes(i) || !fits(sumClaims(claims, [...members, i], m), resources));
    const maximalSets = admissible.filter(isMaximal);
    // Several answers, and at least one that admits more than one process.
    if (maximalSets.length < 2 || !maximalSets.some((set) => set.length >= 2)) continue;

    return {
      processes: claims.map((_, i) => `P${i + 1}`),
      resourceNames: resources.map((_, j) => `R${j + 1}`),
      resources,
      claims,
      totalClaim,
      maximalSets,
      prompt:
        "Under process initiation denial a process may be started only if the total resources cover the maximum claims of all started processes. " +
        "Sum the claims of all processes, then click the processes you can admit (as many as possible) and give the resources left over.",
    };
  }
  throw new Error(`Could not generate an initiation denial question in ${MAX_ATTEMPTS} attempts`);
}

export interface InitiationDenialAnswer {
  readonly totalClaim: readonly (number | null)[];
  /** Process indices chosen to admit. */
  readonly admitted: readonly number[];
  readonly remaining: readonly (number | null)[];
}

export interface InitiationDenialGrade {
  readonly totalClaimCorrect: boolean;
  readonly admissible: boolean;
  /** Admissible and no further process could be added. */
  readonly maximal: boolean;
  /** Remaining resources typed correctly for the chosen set. */
  readonly remainingCorrect: boolean;
  readonly expectedRemaining: readonly number[];
}

export function gradeInitiationDenialAnswer(question: InitiationDenialQuestion, answer: InitiationDenialAnswer): InitiationDenialGrade {
  const same = (expected: readonly number[], got: readonly (number | null)[]): boolean =>
    expected.length === got.length && expected.every((v, j) => got[j] === v);
  const chosen = [...new Set(answer.admitted)].sort((a, b) => a - b);
  const sum = claimSum(question, chosen);
  const admissible = chosen.length > 0 && fits(sum, question.resources);
  const maximal = admissible && question.maximalSets.some((set) => set.join(",") === chosen.join(","));
  const expectedRemaining = question.resources.map((total, j) => total - (sum[j] ?? 0));
  return {
    totalClaimCorrect: same(question.totalClaim, answer.totalClaim),
    admissible,
    maximal,
    remainingCorrect: admissible && same(expectedRemaining, answer.remaining),
    expectedRemaining,
  };
}
