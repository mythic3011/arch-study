/** Clamp to unsigned 16-bit. */
export function asWord16(value: number): number {
  return value & 0xffff;
}

/** Clamp to unsigned 8-bit. */
export function asByte8(value: number): number {
  return value & 0xff;
}
