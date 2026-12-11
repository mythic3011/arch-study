/**
 * Data-driven priority encoder with a mask register (8086 / 8088 interrupt
 * circuits from the past papers). An encoder is defined only as data: the
 * device inputs (bit 3 first), the mask register (0 = masked), the encoder
 * outputs (A0 is the least significant bit of the vector byte) and the truth
 * table rows. `resolveEncoder` is the one place that turns requests into a
 * matched row, a vector and a "winner"; figures, panes, quizzes and question
 * generators all call it. Pure.
 */
import { formatHex } from "@domain/shared/numbers";
import type { StepContract } from "@lib/contracts/presentation";

export type EncoderCell = "1" | "0" | "x";
export type Bit = 0 | 1;

export interface EncoderRow {
  /** Row label shown in the "Case" column (8088 table); optional. */
  readonly label?: string;
  /** One cell per device (same order as `devices`), or "others" for the catch-all row. */
  readonly inputs: readonly EncoderCell[] | "others";
  /** Output bits keyed by output name ("A0", "A1", "A2"); ignored when valid = 0. */
  readonly outputs: Readonly<Record<string, Bit>>;
  /** The V output: 1 = an interrupt is sent to the CPU. */
  readonly valid: Bit;
}

export interface EncoderDefinition {
  readonly id: string;
  readonly cpu: "8086" | "8088";
  /** Device input names, bit 3 first (D3 D2 D1 D0, or A B C D). */
  readonly devices: readonly string[];
  /** Mask register constants, same order as `devices`; 0 = masked. */
  readonly mask: readonly Bit[];
  /** Encoder output names in bit order: index 0 is A0 = the LSB of the vector byte. */
  readonly outputs: readonly string[];
  /** Output column order in the truth table (e.g. A0 A1, or A2 A1 A0). */
  readonly tableOutputs: readonly string[];
  /** Truth table rows; the first matching row wins. */
  readonly rows: readonly EncoderRow[];
  readonly figureCaption: string;
  readonly tableCaption: string;
  /** Column header above the device inputs ("Input", "Device"). */
  readonly inputHeading: string;
}

export interface EncoderResolution {
  /** Requests after the mask register AND gates, same order as `devices`. */
  readonly effective: readonly boolean[];
  readonly rowIndex: number;
  readonly row: EncoderRow;
  readonly valid: boolean;
  /** Output bits by name; null when V = 0. */
  readonly outputs: Readonly<Record<string, Bit>> | null;
  /** Code in table output order, e.g. "01"; null when V = 0. */
  readonly code: string | null;
  /** Vector byte: output bit i at bit i; null when V = 0. */
  readonly vector: number | null;
  /** Physical IVT entry address = vector × 4; null when V = 0. */
  readonly ivtAddress: number | null;
  /** Devices whose "1" cell selected the matched row. */
  readonly contributors: readonly string[];
  /** "D2 -> code 00", "D1 and D0 -> code 11", or "none (V = 0)". */
  readonly winnerText: string;
  readonly steps: readonly StepContract[];
}

const bitsOf = (definition: EncoderDefinition, outputs: Readonly<Record<string, Bit>>): string =>
  definition.tableOutputs.map((name) => {
    const value = outputs[name];
    if (value === undefined) throw new Error(`Encoder ${definition.id}: row is missing output ${name}`);
    return String(value);
  }).join("");

export function validateEncoder(definition: EncoderDefinition): void {
  const width = definition.devices.length;
  if (definition.mask.length !== width) throw new Error(`Encoder ${definition.id}: mask has ${definition.mask.length} bits for ${width} devices`);
  if ([...definition.tableOutputs].sort().join() !== [...definition.outputs].sort().join()) {
    throw new Error(`Encoder ${definition.id}: table outputs do not match the encoder outputs`);
  }
  definition.rows.forEach((row, index) => {
    if (row.inputs !== "others" && row.inputs.length !== width) throw new Error(`Encoder ${definition.id}: row ${index + 1} has ${row.inputs.length} inputs for ${width} devices`);
    if (row.valid === 1) bitsOf(definition, row.outputs);
  });
}

