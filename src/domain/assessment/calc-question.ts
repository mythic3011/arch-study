/**
 * Shared shape for the Test 1 "calculation" questions: a prompt, some context
 * blocks to show, and a list of typed answer fields. Pure; no display concerns.
 */
import type { FigureSpec } from "@domain/figures/figure-spec";

export type ContextBlock =
  | { readonly type: "text"; readonly lines: readonly string[] }
  | { readonly type: "code"; readonly lines: readonly string[] }
  | { readonly type: "table"; readonly head: readonly string[]; readonly rows: readonly (readonly string[])[] }
  | { readonly type: "figure"; readonly figure: FigureSpec };

export type FieldMatch =
  | { readonly kind: "hex"; readonly value: number }
  | { readonly kind: "int"; readonly value: number }
  | { readonly kind: "number"; readonly value: number; readonly tolerance: number }
  | { readonly kind: "choice"; readonly value: string; readonly options: readonly string[] }
  /** A hex value, or null = the answer is "none" (blank, "-" or "none"). */
  /** An integer, or null = the answer is "none" ("-", "none" or "nil"; blank is unanswered, not none). */
  | { readonly kind: "intOrNone"; readonly value: number | null }
  | { readonly kind: "hexOrNone"; readonly value: number | null }
  /** A list of hex values, any order, separated by commas, spaces or semicolons. */
  | { readonly kind: "hexList"; readonly values: readonly number[] }
  /** Every safe sequence as "P1,P3,P2" strings; an empty list is answered "none". */
  | { readonly kind: "sequenceList"; readonly values: readonly string[] };

export interface CalcField {
  readonly key: string;
  readonly label: string;
  readonly match: FieldMatch;
  /** The correct answer as shown after submit. */
  readonly display: string;
}

export interface CalcQuestion {
  readonly kind: string;
  readonly prompt: string;
  readonly blocks: readonly ContextBlock[];
  readonly fields: readonly CalcField[];
}

export interface CalcGrade {
  readonly fields: Readonly<Record<string, boolean>>;
  readonly correctCount: number;
  readonly total: number;
}

/** Parses "1F100", "1F100H" or "0x1f100"; null when blank or not hexadecimal. */
export function parseHex(text: string): number | null {
  const cleaned = text.trim().replace(/^0x/i, "").replace(/h$/i, "");
  if (!/^[0-9a-f]+$/i.test(cleaned)) return null;
  return Number.parseInt(cleaned, 16);
}

/** Parses a decimal; a trailing ns is ignored and a trailing % divides by 100 so "84%" equals 0.84. Null when invalid. */
export function parseDecimal(text: string): number | null {
  const trimmed = text.trim().replace(/\s*ns$/i, "");
  const percent = trimmed.endsWith("%");
  const body = percent ? trimmed.slice(0, -1).trim() : trimmed;
  if (!/^[+-]?(\d+\.?\d*|\.\d+)$/.test(body)) return null;
  const value = Number(body);
  return percent ? value / 100 : value;
}

/** Parses "1F, 20 21" into hex values; null when any item is not hexadecimal or the list is empty. */
export function parseHexList(text: string): number[] | null {
  const items = text.split(/[\s,;]+/).filter((item) => item !== "");
  if (items.length === 0) return null;
  const values = items.map(parseHex);
  return values.some((v) => v === null) ? null : (values as number[]);
}

/** Parses "P1 P3 P2; P3, P1, P2" or "P1->P3->P2 | none" into normalized "P1,P3,P2" sequences; "none" or "-" alone is the empty list; blank is null. */
export function parseSequenceList(text: string): string[] | null {
  if (text.trim() === "") return null;
  if (/^\s*(-|none|nil)\s*$/i.test(text)) return [];
  const sequences = text
    .split(/[;|\n]+/)
    .map((part) => part.split(/[\s,>\u2192-]+/).map((p) => p.trim().toUpperCase()).filter((p) => p !== ""))
    .filter((parts) => parts.length > 0)
    .map((parts) => parts.join(","));
  return sequences.length === 0 ? null : sequences;
}

export function fieldCorrect(match: FieldMatch, text: string): boolean {
  switch (match.kind) {
    case "hex":
      return parseHex(text) === match.value;
    case "int":
      return /^\s*\d+\s*$/.test(text) && Number(text) === match.value;
    case "number": {
      const value = parseDecimal(text);
      return value !== null && Math.abs(value - match.value) <= match.tolerance;
    }
    case "choice":
      return text === match.value;
    case "intOrNone": {
      if (match.value === null) return /^\s*(-|none|nil)\s*$/i.test(text);
      return /^\s*\d+\s*$/.test(text) && Number(text) === match.value;
    }
    case "hexList": {
      const got = parseHexList(text);
      if (got === null) return false;
      const gotSet = new Set(got);
      return gotSet.size === got.length && gotSet.size === match.values.length && match.values.every((v) => gotSet.has(v));
    }
    case "sequenceList": {
      const got = parseSequenceList(text);
      if (got === null) return false;
      const gotSet = new Set(got);
      return gotSet.size === got.length && gotSet.size === match.values.length && match.values.every((v) => gotSet.has(v));
    }
    case "hexOrNone": {
      if (match.value === null) return /^\s*(-|none|miss)\s*$/i.test(text);
      return parseHex(text) === match.value;
    }
  }
}

export function gradeCalc(question: CalcQuestion, answers: Readonly<Record<string, string>>): CalcGrade {
  const fields: Record<string, boolean> = {};
  for (const field of question.fields) fields[field.key] = fieldCorrect(field.match, answers[field.key] ?? "");
  const values = Object.values(fields);
  return { fields, correctCount: values.filter(Boolean).length, total: values.length };
}

export const hexOf = (n: number, width = 1): string => n.toString(16).toUpperCase().padStart(width, "0");
