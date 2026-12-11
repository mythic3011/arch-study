/**
 * Game 7: interrupt vector lookup (modelled on Test 2A Q1). Fully generated
 * from the injected RandomSource. Pure; no display concerns.
 *
 * The encoder is one of the paper fixtures (8086 Figure 1/2 or 8088 Figure
 * 4/5), resolved by `resolveEncoder`: requests AND the mask register, then the
 * first matching truth-table row. Vector = the encoder outputs with A0 as bit
 * 0; each vector is 4 bytes, LSB first: IP (2 bytes) then CS (2 bytes).
 * Physical address = CS * 16 + IP.
 */
import { encoderTableFigure, interruptCircuitFigure, ivtDumpFigure, type FigureSpec } from "@domain/figures/figure-spec";
import {
  ENCODER_FIXTURES,
  allRequestCombinations,
  encoderVectors,
  resolveEncoder,
  type Bit,
  type EncoderDefinition,
} from "@domain/interrupts/encoder";
import { formatHex, type RandomSource } from "@domain/shared/numbers";

export const VECTOR_BYTES = 4;

export interface InterruptExpected {
  /** Encoder output bits by name (A0, A1, A2). */
  readonly outputs: Readonly<Record<string, Bit>>;
  readonly vector: number;
  readonly vectorAddress: number;
  readonly ip: number;
  readonly cs: number;
  readonly physical: number;
}

export interface InterruptQuestion {
  readonly encoder: EncoderDefinition;
  /** Memory from address 0 upward: every vector the encoder can produce. */
  readonly memory: readonly number[];
  /** Raw requests, same order as `encoder.devices` (before the mask). */
  readonly requests: readonly boolean[];
  readonly expected: InterruptExpected;
  readonly prompt: string;
  /** Circuit figure, truth table and memory dump, in display order. */
  readonly figures: readonly FigureSpec[];
}

export interface InterruptFieldSpec {
  readonly key: string;
  readonly label: string;
}

const HEX_FIELDS = ["vectorAddress", "ip", "cs", "physical"] as const;
type HexField = (typeof HEX_FIELDS)[number];
const HEX_LABELS: Readonly<Record<HexField, string>> = {
  vectorAddress: "Vector address (hex)",
  ip: "IP (hex)",
  cs: "CS (hex)",
  physical: "Physical address (hex)",
};

const outputKey = (name: string): string => name.toLowerCase();

/** Answer fields: one per encoder output (table order), then the address chain. */
export function interruptFields(encoder: EncoderDefinition): readonly InterruptFieldSpec[] {
  return [
    ...encoder.tableOutputs.map((name) => ({ key: outputKey(name), label: `${name} (0 or 1)` })),
    ...HEX_FIELDS.map((key) => ({ key, label: HEX_LABELS[key] })),
  ];
}

function memoryByte(memory: readonly number[], address: number): number {
  const value = memory[address];
  if (value === undefined) throw new Error(`Vector byte ${formatHex(address, 4)}H is outside the memory dump`);
  return value;
}

/** Builds a question for one encoder: a random request set that raises V = 1. */
export function createInterruptQuestionFor(random: RandomSource, encoder: EncoderDefinition): InterruptQuestion {
  const candidates = allRequestCombinations(encoder).filter((requests) => resolveEncoder(encoder, requests).valid);
  if (candidates.length === 0) throw new Error(`Encoder ${encoder.id} never raises an interrupt`);
  const requests = candidates[random.int(0, candidates.length - 1)]!;
  const result = resolveEncoder(encoder, requests);
  if (result.vector === null || result.outputs === null) throw new Error("Generated requests did not raise an interrupt");

  const maxVector = Math.max(...encoderVectors(encoder));
  const memory = Array.from({ length: (maxVector + 1) * VECTOR_BYTES }, () => random.int(0x10, 0xef));
  const vectorAddress = result.vector * VECTOR_BYTES;
  const byte = (offset: number): number => memoryByte(memory, vectorAddress + offset);
  const ip = byte(0) | (byte(1) << 8);
  const cs = byte(2) | (byte(3) << 8);
  const raised = encoder.devices.filter((_, i) => requests[i]).join(", ");
  return {
    encoder,
    memory,
    requests,
    expected: { outputs: result.outputs, vector: result.vector, vectorAddress, ip, cs, physical: cs * 16 + ip },
    prompt:
      `The ${encoder.cpu} interrupt circuit is shown in ${encoder.figureCaption} and the priority encoder truth table in ${encoder.tableCaption}. ` +
      `Memory from address 0000H is shown (LSB first, hexadecimal). Interrupt requests raised: ${raised}; the other devices are not requesting. ` +
      `Find the encoder outputs and the starting address of the interrupt service routine.`,
    figures: [
      interruptCircuitFigure(encoder),
      encoderTableFigure(encoder),
      ivtDumpFigure(memory, "Memory from address 0000H (hexadecimal)"),
    ],
  };
}

/** Picks a paper encoder fixture at random, then a request set. */
export function createInterruptQuestion(random: RandomSource, fixtures: readonly EncoderDefinition[] = ENCODER_FIXTURES): InterruptQuestion {
  const encoder = fixtures[random.int(0, fixtures.length - 1)];
  if (encoder === undefined) throw new Error("No encoder fixtures to choose from");
  return createInterruptQuestionFor(random, encoder);
}

/** Parses "1F100", "1F100H" or "0x1f100"; null when blank or not hexadecimal. */
export function parseHex(text: string): number | null {
  const cleaned = text.trim().replace(/^0x/i, "").replace(/h$/i, "");
  if (!/^[0-9a-f]+$/i.test(cleaned)) return null;
  return Number.parseInt(cleaned, 16);
}

/** Learner answers keyed by `interruptFields(...).key`. */
export type InterruptAnswer = Readonly<Record<string, string>>;

export interface InterruptGrade {
  readonly fields: Readonly<Record<string, boolean>>;
  readonly correctCount: number;
  readonly total: number;
}

function expectedOutput(question: InterruptQuestion, key: string): Bit {
  const name = question.encoder.tableOutputs.find((n) => outputKey(n) === key);
  const value = name === undefined ? undefined : question.expected.outputs[name];
  if (value === undefined) throw new Error(`Unknown interrupt answer field ${key}`);
  return value;
}

const isHexField = (key: string): key is HexField => (HEX_FIELDS as readonly string[]).includes(key);

/** The correct answer for one field, as shown after submit. */
export function expectedDisplay(question: InterruptQuestion, key: string): string {
  if (isHexField(key)) return `${question.expected[key].toString(16).toUpperCase()}H`;
  return String(expectedOutput(question, key));
}

export function gradeInterruptAnswer(question: InterruptQuestion, answer: InterruptAnswer): InterruptGrade {
  const bit = (text: string): number | null => (/^[01]$/.test(text.trim()) ? Number(text.trim()) : null);
  const fields = Object.fromEntries(
    interruptFields(question.encoder).map(({ key }) => {
      const given = answer[key] ?? "";
      const ok = isHexField(key) ? parseHex(given) === question.expected[key] : bit(given) === expectedOutput(question, key);
      return [key, ok];
    }),
  );
  const values = Object.values(fields);
  return { fields, correctCount: values.filter(Boolean).length, total: values.length };
}
