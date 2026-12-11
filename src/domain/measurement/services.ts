import {
  numberBaseMessages,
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

const DIGIT_ALPHABET = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ";

/**
 * Parses an unsigned integer in the given base. Hex (base 16) also accepts a trailing
 * h/H suffix (e.g. "1FH"). Invalid input returns an explicit error, never NaN/0.
 */
export function parseNumberInput(
  rawValue: string,
  base: number,
): { readonly digits: string; readonly value: number } | { readonly error: string } {
  let digits = rawValue.trim();
  if (digits === "") return { error: numberBaseMessages.valueRequired };
  if (base === 16 && /h$/i.test(digits)) {
    digits = digits.slice(0, -1);
    if (digits === "") return { error: numberBaseMessages.invalidHexSuffix };
  }
  const alphabet = DIGIT_ALPHABET.slice(0, base);
  const upper = digits.toUpperCase();
  for (const char of upper) {
    if (!alphabet.includes(char)) return { error: numberBaseMessages.invalidDigits(base) };
  }
  const value = Number.parseInt(upper, base);
  if (!Number.isSafeInteger(value)) return { error: numberBaseMessages.invalidDigits(base) };
  return { digits: upper, value };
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
    const parsed = parseNumberInput(rawValue, base);
    if ("error" in parsed) return parsed;
    const { value } = parsed;
    const trimmed = parsed.digits;

    const hexWidth = Math.ceil(value.toString(16).length / 2) * 2;
    const hex = value.toString(16).toUpperCase().padStart(hexWidth, "0");
    const binaryWidth = Math.max(8, Math.ceil(value.toString(2).length / 4) * 4);
    const binary = formatBinary(value, binaryWidth);
    const octal = value.toString(8);

    const representations = [
      { label: "Decimal", value: value.toString(10) },
      { label: "Hex", value: `${hex}H` },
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
      { label: "→ Hex", value: `${hex}H`, tone: "ok", note: "Divide by 16, collect remainders bottom-up" },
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
