import {
  bitReaderRegistry,
  type BitGroupSize,
  type BitNumberingMode,
} from "@lib/registries/bitreader";

export interface BitReaderGroup {
  readonly bits: string;
  readonly hexadecimal: string | null;
  readonly positionLabel: string;
}

export interface BitReaderResult {
  readonly raw: string;
  readonly grouped: string;
  readonly groupedNote: string;
  readonly groups: readonly BitReaderGroup[];
  readonly width: string;
  readonly hexadecimal: string;
  readonly decimal: string;
  readonly bytes: string;
}

export type BitReaderOutcome = BitReaderResult | { readonly error: string };

export class BitReaderFormatter {
  formatHexadecimal(value: bigint, width: number): string {
    return value.toString(16).toUpperCase().padStart(width, "0");
  }

  formatGroupHexadecimal(bits: string): string {
    return Number.parseInt(bits, 2).toString(16).toUpperCase();
  }

  formatDecimal(value: bigint): string {
    return value.toString();
  }
}

/**
 * Formatter pattern: parsing and grouping stay in the service while all
 * user-facing number representations are delegated to BitReaderFormatter.
 */
export class BitReaderService {
  constructor(private readonly formatter: BitReaderFormatter = new BitReaderFormatter()) {}

  read(rawInput: string, groupSize: BitGroupSize, numberingMode: BitNumberingMode): BitReaderOutcome {
    const raw = rawInput.replace(/[\s_]/g, "");
    if (!/^[01]+$/.test(raw)) return { error: bitReaderRegistry.copy.binaryError };

    const groupedBits = this.groupFromRight(raw, groupSize);
    const padded = groupedBits.join("");
    const value = BigInt(`0b${padded}`);
    const hexWidth = Math.ceil(padded.length / 4);
    const hexadecimal = this.formatter.formatHexadecimal(value, hexWidth);
    const highestBit = padded.length - 1;

    const groups = groupedBits.map((bits, index): BitReaderGroup => {
      const high = highestBit - index * groupSize;
      const low = Math.max(0, high - groupSize + 1);
      let positionLabel = "";

      if (numberingMode === "index") {
        positionLabel = bitReaderRegistry.templates.indexedGroup(high, low);
      } else if (index === 0) {
        positionLabel = bitReaderRegistry.groupLabels.mostSignificant;
      } else if (index === groupedBits.length - 1) {
        positionLabel = bitReaderRegistry.groupLabels.leastSignificant;
      }

      return {
        bits,
        hexadecimal: groupSize === 4 ? this.formatter.formatGroupHexadecimal(bits) : null,
        positionLabel,
      };
    });

    return {
      raw,
      grouped: groupedBits.join(" "),
      groupedNote: bitReaderRegistry.templates.groupedNote(groupSize),
      groups,
      width: bitReaderRegistry.templates.width(padded.length),
      hexadecimal: bitReaderRegistry.templates.hexadecimal(hexadecimal),
      decimal: this.formatter.formatDecimal(value),
      bytes: this.groupFromRight(padded, 8).join(" "),
    };
  }

  private groupFromRight(binary: string, size: number): string[] {
    const groups: string[] = [];
    for (let end = binary.length; end > 0; end -= size) {
      groups.unshift(binary.slice(Math.max(0, end - size), end));
    }
    if (groups.length > 0 && groups[0].length < size) {
      groups[0] = groups[0].padStart(size, "0");
    }
    return groups;
  }
}
