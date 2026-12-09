import { describe, expect, it } from "vitest";
import { RandomSource } from "@domain/shared/numbers";
import { isTickAligned } from "@domain/scheduling/ticks";
import { createProcessTimingQuestion } from "./process-timing-question";
import { DRAW_STEP_TICKS } from "./timing-drawing";

function seeded(seed: number): RandomSource {
  let state = seed;
  return new RandomSource(() => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  });
}

describe("createProcessTimingQuestion", () => {
  it("is deterministic for a seed", () => {
    expect(createProcessTimingQuestion(seeded(7))).toEqual(createProcessTimingQuestion(seeded(7)));
  });

  it("always yields a board-drawable, fully simulated question", () => {
    for (let seed = 1; seed <= 300; seed += 1) {
      const question = createProcessTimingQuestion(seeded(seed));
      for (const segment of question.result.segments) {
        expect(segment.start % DRAW_STEP_TICKS, `seed ${seed}`).toBe(0);
        expect(segment.end % DRAW_STEP_TICKS, `seed ${seed}`).toBe(0);
      }
      expect(question.requiredTs.length).toBeGreaterThan(0);
      expect(question.requiredTs.every((t) => isTickAligned(t))).toBe(true);
      expect(new Set(question.tasks.map((task) => task.arrival)).size).toBe(question.tasks.length);
      expect(question.maxTime).toBeGreaterThan(0);
      const priorities = question.tasks.map((task) => task.priority);
      if (question.config.dispatch.kind === "priority-ratio") {
        expect(priorities).toContain("high");
        expect(priorities).toContain("low");
      }
    }
  });
});
