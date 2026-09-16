/** Real-mode segment base: shift left 4 bits (×10H). */
export function segmentBase(segment: number): number {
  return (segment & 0xffff) * 0x10;
}

/** 20-bit physical address = (segment × 10H + offset) mod 1MB. */
export function physicalAddress20(segment: number, offset: number): number {
  return (segmentBase(segment) + (offset & 0xffff)) & 0xfffff;
}
