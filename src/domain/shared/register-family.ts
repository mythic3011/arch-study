export type RegisterFamilyName = "RAX" | "EAX" | "AX" | "AH" | "AL";
export type MemoryWidthRegister = "AL" | "AX" | "EAX" | "RAX";

export interface RegisterFamilyMember {
  readonly name: RegisterFamilyName;
  readonly widthBits: number;
  readonly byteWidth: number;
  readonly mask: bigint;
  readonly shift: bigint;
  readonly digits: number;
  /** True when this slice is shown in the RAX→AL family diagram. */
  readonly inFamilyDiagram: boolean;
  /** True when used as a memory-width destination rule. */
  readonly memoryWidth: boolean;
}

/** Single catalog for RAX/EAX/AX/AH/AL structural facts. */
export const REGISTER_FAMILY = Object.freeze([
  { name: "RAX", widthBits: 64, byteWidth: 8, mask: 0xffffffffffffffffn, shift: 0n, digits: 16, inFamilyDiagram: true, memoryWidth: true },
  { name: "EAX", widthBits: 32, byteWidth: 4, mask: 0xffffffffn, shift: 0n, digits: 8, inFamilyDiagram: true, memoryWidth: true },
  { name: "AX", widthBits: 16, byteWidth: 2, mask: 0xffffn, shift: 0n, digits: 4, inFamilyDiagram: true, memoryWidth: true },
  { name: "AH", widthBits: 8, byteWidth: 1, mask: 0xffn, shift: 8n, digits: 2, inFamilyDiagram: true, memoryWidth: false },
  { name: "AL", widthBits: 8, byteWidth: 1, mask: 0xffn, shift: 0n, digits: 2, inFamilyDiagram: true, memoryWidth: true },
] as const satisfies readonly RegisterFamilyMember[]);

export const registerFamilyWidths = Object.freeze(
  Object.fromEntries(REGISTER_FAMILY.map((member) => [member.name, member.widthBits])) as Record<RegisterFamilyName, number>,
);

/** Parts shown after an addressing MC run (EAX/AX/AH/AL). */
export const registerPartSlices = Object.freeze(
  REGISTER_FAMILY.filter((member) => member.name !== "RAX"),
);

/** Memory-width destinations in ascending byte order. */
export const memoryWidthRegisters = Object.freeze(
  REGISTER_FAMILY.filter((member) => member.memoryWidth)
    .slice()
    .sort((a, b) => a.byteWidth - b.byteWidth)
    .map((member) => ({
      register: member.name as MemoryWidthRegister,
      widthBits: member.widthBits,
      byteWidth: member.byteWidth,
    })),
);

const familyByName = Object.freeze(
  Object.fromEntries(REGISTER_FAMILY.map((member) => [member.name, member])) as Record<RegisterFamilyName, RegisterFamilyMember>,
);

/**
 * Apply a partial register write into a 64-bit RAX image.
 * EAX zero-extends (clears upper 32 bits), matching x86-64.
 */
export function writeRegisterSlice(before: bigint, target: RegisterFamilyName, next: bigint): bigint {
  if (target === "RAX") return next;
  if (target === "EAX") return next & 0xffffffffn;
  const member = familyByName[target];
  return (before & ~(member.mask << member.shift)) | ((next & member.mask) << member.shift);
}
