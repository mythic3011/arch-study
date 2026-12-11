export type StorageUnit = "bit" | "byte" | "kb" | "mb" | "gb" | "tb";

export interface UnitDefinition {
  readonly id: StorageUnit;
  readonly label: string;
  readonly bits: number;
}

function kibExponentBits(exponent: number): number {
  return 8 * 1024 ** exponent;
}

function buildStorageUnits(
  specs: ReadonlyArray<{ readonly id: StorageUnit; readonly label: string; readonly bits: number }>,
): readonly UnitDefinition[] {
  return Object.freeze(specs.map((spec) => ({ ...spec })));
}

export const storageUnits: readonly UnitDefinition[] = buildStorageUnits([
  { id: "bit", label: "bit", bits: 1 },
  { id: "byte", label: "byte", bits: 8 },
  { id: "kb", label: "KB (×1024)", bits: kibExponentBits(1) },
  { id: "mb", label: "MB (×1024²)", bits: kibExponentBits(2) },
  { id: "gb", label: "GB (×1024³)", bits: kibExponentBits(3) },
  { id: "tb", label: "TB (×1024⁴)", bits: kibExponentBits(4) },
]);

export const unitNames: Readonly<Record<StorageUnit, string>> = Object.freeze(
  Object.fromEntries(
    storageUnits.map((unit) => {
      const plural =
        unit.id === "bit" ? "bits" : unit.id === "byte" ? "bytes" : unit.id.toUpperCase();
      return [unit.id, plural] as const;
    }),
  ) as Record<StorageUnit, string>,
);

export interface NumberBaseDefinition {
  readonly id: "16" | "10" | "2" | "8";
  readonly label: string;
}

function buildNumberBases(
  entries: ReadonlyArray<readonly [NumberBaseDefinition["id"], string]>,
): readonly NumberBaseDefinition[] {
  return Object.freeze(entries.map(([id, label]) => ({ id, label })));
}

export const numberBases: readonly NumberBaseDefinition[] = buildNumberBases([
  ["16", "Hex (base 16)"],
  ["10", "Decimal (base 10)"],
  ["2", "Binary (base 2)"],
  ["8", "Octal (base 8)"],
]);

export const measurementHints = Object.freeze({
  conversion:
    "1 byte = 8 bits · 1 KB = 1024 bytes · little-endian word: low byte first",
});

export const numberBaseMessages = Object.freeze({
  valueRequired: "Value required",
  invalidDigits: (base: number): string => `Invalid for base ${base}`,
  invalidHexSuffix: "Hex needs at least one digit before the H suffix",
});
