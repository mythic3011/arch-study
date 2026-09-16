/** Pack two bytes into a 16-bit little-endian word (low at lower address). */
export function combineLittleEndianWord(lowByte: number, highByte: number): number {
  return ((lowByte & 0xff) | ((highByte & 0xff) << 8)) & 0xffff;
}

/** Split a 16-bit word into little-endian low/high bytes. */
export function splitLittleEndianWord(value: number): { readonly low: number; readonly high: number } {
  const word = value & 0xffff;
  return { low: word & 0xff, high: (word >>> 8) & 0xff };
}
