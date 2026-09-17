import { tw } from "@lib/ui/tw";

export type McGrade = "idle" | "ok" | "bad";

export interface McChoice {
  readonly id: string;
  readonly label: string;
}

export const MC_LETTERS = ["A", "B", "C", "D", "E", "F"] as const;

export function mcLetterAt(index: number): string {
  return MC_LETTERS[index] ?? String(index + 1);
}

/** Visual state for a multiple-choice option row. */
export function mcChoiceClass(args: {
  selected: boolean;
  grade: McGrade;
  correct: boolean;
}): string {
  const { selected, grade, correct } = args;
  if (grade === "idle") {
    return selected ? `${tw.mcChoice} ${tw.mcChoiceOn}` : tw.mcChoice;
  }
  if (correct) return `${tw.mcChoice} ${tw.mcChoiceOk}`;
  if (selected) return `${tw.mcChoice} ${tw.mcChoiceBad}`;
  return `${tw.mcChoice} opacity-55`;
}

export function mcLetterClass(args: {
  selected: boolean;
  grade: McGrade;
  correct: boolean;
}): string {
  const { selected, grade, correct } = args;
  if (grade !== "idle" && correct) return `${tw.mcLetter} ${tw.mcLetterOn}`;
  return selected ? `${tw.mcLetter} ${tw.mcLetterOn}` : tw.mcLetter;
}

export function mcBannerClass(grade: Exclude<McGrade, "idle">): string {
  return `${tw.mcBanner} ${grade === "ok" ? tw.mcOk : tw.mcBad}`;
}

export function mcBannerText(grade: Exclude<McGrade, "idle">, expected?: string): string {
  if (grade === "ok") return "Correct.";
  return expected ? `Not yet — expected ${expected}` : "Not yet.";
}
