/**
 * Hidden answering timer: measures how long a student spends on a question.
 * Pure domain logic with an injected clock (milliseconds); it has no display
 * concern. Elapsed is 0 before start, grows while running and is frozen by the
 * first stop (submit). Misuse of start/stop fails loudly. A clock that jumps
 * backwards (e.g. a system clock change) never fails a submit: the timer keeps
 * the latest time it has seen, so elapsed time never decreases.
 */
export type Clock = () => number;

export interface AnswerTimer {
  start(): void;
  /** Freezes the elapsed time. A second stop is a no-op and keeps the first value. */
  stop(): void;
  elapsedMs(): number;
  isRunning(): boolean;
}

type TimerState =
  | { readonly phase: "idle" }
  | { readonly phase: "running"; readonly startedAt: number }
  | { readonly phase: "stopped"; readonly elapsed: number };

export function createAnswerTimer(clock: Clock): AnswerTimer {
  let state: TimerState = { phase: "idle" };

  let latest = Number.NEGATIVE_INFINITY;
  const read = (): number => {
    const now = clock();
    if (!Number.isFinite(now)) throw new RangeError(`Clock returned a non-finite time: ${now}`);
    latest = Math.max(latest, now);
    return latest;
  };
  const sinceStart = (startedAt: number): number => read() - startedAt;

  return {
    start() {
      if (state.phase !== "idle") throw new Error("Answer timer already started");
      state = { phase: "running", startedAt: read() };
    },
    stop() {
      if (state.phase === "idle") throw new Error("Answer timer stopped before it started");
      if (state.phase === "stopped") return;
      state = { phase: "stopped", elapsed: sinceStart(state.startedAt) };
    },
    elapsedMs() {
      if (state.phase === "idle") return 0;
      if (state.phase === "stopped") return state.elapsed;
      return sinceStart(state.startedAt);
    },
    isRunning() {
      return state.phase === "running";
    },
  };
}

/** Formats milliseconds as mm:ss (seconds floored; minutes may exceed 59). */
export function formatElapsed(ms: number): string {
  if (!Number.isFinite(ms) || ms < 0) throw new RangeError(`Elapsed time must be a non-negative finite number, got ${ms}`);
  const totalSeconds = Math.floor(ms / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}
