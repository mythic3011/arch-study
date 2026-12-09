/**
 * Banker's algorithm variants (past-paper Q4b): list every safe sequence of a
 * state (2-4 resources), count them, and judge a given sequence. Fully
 * generated from the injected RandomSource; answers come from
 * AllocationSafetyStrategy. Pure; no display concerns.
 */
import { AllocationSafetyStrategy } from "@domain/scheduling/schedulingService";
import type { RandomSource } from "@domain/shared/numbers";
import type { CalcField, CalcQuestion } from "./calc-question";

const MAX_ATTEMPTS = 500;
const MAX_SEQUENCES = 8;

export function createBankerVariantsQuestion(random: RandomSource): CalcQuestion {
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt += 1) {
    const n = random.int(3, 4);
    const m = random.int(2, 4);
    const resources = Array.from({ length: m }, () => random.int(6, 12));
    const claims = Array.from({ length: n }, () => resources.map((total) => random.int(1, Math.min(total, 9))));
    const allocations = claims.map((claim) => claim.map((c) => random.int(0, c)));
    const available = resources.map((total, j) => total - allocations.reduce((sum, row) => sum + (row[j] ?? 0), 0));
    if (available.some((a) => a < 0 || a > 4)) continue;
    const result = new AllocationSafetyStrategy().calculate({ resources, resourceCount: m, claims, allocations });
    if (result.safeSequences.length > MAX_SEQUENCES) continue;

    const names = claims.map((_, i) => `P${i + 1}`);
    const sequences = result.safeSequences.map((seq) => seq.map((i) => names[i]).join(","));
    // A random permutation to judge: sometimes one of the safe ones, otherwise any order.
    const order = names.map((_, i) => i);
    for (let i = order.length - 1; i > 0; i -= 1) {
      const j = random.int(0, i);
      [order[i], order[j]] = [order[j] ?? 0, order[i] ?? 0];
    }
    if (sequences.length > 0 && random.int(0, 1) === 0) {
      const pick = result.safeSequences[random.int(0, result.safeSequences.length - 1)] ?? [];
      order.splice(0, order.length, ...pick);
    }
    const given = order.map((i) => names[i]).join(",");
    const givenSafe = sequences.includes(given);
    const resourceNames = resources.map((_, j) => `R${j + 1}`);

    const fields: CalcField[] = [
      ...resourceNames.map((name, j): CalcField => ({
        key: `avail${j}`,
        label: `Available ${name}`,
        match: { kind: "int", value: result.available[j] ?? 0 },
        display: String(result.available[j] ?? 0),
      })),
      { key: "count", label: "Number of safe sequences (0 if unsafe)", match: { kind: "int", value: sequences.length }, display: String(sequences.length) },
      {
        key: "all",
        label: "All safe sequences (e.g. P1 P3 P2; P3 P1 P2; or none)",
        match: { kind: "sequenceList", values: sequences },
        display: sequences.length === 0 ? "none" : sequences.map((s) => s.split(",").join(" ")).join("; "),
      },
      { key: "given", label: `Is ${order.map((i) => names[i]).join(" → ")} a safe sequence?`, match: { kind: "choice", value: givenSafe ? "Yes" : "No", options: ["Yes", "No"] }, display: givenSafe ? "Yes" : "No" },
    ];
    return {
      kind: "banker-variants",
      prompt: `The system has ${resources.map((t, j) => `${t} units of R${j + 1}`).join(", ")}. The maximum claims and current allocations are shown. (1) Give the available resources. (2) List ALL safe sequences, or answer none if the state is unsafe, and say how many there are. (3) Judge the given sequence: it is safe only if every process can finish in that order.`,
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
  throw new Error(`Could not generate a Banker's variants question in ${MAX_ATTEMPTS} attempts`);
}
