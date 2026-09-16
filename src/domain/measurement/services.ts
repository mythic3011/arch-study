import {
  storageUnits,
  unitNames,
  type StorageUnit,
} from "@lib/registries/measurement";
import type { StepContract } from "@lib/contracts/presentation";
import { formatBinary } from "@domain/shared/numbers";

export interface UnitConversionResult {
  readonly results: readonly {
    readonly unit: string;
    readonly display: string;
    readonly exact: boolean;
  }[];
  readonly steps: readonly StepContract[];
}

export interface NumberBaseResult {
  readonly representations: readonly { readonly label: string; readonly value: string }[];
  readonly steps: readonly StepContract[];
  readonly bits: string;
  readonly nibbles: readonly string[];
}

/**
 * Strategy pattern: each unit/base conversion strategy is a pure function selected
 * from the registry by its semantic key.
 */
export class MeasurementService {
  convertUnits(value: number, from: StorageUnit): UnitConversionResult | null {
    if (!Number.isFinite(value) || value < 0) return null;

    const fromUnit = storageUnits.find((unit) => unit.id === from);
    if (!fromUnit) return null;

    const totalBits = value * fromUnit.bits;
    const steps: StepContract[] = [
      { label: "Input", value: `${value} ${unitNames[from]}`, tone: "accent", note: "Starting value" },
      {
        label: "Convert to bits",
        value: `${this.formatDecimal(totalBits)} bits`,
        note: `${value} × ${fromUnit.bits} bits/${unitNames[from]} = ${this.formatDecimal(totalBits)} bits`,
      },
    ];

    const results = storageUnits.map((unit) => {
      const converted = totalBits / unit.bits;
      const exact = Number.isInteger(converted) && converted > 0;
      return {
        unit: unitNames[unit.id],
        display: this.formatLarge(converted),
        exact,
      };
    });

    for (const [index, unit] of storageUnits.entries()) {
      const converted = totalBits / unit.bits;
      steps.push({
        label: `${unitNames[from]} → ${unitNames[unit.id]}`,
        value: `${this.formatLarge(converted)} ${unitNames[unit.id]}`,
        tone: Number.isInteger(converted) && converted > 0 ? "ok" : "neutral",
        note: `${this.formatDecimal(totalBits)} ÷ ${unit.bits} = ${this.formatLarge(converted)}`,
      });
      void index;
    }

    return { results, steps };
  }

  convertNumber(rawValue: string, base: number): NumberBaseResult | { error: string } {
    const trimmed = rawValue.trim();
    const value = Number.parseInt(trimmed, base);
    if (Number.isNaN(value) || value < 0) return { error: `Invalid for base ${base}` };

    const hexWidth = Math.ceil(value.toString(16).length / 2) * 2;
    const hex = value.toString(16).toUpperCase().padStart(hexWidth, "0");
    const binaryWidth = Math.max(8, Math.ceil(value.toString(2).length / 4) * 4);
    const binary = formatBinary(value, binaryWidth);
    const octal = value.toString(8);

    const representations = [
      { label: "Decimal", value: value.toString(10) },
      { label: "Hex", value: `0x${hex}` },
      { label: "Binary", value: binary },
      { label: "Octal", value: octal },
    ];

    const steps: StepContract[] = [
      { label: "Input", value: `${trimmed} (base ${base})`, tone: "accent", note: "Original value" },
    ];

    if (base !== 10) {
      const radix = base === 16 ? 16 : base === 2 ? 2 : null;
      if (radix) {
        const digits = base === 16 ? trimmed.toUpperCase().split("") : trimmed.split("");
        const expansion = digits
          .map((digit, index) => {
            const power = digits.length - 1 - index;
            const digitValue = Number.parseInt(digit, radix);
            return `${digit}×${radix}^${power}=${digitValue * radix ** power}`;
          })
          .join(" + ");
        steps.push({ label: "Positional expansion → decimal", value: value.toString(), note: expansion });
      }
    }

    steps.push(
      { label: "→ Hex", value: `0x${hex}`, tone: "ok", note: "Divide by 16, collect remainders bottom-up" },
      { label: "→ Binary", value: binary, tone: "ok", note: "Divide by 2, collect remainders" },
    );

    const nibbles = binary.match(/.{1,4}/g) ?? [];
    steps.push({
      label: "Nibble grouping",
      value: `${nibbles.join(" ")} = ${hex}`,
      note: "Each 4-bit group = 1 hex digit",
    });
    steps.push({ label: "→ Octal", value: octal, tone: "ok", note: "Divide by 8, collect remainders" });

    return { representations, steps, bits: binary, nibbles };
  }

  private formatDecimal(value: number): string {
    return value.toLocaleString();
  }

  private formatLarge(value: number): string {
    return value >= 1e15 ? value.toExponential(4) : Number.parseFloat(value.toPrecision(10)).toString();
  }
}
