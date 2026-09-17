export const pageReplacementCopy = {
  title: "Page replacement lab",
  intro: "Step FIFO, LRU, and OPT over a reference string and count faults (exam-style paging).",
  policyLabel: "Policy",
  framesLabel: "Frames",
  refsLabel: "Reference string (spaces)",
  presetLabel: "Preset",
  run: "Simulate",
  stepsTitle: "Working",
  summaryTitle: "Summary",
} as const;

export const pageReplacementPolicies = [
  { id: "fifo", label: "FIFO" },
  { id: "lru", label: "LRU" },
  { id: "opt", label: "OPT" },
] as const;

export const pageReplacementPresets = [
  {
    id: "classic-6",
    label: "Classic 1 2 3 2 1 4",
    frames: 3,
    reference: "1 2 3 2 1 4",
  },
  {
    id: "belady-ish",
    label: "7 0 1 2 0 3 0 4",
    frames: 3,
    reference: "7 0 1 2 0 3 0 4",
  },
  {
    id: "short-4",
    label: "0 1 2 3 0 1",
    frames: 2,
    reference: "0 1 2 3 0 1",
  },
] as const;
