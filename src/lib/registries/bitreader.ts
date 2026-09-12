export type BitGroupSize = 2 | 4 | 8;
export type BitNumberingMode = "msb" | "index";
export type BitReaderExampleId = "16" | "32";

export interface BitReaderOption<T extends string | number> {
  readonly value: T;
  readonly label: string;
}

export interface BitReaderRule {
  readonly id: string;
  readonly label: string;
  readonly value: string;
  readonly note: string;
}

const bitReaderRegistryValue = Object.freeze({
  defaults: Object.freeze({
    binary: "0000000011010110",
    groupSize: 4 as BitGroupSize,
    numberingMode: "msb" as BitNumberingMode,
  }),
  examples: Object.freeze({
    "16": "0000000011010110",
    "32": "00000000000000001101011010101111",
  }) satisfies Readonly<Record<BitReaderExampleId, string>>,
  groupSizes: Object.freeze([
    { value: 4, label: "4 bits = nibble = 1 hex digit" },
    { value: 8, label: "8 bits = 1 byte" },
    { value: 2, label: "2 bits" },
  ]) satisfies readonly BitReaderOption<BitGroupSize>[],
  numberingModes: Object.freeze([
    { value: "msb", label: "Show MSB → LSB" },
    { value: "index", label: "Show bit index numbers" },
  ]) satisfies readonly BitReaderOption<BitNumberingMode>[],
  nibbleMapping: Object.freeze(
    Array.from({ length: 16 }, (_, value) =>
      Object.freeze({
        binary: value.toString(2).padStart(4, "0"),
        hexadecimal: value.toString(16).toUpperCase(),
      }),
    ),
  ),
  copy: Object.freeze({
    title: "Bit Reader — stop getting lost in 000000...",
    binaryLabel: "Binary value",
    binaryPlaceholder: "e.g. 0000000011010110",
    groupSizeLabel: "Group size",
    numberingLabel: "Bit numbering",
    submitLabel: "Make readable",
    example16Label: "16-bit example",
    example32Label: "32-bit example",
    hintLead: "Best rule: never read a long binary number as one continuous string.",
    hintBeforeEmphasis: "Read it in ",
    hintEmphasis: "4-bit groups",
    hintAfterEmphasis: ": each group is exactly one hex digit.",
    outputTitle: "Readable form",
    mappingTitle: "Binary → Hex mapping",
    rulesTitle: "How to read without mixing up",
    unreadableLabel: "Do not read this",
    readableLabel: "Read this instead",
    continuousNote: "Continuous zeroes are easy to lose count.",
    widthLabel: "Width",
    hexLabel: "Hex",
    decimalLabel: "Decimal",
    byteViewLabel: "Byte view:",
    relationshipHint: "4 bits = 1 nibble = 1 hex digit · 8 bits = 1 byte = 2 hex digits",
    binaryError: "Binary only: use 0 and 1",
    rulePrefix: "rule",
  }),
  templates: Object.freeze({
    groupedNote: (size: BitGroupSize): string => `Grouped from the RIGHT in ${size}-bit blocks.`,
    indexedGroup: (high: number, low: number): string => `bit ${high}..${low}`,
    width: (bits: number): string => `${bits} bits`,
    hexadecimal: (hex: string): string => `0x${hex}`,
    hexGroup: (hex: string): string => `hex ${hex}`,
  }),
  groupLabels: Object.freeze({
    mostSignificant: "MSB side",
    leastSignificant: "LSB side",
  }),
  rules: Object.freeze([
    {
      id: "right",
      label: "Split from the RIGHT",
      value: "0000 0000 1101 0110",
      note: "Binary → hex grouping always starts from the least-significant/right side.",
    },
    {
      id: "translate",
      label: "Translate one group at a time",
      value: "0000 | 0000 | 1101 | 0110",
      note: "0 | 0 | D | 6 → 0x00D6",
    },
    {
      id: "width",
      label: "Label width before reading",
      value: "16-bit = 4 hex digits · 8-bit = 2 hex digits",
      note: "This prevents losing leading zeroes.",
    },
  ]) satisfies readonly BitReaderRule[],
});


export const bitReaderRegistry: typeof bitReaderRegistryValue = bitReaderRegistryValue;
