import { combineBigEndianWord, combineLittleEndianWord } from "@domain/shared/little-endian";

/** Shared class example: MOV AX, [1867H] with memory 69H, 18H, … */
export const CLASS_LITTLE_ENDIAN = Object.freeze({
  address: 0x1867,
  bytes: Object.freeze([0x69, 0x18, 0x34, 0x12, 0x78, 0x56, 0x34, 0x12]),
});

export function classLittleEndianParts() {
  const address = CLASS_LITTLE_ENDIAN.address;
  const bytes = CLASS_LITTLE_ENDIAN.bytes;
  const low = bytes[0];
  const high = bytes[1];
  return {
    address,
    bytes,
    low,
    high,
    word: combineLittleEndianWord(low, high),
    swapped: combineBigEndianWord(low, high),
  };
}
