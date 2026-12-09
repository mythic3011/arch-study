import type { StateSegmentType } from "@domain/scheduling/state-simulator";

export type BoardTool = StateSegmentType | "erase";

export interface QueueEditorRow {
  t: string;
  chips: string[];
  nil: boolean;
}
