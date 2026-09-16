export const ADDRESSING_MODE_ENTRIES = [
  ["immediate", "Immediate"],
  ["register", "Register"],
  ["direct", "Direct"],
  ["based", "Based"],
  ["index", "Index"],
  ["based-index", "Based-Index"],
] as const;

export type AddressingModeId = (typeof ADDRESSING_MODE_ENTRIES)[number][0];

export type RegisterMemoryModeId = Extract<AddressingModeId, "based" | "index" | "based-index">;

export const ADDRESSING_MODES = Object.freeze(
  ADDRESSING_MODE_ENTRIES.map(([id, label]) => ({ id, label })),
);

export const addressingModeIds = Object.freeze(
  ADDRESSING_MODE_ENTRIES.map(([id]) => id),
);

const labelById = Object.freeze(
  Object.fromEntries(ADDRESSING_MODE_ENTRIES) as Record<AddressingModeId, string>,
);

export function addressingModeLabel(id: AddressingModeId): string {
  return labelById[id];
}
