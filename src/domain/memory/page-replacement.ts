import type { StepContract } from "@lib/contracts/presentation";

export type ReplacementPolicy = "fifo" | "lru" | "opt";

export interface ReplacementStep {
  readonly time: number;
  readonly page: number;
  readonly hit: boolean;
  readonly frames: readonly (number | null)[];
  readonly evicted: number | null;
}

export interface ReplacementResult {
  readonly policy: ReplacementPolicy;
  readonly frameCount: number;
  readonly reference: readonly number[];
  readonly steps: readonly ReplacementStep[];
  readonly faults: number;
  readonly hits: number;
}

export function simulatePageReplacement(
  reference: readonly number[],
  frameCount: number,
  policy: ReplacementPolicy,
): ReplacementResult {
  const frames: Array<number | null> = Array.from({ length: Math.max(1, frameCount) }, () => null);
  const steps: ReplacementStep[] = [];
  const loadedAt: number[] = Array.from({ length: frames.length }, () => -1);
  const lastUsed: number[] = Array.from({ length: frames.length }, () => -1);
  let faults = 0;
  let hits = 0;

  for (let time = 0; time < reference.length; time += 1) {
    const page = reference[time]!;
    const hitIndex = frames.findIndex((frame) => frame === page);
    if (hitIndex >= 0) {
      hits += 1;
      lastUsed[hitIndex] = time;
      steps.push({ time, page, hit: true, frames: [...frames], evicted: null });
      continue;
    }

    faults += 1;
    let victim = frames.findIndex((frame) => frame === null);
    let evicted: number | null = null;
    if (victim < 0) {
      if (policy === "fifo") {
        let oldest = Number.POSITIVE_INFINITY;
        victim = 0;
        for (let index = 0; index < frames.length; index += 1) {
          if (loadedAt[index]! < oldest) {
            oldest = loadedAt[index]!;
            victim = index;
          }
        }
      } else if (policy === "lru") {
        let oldest = Number.POSITIVE_INFINITY;
        victim = 0;
        for (let index = 0; index < frames.length; index += 1) {
          if (lastUsed[index]! < oldest) {
            oldest = lastUsed[index]!;
            victim = index;
          }
        }
      } else {
        let best = -1;
        victim = 0;
        for (let index = 0; index < frames.length; index += 1) {
          const next = reference.slice(time + 1).indexOf(frames[index]!);
          const score = next === -1 ? Number.POSITIVE_INFINITY : next;
          if (score > best) {
            best = score;
            victim = index;
          }
        }
      }
      evicted = frames[victim];
    }

    frames[victim] = page;
    loadedAt[victim] = time;
    lastUsed[victim] = time;
    steps.push({ time, page, hit: false, frames: [...frames], evicted });
  }

  return {
    policy,
    frameCount: frames.length,
    reference,
    steps,
    faults,
    hits,
  };
}

export function formatReplacementSteps(result: ReplacementResult): readonly StepContract[] {
  return [
    {
      label: `${result.policy.toUpperCase()} · ${result.frameCount} frames`,
      value: result.reference.join(" "),
      tone: "accent",
      note: "Reference string",
    },
    ...result.steps.map((step) => ({
      label: `t=${step.time} · page ${step.page}`,
      value: step.hit ? "HIT" : `FAULT${step.evicted === null ? "" : ` · evict ${step.evicted}`}`,
      tone: (step.hit ? "ok" : "warn") as "ok" | "warn",
      note: `[${step.frames.map((frame) => (frame === null ? "-" : String(frame))).join(" ")}]`,
    })),
    {
      label: "Faults / hits",
      value: `${result.faults} / ${result.hits}`,
      tone: "ok",
    },
  ];
}
