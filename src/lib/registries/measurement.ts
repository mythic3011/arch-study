export type StorageUnit = "bit" | "byte" | "kb" | "mb" | "gb" | "tb";

export interface UnitDefinition {
  readonly id: StorageUnit;
  readonly label: string;
  readonly bits: number;
}

export const storageUnits: readonly UnitDefinition[] = Object.freeze([
  { id: "bit", label: "bit", bits: 1 },
  { id: "byte", label: "byte", bits: 8 },
  { id: "kb", label: "KB (×1024)", bits: 8 * 1024 },
  { id: "mb", label: "MB (×1024²)", bits: 8 * 1024 ** 2 },
  { id: "gb", label: "GB (×1024³)", bits: 8 * 1024 ** 3 },
  { id: "tb", label: "TB (×1024⁴)", bits: 8 * 1024 ** 4 },
]);

export const unitNames: Readonly<Record<StorageUnit, string>> = Object.freeze({
  bit: "bits",
  byte: "bytes",
  kb: "KB",
  mb: "MB",
  gb: "GB",
  tb: "TB",
});

export interface NumberBaseDefinition {
  readonly id: "16" | "10" | "2" | "8";
  readonly label: string;
}

export const numberBases: readonly NumberBaseDefinition[] = Object.freeze([
  { id: "16", label: "Hex (base 16)" },
  { id: "10", label: "Decimal (base 10)" },
  { id: "2", label: "Binary (base 2)" },
  { id: "8", label: "Octal (base 8)" },
]);

export const measurementHints = Object.freeze({
  conversion:
    "1 byte = 8 bits · 1 KB = 1024 bytes · little-endian word: low byte first",
});
