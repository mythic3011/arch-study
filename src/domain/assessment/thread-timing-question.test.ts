import { describe, expect, it } from "vitest";
import { RandomSource } from "@domain/shared/numbers";
import { createThreadTimingQuestion } from "./thread-timing-question";
import { DRAW_STEP_TICKS } from "./timing-drawing";

function seeded(seed: number): RandomSource {
  let state = seed;
  return new RandomSource(() => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  });
}

describe("createThreadTimingQuestion", () => {
  it("is deterministic for a seed", () => {
    expect(createThreadTimingQuestion(seeded(3))).toEqual(createThreadTimingQuestion(seeded(3)));
  });

  it("never deadlocks and stays drawable on the 0.1 board", () => {
    for (let seed = 1; seed <= 500; seed += 1) {
      const question = createThreadTimingQuestion(seeded(seed));
      for (const part of question.parts) {
        expect(part.requiredTs.length, `seed ${seed}`).toBeGreaterThan(0);
        for (const segment of part.result.segments) {
          expect(segment.start % DRAW_STEP_TICKS, `seed ${seed} ${part.level}`).toBe(0);
          expect(segment.end % DRAW_STEP_TICKS, `seed ${seed} ${part.level}`).toBe(0);
        }
      }
    }
  });
});
