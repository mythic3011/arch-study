import { describe, expect, it } from "vitest";
import { createAnswerTimer, formatElapsed } from "./answer-timer";

function fakeClock(start = 1_000) {
  let now = start;
  return {
    clock: () => now,
    advance: (ms: number) => {
      now += ms;
    },
  };
}

describe("answer timer", () => {
  it("reports 0 before start", () => {
    const { clock, advance } = fakeClock();
    const timer = createAnswerTimer(clock);
    advance(5_000);
    expect(timer.elapsedMs()).toBe(0);
    expect(timer.isRunning()).toBe(false);
  });

  it("measures time while running", () => {
    const { clock, advance } = fakeClock();
    const timer = createAnswerTimer(clock);
    timer.start();
    advance(1_500);
    expect(timer.elapsedMs()).toBe(1_500);
    expect(timer.isRunning()).toBe(true);
  });

  it("freezes on stop, and a second stop keeps the first value", () => {
    const { clock, advance } = fakeClock();
    const timer = createAnswerTimer(clock);
    timer.start();
    advance(65_000);
    timer.stop();
    advance(10_000);
    expect(timer.elapsedMs()).toBe(65_000);
    timer.stop();
    advance(10_000);
    expect(timer.elapsedMs()).toBe(65_000);
    expect(timer.isRunning()).toBe(false);
  });

  it("fails loudly on misuse", () => {
    const { clock, advance } = fakeClock();
    const timer = createAnswerTimer(clock);
    expect(() => timer.stop()).toThrow(/before it started/);
    timer.start();
    expect(() => timer.start()).toThrow(/already started/);
  });

  it("never fails or shrinks when the clock jumps backwards", () => {
    const { clock, advance } = fakeClock();
    const timer = createAnswerTimer(clock);
    timer.start();
    advance(5_000);
    expect(timer.elapsedMs()).toBe(5_000);
    advance(-3_000);
    expect(timer.elapsedMs()).toBe(5_000);
    advance(4_000);
    expect(timer.elapsedMs()).toBe(6_000);
    advance(-10_000);
    expect(() => timer.stop()).not.toThrow();
    expect(timer.elapsedMs()).toBe(6_000);
    expect(timer.isRunning()).toBe(false);
  });

  it("formats elapsed time as mm:ss", () => {
    expect(formatElapsed(0)).toBe("00:00");
    expect(formatElapsed(65_999)).toBe("01:05");
    expect(formatElapsed(3_600_000)).toBe("60:00");
    expect(() => formatElapsed(-1)).toThrow(RangeError);
  });
});
