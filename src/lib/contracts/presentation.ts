export type Tone = "neutral" | "accent" | "ok" | "warn" | "bad";

export interface StepContract {
  readonly label: string;
  readonly value: string;
  readonly tone?: Tone;
  readonly note?: string;
}

export interface ResultContract {
  readonly label: string;
  readonly value: string;
  readonly note?: string;
  readonly tone?: Tone;
}

export interface ChoiceContract {
  readonly value: string;
  readonly label: string;
}

export type TimelineTone = "bit0" | "bit1" | "bit2" | "bit3" | "idle";

export interface TimelineRow {
  readonly label: string;
  readonly cells: readonly (string | null)[];
  readonly tones?: readonly (TimelineTone | null)[];
}

