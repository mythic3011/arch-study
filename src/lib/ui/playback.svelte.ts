import { prefersReducedMotion } from "@lib/ui/motion";

export const PLAYBACK_INTERVAL_MS = 480;

export class PlaybackClock {
  playhead = $state(0);
  playing = $state(false);
  length = $state(0);

  #timer: ReturnType<typeof setInterval> | null = null;
  #intervalMs: number;

  constructor(intervalMs = PLAYBACK_INTERVAL_MS) {
    this.#intervalMs = intervalMs;
  }

  configure(length: number, autoplay = true): void {
    this.stop();
    this.length = Math.max(0, length);
    if (this.length === 0) {
      this.playhead = 0;
      return;
    }
    if (prefersReducedMotion()) {
      this.playhead = this.length - 1;
      return;
    }
    if (autoplay) {
      this.playhead = 0;
      this.play();
      return;
    }
    this.playhead = this.length - 1;
  }

  play(): void {
    if (this.length <= 0) return;
    if (prefersReducedMotion()) {
      this.playhead = this.length - 1;
      return;
    }
    if (this.playhead >= this.length - 1) this.playhead = 0;
    this.playing = true;
    this.#clear();
    this.#timer = setInterval(() => {
      if (this.playhead >= this.length - 1) {
        this.stop();
        return;
      }
      this.playhead += 1;
    }, this.#intervalMs);
  }

  pause(): void {
    this.stop();
  }

  replay(): void {
    this.stop();
    if (this.length <= 0) return;
    this.playhead = 0;
    this.play();
  }

  stop(): void {
    this.playing = false;
    this.#clear();
  }

  destroy(): void {
    this.stop();
  }

  #clear(): void {
    if (this.#timer === null) return;
    clearInterval(this.#timer);
    this.#timer = null;
  }
}
