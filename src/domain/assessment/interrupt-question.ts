/**
 * Game 7: interrupt vector lookup (modelled on Test 2A Q1). Fully generated
 * from the injected RandomSource. Pure; no display concerns.
 *
 * Priority encoder (Table 1): rows are matched on D2..D0 (D3 is "X" in every
 * row and is always 0 here). Vector index = A1A0 read as a binary number with
 * A0 as the LSB; each vector is 4 bytes, LSB first: IP (2 bytes) then CS
 * (2 bytes). Physical address = CS * 16 + IP.
 */
import type { RandomSource } from "@domain/shared/numbers";

export interface EncoderRow {
  /** Required value of D2, D1, D0; null = don't care. */
  readonly input: readonly [boolean | null, boolean | null, boolean | null];
  readonly a0: 0 | 1;
  readonly a1: 0 | 1;
  readonly valid: boolean;
}

/** Table 1 of Test 2A; the first matching row wins. */
export const ENCODER_TABLE: readonly EncoderRow[] = [
  { input: [true, null, null], a0: 0, a1: 0, valid: true },
  { input: [false, false, false], a0: 0, a1: 0, valid: false },
  { input: [false, false, true], a0: 1, a1: 0, valid: true },
  { input: [false, true, false], a0: 0, a1: 0, valid: true },
  { input: [false, true, true], a0: 0, a1: 1, valid: true },
];

export const VECTOR_BYTES = 4;

export interface InterruptLines {
  readonly d2: boolean;
  readonly d1: boolean;
  readonly d0: boolean;
}

export interface InterruptExpected {
  readonly a0: number;
  readonly a1: number;
  readonly vectorAddress: number;
  readonly ip: number;
  readonly cs: number;
  readonly physical: number;
}

export interface InterruptQuestion {
  /** The first 16 bytes of memory (address 0 upward). */
  readonly memory: readonly number[];
  readonly lines: InterruptLines;
  readonly expected: InterruptExpected;
  readonly prompt: string;
}

export function encode(lines: InterruptLines): EncoderRow {
  const row = ENCODER_TABLE.find((r) => {
    const [d2, d1, d0] = r.input;
    return (d2 === null || d2 === lines.d2) && (d1 === null || d1 === lines.d1) && (d0 === null || d0 === lines.d0);
  });
  if (row === undefined) throw new Error("Encoder table has no row for the given lines");
  return row;
}

export function createInterruptQuestion(random: RandomSource): InterruptQuestion {
  const memory = Array.from({ length: 16 }, () => random.int(0x10, 0xef));
  const mask = random.int(1, 7); // at least one line raised
  const lines: InterruptLines = { d2: (mask & 4) !== 0, d1: (mask & 2) !== 0, d0: (mask & 1) !== 0 };
  const row = encode(lines);
  if (!row.valid) throw new Error("Generated lines did not raise an interrupt");
  const vectorAddress = (row.a1 * 2 + row.a0) * VECTOR_BYTES;
  const byte = (offset: number): number => {
    const value = memory[vectorAddress + offset];
    if (value === undefined) throw new Error(`Vector byte ${vectorAddress + offset} is outside the memory dump`);
    return value;
  };
  const ip = byte(0) | (byte(1) << 8);
  const cs = byte(2) | (byte(3) << 8);
  const raised = [lines.d2 ? "D2" : null, lines.d1 ? "D1" : null, lines.d0 ? "D0" : null].filter((x) => x !== null).join(", ");
  return {
    memory,
    lines,
    expected: { a0: row.a0, a1: row.a1, vectorAddress, ip, cs, physical: cs * 16 + ip },
    prompt: `The first 16 bytes of memory are shown (LSB first, hexadecimal). Using Table 1 and Fig. 1, find the starting address of the interrupt service routine. Interrupt lines raised: ${raised}. D3 is not raised.`,
  };
}

/** Parses "1F100", "1F100H" or "0x1f100"; null when blank or not hexadecimal. */
export function parseHex(text: string): number | null {
  const cleaned = text.trim().replace(/^0x/i, "").replace(/h$/i, "");
  if (!/^[0-9a-f]+$/i.test(cleaned)) return null;
  return Number.parseInt(cleaned, 16);
}

export interface InterruptAnswer {
  readonly a0: string;
  readonly a1: string;
  readonly vectorAddress: string;
  readonly ip: string;
  readonly cs: string;
  readonly physical: string;
}

export type InterruptField = keyof InterruptAnswer;

export interface InterruptGrade {
  readonly fields: Readonly<Record<InterruptField, boolean>>;
  readonly correctCount: number;
  readonly total: number;
}

export function gradeInterruptAnswer(question: InterruptQuestion, answer: InterruptAnswer): InterruptGrade {
  const e = question.expected;
  const bit = (text: string): number | null => (/^[01]$/.test(text.trim()) ? Number(text.trim()) : null);
  const fields: Record<InterruptField, boolean> = {
    a0: bit(answer.a0) === e.a0,
    a1: bit(answer.a1) === e.a1,
    vectorAddress: parseHex(answer.vectorAddress) === e.vectorAddress,
    ip: parseHex(answer.ip) === e.ip,
    cs: parseHex(answer.cs) === e.cs,
    physical: parseHex(answer.physical) === e.physical,
  };
  const values = Object.values(fields);
  return { fields, correctCount: values.filter(Boolean).length, total: values.length };
}
