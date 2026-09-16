export const ADDRESSING_MODE_ENTRIES = [
  ["immediate", "Immediate"],
  ["register", "Register"],
  ["direct", "Direct"],
  ["based", "Based"],
  ["index", "Index"],
  ["based-index", "Based-Index"],
] as const;

export type AddressingModeId = (typeof ADDRESSING_MODE_ENTRIES)[number][0];

export const ADDRESSING_MODES = Object.freeze(
  ADDRESSING_MODE_ENTRIES.map(([id, label]) => ({ id, label })),
);

export const addressingModeIds = Object.freeze(
  ADDRESSING_MODE_ENTRIES.map(([id]) => id),
);