function matches(row: EncoderRow, effective: readonly boolean[]): boolean {
  if (row.inputs === "others") return true;
  return row.inputs.every((cell, index) => cell === "x" || (cell === "1") === effective[index]);
}

const joinNames = (names: readonly string[]): string =>
  names.length <= 1 ? (names[0] ?? "") : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`;

/** Applies the mask register, then takes the first matching truth-table row. */
export function resolveEncoder(definition: EncoderDefinition, requests: readonly boolean[]): EncoderResolution {
  validateEncoder(definition);
  if (requests.length !== definition.devices.length) {
    throw new Error(`Encoder ${definition.id}: ${requests.length} requests for ${definition.devices.length} devices`);
  }
  const effective = requests.map((on, index) => on && definition.mask[index] === 1);
  const rowIndex = definition.rows.findIndex((row) => matches(row, effective));
  const row = definition.rows[rowIndex];
  if (row === undefined) throw new Error(`Encoder ${definition.id}: no truth-table row matches ${effective.map(Number).join("")}`);

  const requestText = definition.devices.map((name, i) => `${name}=${requests[i] ? 1 : 0}`).join(" ");
  const maskText = definition.mask.join("");
  const effectiveText = effective.map(Number).join("");
  const rowName = row.label ?? (row.inputs === "others" ? "Others" : row.inputs.join(""));
  const baseSteps: StepContract[] = [
    { label: "Requests", value: requestText, tone: "accent" },
    { label: "AND mask", value: `${effective.map(Number).join("")} = requests AND ${maskText}`, note: "mask 0 = masked" },
    { label: "Matched row", value: `${rowName} (row ${rowIndex + 1})`, note: `first row matching ${effectiveText}` },
  ];

  if (row.valid === 0) {
    return {
      effective, rowIndex, row, valid: false, outputs: null, code: null, vector: null, ivtAddress: null, contributors: [],
      winnerText: "none (V = 0)",
      steps: [...baseSteps, { label: "V", value: "0: no interrupt to the CPU", tone: "warn" }],
    };
  }

  const code = bitsOf(definition, row.outputs);
  const vector = definition.outputs.reduce((sum, name, bit) => sum + ((row.outputs[name] ?? 0) << bit), 0);
  const ivtAddress = vector * 4;
  const contributors = row.inputs === "others"
    ? definition.devices.filter((_, i) => effective[i])
    : definition.devices.filter((_, i) => row.inputs !== "others" && row.inputs[i] === "1" && effective[i]);
  const winnerText = `${contributors.length === 0 ? "Others row" : joinNames(contributors)} -> code ${code}`;
  const vectorBits = Array.from({ length: 8 }, (_, bit) => (vector >> (7 - bit)) & 1).join("");
  return {
    effective, rowIndex, row, valid: true, outputs: row.outputs, code, vector, ivtAddress, contributors, winnerText,
    steps: [
      ...baseSteps,
      { label: `Outputs ${definition.tableOutputs.join(" ")}`, value: `${code}, V = 1`, tone: "ok" },
      { label: "Winner", value: winnerText, tone: "ok" },
      { label: "Vector byte", value: `${vectorBits}B = ${formatHex(vector, 2)}H (${vector})`, tone: "ok", note: `${definition.outputs[0]} is bit 0` },
      { label: "IVT entry", value: `${formatHex(ivtAddress, 3)}H`, tone: "ok", note: "vector × 4" },
    ],
  };
}

/** All vectors the encoder can produce (V = 1 rows). */
export function encoderVectors(definition: EncoderDefinition): readonly number[] {
  const vectors = definition.rows
    .filter((row) => row.valid === 1)
    .map((row) => definition.outputs.reduce((sum, name, bit) => sum + ((row.outputs[name] ?? 0) << bit), 0));
  return [...new Set(vectors)].sort((a, b) => a - b);
}

/** Every request combination (bit 3 / first device as the most significant bit). */
export function allRequestCombinations(definition: EncoderDefinition): readonly (readonly boolean[])[] {
  const width = definition.devices.length;
  return Array.from({ length: 1 << width }, (_, value) =>
    Array.from({ length: width }, (_, i) => ((value >> (width - 1 - i)) & 1) === 1));
}

/** Truth table as display rows: input cells (or "Others"), then output cells in table order, then V. */
export function encoderTableRows(definition: EncoderDefinition): readonly { readonly label?: string; readonly inputs: readonly string[] | "Others"; readonly outputs: readonly string[]; readonly valid: string }[] {
  return definition.rows.map((row) => ({
    ...(row.label === undefined ? {} : { label: row.label }),
    inputs: row.inputs === "others" ? "Others" : [...row.inputs],
    outputs: definition.tableOutputs.map((name) => (row.valid === 1 ? String(row.outputs[name]) : "x")),
    valid: String(row.valid),
  }));
}

const out = (bits: string, names: readonly string[]): Record<string, Bit> =>
  Object.fromEntries(names.map((name, i) => [name, bits[i] === "1" ? 1 : 0]));
const cells = (pattern: string): EncoderCell[] => [...pattern].map((c) => c as EncoderCell);

/** Figure 1 / Figure 2 (8086): D3..D0, mask 0111, outputs A0 A1 V. */
export const FIXTURE_8086: EncoderDefinition = Object.freeze({
  id: "8086-fig1",
  cpu: "8086",
  devices: ["D3", "D2", "D1", "D0"],
  mask: [0, 1, 1, 1],
  outputs: ["A0", "A1"],
  tableOutputs: ["A0", "A1"],
  inputHeading: "Input",
  figureCaption: "Figure 1",
  tableCaption: "Figure 2",
  rows: [
    { inputs: cells("x1xx"), outputs: out("00", ["A0", "A1"]), valid: 1 },
    { inputs: cells("x001"), outputs: out("01", ["A0", "A1"]), valid: 1 },
    { inputs: cells("x010"), outputs: out("10", ["A0", "A1"]), valid: 1 },
    { inputs: cells("x011"), outputs: out("11", ["A0", "A1"]), valid: 1 },
    { inputs: cells("x000"), outputs: out("00", ["A0", "A1"]), valid: 0 },
  ],
} satisfies EncoderDefinition);

/** Figure 4 / Figure 5 (8088): devices A..D (A = bit 3), mask 0111, outputs A2 A1 A0 V. */
export const FIXTURE_8088: EncoderDefinition = Object.freeze({
  id: "8088-fig4",
  cpu: "8088",
  devices: ["A", "B", "C", "D"],
  mask: [0, 1, 1, 1],
  outputs: ["A0", "A1", "A2"],
  tableOutputs: ["A2", "A1", "A0"],
  inputHeading: "Device",
  figureCaption: "Figure 4",
  tableCaption: "Figure 5",
  rows: [
    { label: "1", inputs: cells("10xx"), outputs: out("010", ["A2", "A1", "A0"]), valid: 1 },
    { label: "2", inputs: cells("x1xx"), outputs: out("101", ["A2", "A1", "A0"]), valid: 1 },
    { label: "3", inputs: cells("00x1"), outputs: out("100", ["A2", "A1", "A0"]), valid: 1 },
    { label: "4", inputs: cells("0010"), outputs: out("011", ["A2", "A1", "A0"]), valid: 1 },
    { label: "5", inputs: cells("0000"), outputs: out("000", ["A2", "A1", "A0"]), valid: 0 },
    { label: "6", inputs: "others", outputs: out("000", ["A2", "A1", "A0"]), valid: 1 },
  ],
} satisfies EncoderDefinition);

export const ENCODER_FIXTURES: readonly EncoderDefinition[] = [FIXTURE_8086, FIXTURE_8088];
