/**
 * Pipeline analysis questions (past-paper Q2d): speedup for N operations,
 * maximum speedup, comparing a redesigned pipeline, and the n at which one
 * design finishes a given time earlier. Fully generated from the injected
 * RandomSource; pure.
 *
 * Model: a k-stage pipeline with stage times t_i finishes n operations in
 * sum(t) + (n - 1) * max(t) ms. Without pipelining, n operations take
 * n * unpipelined ms (the whole process takes `unpipelined` ms each).
 */
import type { RandomSource } from "@domain/shared/numbers";
import type { CalcField, CalcQuestion } from "./calc-question";

const MAX_ATTEMPTS = 500;
const SPEEDUP_TOLERANCE = 0.006;

const sum = (values: readonly number[]): number => values.reduce((a, b) => a + b, 0);

/** Total time (ms) for n operations through the pipeline. */
export function pipelinedTime(stages: readonly number[], n: number): number {
  return sum(stages) + (n - 1) * Math.max(...stages);
}

export function pipelineSpeedup(stages: readonly number[], unpipelined: number, n: number): number {
  return (unpipelined * n) / pipelinedTime(stages, n);
}

/** Splits the slowest stage into two halves (rounded up and down), keeping the total time. */
export function splitSlowestStage(stages: readonly number[]): number[] {
  const slowest = Math.max(...stages);
  const at = stages.indexOf(slowest);
  return [...stages.slice(0, at), Math.ceil(slowest / 2), Math.floor(slowest / 2), ...stages.slice(at + 1)];
}

/** Smallest n >= 1 with time(P, n) - time(Q, n) >= gap, or null within the cap. */
export function firstOperationsWithGap(p: readonly number[], q: readonly number[], gap: number, cap = 200): number | null {
  for (let n = 1; n <= cap; n += 1) {
    if (pipelinedTime(p, n) - pipelinedTime(q, n) >= gap) return n;
  }
  return null;
}

const list = (stages: readonly number[]): string => stages.map((t) => `${t} ms`).join(", ");

function speedupQuestion(random: RandomSource): CalcQuestion {
  const k = random.int(3, 5);
  const stages = Array.from({ length: k }, () => random.int(1, 8));
  const unpipelined = sum(stages);
  const n = [50, 100, 200][random.int(0, 2)] ?? 100;
  const fields: CalcField[] = [
    { key: "speedup", label: `Speedup for ${n} operations`, match: { kind: "number", value: pipelineSpeedup(stages, unpipelined, n), tolerance: SPEEDUP_TOLERANCE }, display: pipelineSpeedup(stages, unpipelined, n).toFixed(3) },
    { key: "max", label: "Maximum speedup (n large)", match: { kind: "number", value: unpipelined / Math.max(...stages), tolerance: SPEEDUP_TOLERANCE }, display: (unpipelined / Math.max(...stages)).toFixed(3) },
  ];
  return {
    kind: "pipeline-speedup",
    prompt: `A process is split into a ${k}-stage pipeline whose stages take ${list(stages)}. Without pipelining the whole process takes ${unpipelined} ms. Find the speedup of the pipeline when ${n} operations are run, and the maximum speedup it can reach.`,
    blocks: [],
    fields,
  };
}

function redesignQuestion(random: RandomSource): CalcQuestion {
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt += 1) {
    const k = random.int(3, 4);
    const stages = Array.from({ length: k }, () => random.int(2, 9));
    const redesigned = splitSlowestStage(stages);
    if (Math.max(...redesigned) >= Math.max(...stages)) continue; // the slowest stage must be unique
    const unpipelined = sum(stages);
    const n = [50, 100, 200][random.int(0, 2)] ?? 100;
    const before = pipelineSpeedup(stages, unpipelined, n);
    const after = pipelineSpeedup(redesigned, unpipelined, n);
    return {
      kind: "pipeline-speedup",
      prompt: `Design P is a ${k}-stage pipeline with stages ${list(stages)}; without pipelining the process takes ${unpipelined} ms. Design Q splits the slowest stage of P into two stages of ${Math.ceil(Math.max(...stages) / 2)} ms and ${Math.floor(Math.max(...stages) / 2)} ms. For ${n} operations, find the speedup of each design and how much faster Q finishes than P.`,
      blocks: [],
      fields: [
        { key: "p", label: `Speedup of P for ${n} operations`, match: { kind: "number", value: before, tolerance: SPEEDUP_TOLERANCE }, display: before.toFixed(3) },
        { key: "q", label: `Speedup of Q for ${n} operations`, match: { kind: "number", value: after, tolerance: SPEEDUP_TOLERANCE }, display: after.toFixed(3) },
        { key: "saved", label: `Time saved by Q for ${n} operations (ms)`, match: { kind: "number", value: pipelinedTime(stages, n) - pipelinedTime(redesigned, n), tolerance: 0.006 }, display: String(pipelinedTime(stages, n) - pipelinedTime(redesigned, n)) },
      ],
    };
  }
  throw new Error(`Could not generate a pipeline redesign question in ${MAX_ATTEMPTS} attempts`);
}

function gapQuestion(random: RandomSource): CalcQuestion {
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt += 1) {
    const stages = Array.from({ length: random.int(3, 4) }, () => random.int(2, 9));
    const redesigned = splitSlowestStage(stages);
    if (Math.max(...redesigned) >= Math.max(...stages)) continue;
    const gap = random.int(1, 5);
    const n = firstOperationsWithGap(stages, redesigned, gap);
    if (n === null || n < 2 || n > 30) continue;
    return {
      kind: "pipeline-speedup",
      prompt: `Design P is a pipeline with stages ${list(stages)}. Design Q is the same pipeline with its slowest stage split into ${Math.ceil(Math.max(...stages) / 2)} ms and ${Math.floor(Math.max(...stages) / 2)} ms. What is the minimum number of consecutive operations such that Q finishes at least ${gap} ms earlier than P?`,
      blocks: [],
      fields: [{ key: "n", label: "Minimum n", match: { kind: "int", value: n }, display: String(n) }],
    };
  }
  throw new Error(`Could not generate a pipeline gap question in ${MAX_ATTEMPTS} attempts`);
}

export function createPipelineAnalysisQuestion(random: RandomSource): CalcQuestion {
  const variant = random.int(0, 2);
  return variant === 0 ? speedupQuestion(random) : variant === 1 ? redesignQuestion(random) : gapQuestion(random);
}
