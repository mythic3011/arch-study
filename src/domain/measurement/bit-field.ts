import type { BitFieldContract } from "@lib/contracts/binary";
import type { NumberBaseResult } from "@domain/measurement/services";

export function nibbleBitField(result: NumberBaseResult): BitFieldContract {
  let position = 0;
  const ranges = result.nibbles.map((nibble) => {
    const range = {
      start: position,
      end: position + nibble.length,
      className: position / 4 % 2 === 0 ? "c0" : "c1",
    };
    position += nibble.length;
    return range;
  });

  return {
    bits: result.bits,
    ranges,
    legends: [
      { className: "c0", label: "nibble (even)" },
      { className: "c1", label: "nibble (odd)" },
    ],
  };
}
