/**
 * Pure persistence logic for a running exam: serialise, parse and validate the
 * stored session, and derive the remaining time from an absolute deadline.
 * No storage or Svelte access here; the pane owns I/O.
 */
import { isFigureSpec } from "@domain/figures/figure-spec";
import type { CalcField, CalcGrade, CalcQuestion, ContextBlock, FieldMatch } from "./calc-question";

export const EXAM_SESSION_KEY = "arch-study.exam-session";
export const EXAM_SESSION_VERSION = 1;

export interface StoredPaperItem {
  readonly label: string;
  readonly question: CalcQuestion;
  readonly answers: Readonly<Record<string, string>>;
}

export interface ExamSession {
  readonly scope: string;
  readonly count: number;
  /** Absolute deadline, epoch milliseconds. */
  readonly deadline: number;
  readonly items: readonly StoredPaperItem[];
}

export type ParsedExamSession =
  | { readonly status: "none" }
  | { readonly status: "ok"; readonly session: ExamSession; readonly remainingSeconds: number }
  | { readonly status: "expired"; readonly session: ExamSession }
  | { readonly status: "corrupt"; readonly reason: string };

export interface WrongAnswer {
  readonly label: string;
  readonly given: string;
  readonly expected: string;
}

export const BLANK_ANSWER = "(blank)";

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const isString = (v: unknown): v is string => typeof v === "string";
const isFiniteNumber = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
const isArrayOf = <T>(v: unknown, guard: (x: unknown) => x is T): v is T[] => Array.isArray(v) && v.every(guard);
const isStringArray = (v: unknown): v is string[] => isArrayOf(v, isString);
const isNumberArray = (v: unknown): v is number[] => isArrayOf(v, isFiniteNumber);

function isFieldMatch(v: unknown): v is FieldMatch {
  if (!isRecord(v)) return false;
  switch (v["kind"]) {
    case "hex":
    case "int":
      return isFiniteNumber(v["value"]);
    case "number":
      return isFiniteNumber(v["value"]) && isFiniteNumber(v["tolerance"]);
    case "choice":
      return isString(v["value"]) && isStringArray(v["options"]);
    case "intOrNone":
    case "hexOrNone":
      return v["value"] === null || isFiniteNumber(v["value"]);
    case "hexList":
      return isNumberArray(v["values"]);
    case "sequenceList":
      return isStringArray(v["values"]);
    default:
      return false;
  }
}

function isField(v: unknown): v is CalcField {
  return isRecord(v) && isString(v["key"]) && isString(v["label"]) && isString(v["display"]) && isFieldMatch(v["match"]);
}

function isBlock(v: unknown): v is ContextBlock {
  if (!isRecord(v)) return false;
  if (v["type"] === "text" || v["type"] === "code") return isStringArray(v["lines"]);
  if (v["type"] === "table") return isStringArray(v["head"]) && isArrayOf(v["rows"], isStringArray);
  if (v["type"] === "figure") return isFigureSpec(v["figure"]);
  return false;
}

function isQuestion(v: unknown): v is CalcQuestion {
  return (
    isRecord(v) &&
    isString(v["kind"]) &&
    isString(v["prompt"]) &&
    isArrayOf(v["blocks"], isBlock) &&
    isArrayOf(v["fields"], isField)
  );
}

function isAnswers(v: unknown): v is Record<string, string> {
  return isRecord(v) && Object.values(v).every(isString);
}

function isItem(v: unknown): v is StoredPaperItem {
  return isRecord(v) && isString(v["label"]) && isQuestion(v["question"]) && isAnswers(v["answers"]);
}

/** Serialises a running exam; the deadline must already be absolute epoch ms. */
export function serializeExamSession(session: ExamSession): string {
  return JSON.stringify({ version: EXAM_SESSION_VERSION, ...session });
}

/** Whole seconds left until the absolute deadline, never negative. */
export function remainingSecondsAt(deadline: number, now: number): number {
  return Math.max(0, Math.ceil((deadline - now) / 1000));
}

/** Validates stored text. `none` = nothing stored; corrupt/expired are explicit so the caller can surface them. */
export function parseExamSession(raw: string | null, now: number): ParsedExamSession {
  if (raw === null) return { status: "none" };
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return { status: "corrupt", reason: "stored exam is not valid JSON" };
  }
  if (!isRecord(data)) return { status: "corrupt", reason: "stored exam is not an object" };
  if (data["version"] !== EXAM_SESSION_VERSION) return { status: "corrupt", reason: `unsupported exam version ${String(data["version"])}` };
  const { scope, count, deadline, items } = data;
  if (!isString(scope)) return { status: "corrupt", reason: "scope is missing or not a string" };
  if (!isFiniteNumber(count) || !Number.isInteger(count) || count <= 0) return { status: "corrupt", reason: "count is invalid" };
  if (!isFiniteNumber(deadline)) return { status: "corrupt", reason: "deadline is missing or not a number" };
  if (!isArrayOf(items, isItem) || items.length === 0) return { status: "corrupt", reason: "paper items are missing or malformed" };
  const session: ExamSession = { scope, count, deadline, items };
  return deadline <= now ? { status: "expired", session } : { status: "ok", session, remainingSeconds: remainingSecondsAt(deadline, now) };
}

/** Wrong fields only, with the learner's answer and the expected value. Fields absent from the grade are treated as wrong. */
export function wrongAnswers(question: CalcQuestion, answers: Readonly<Record<string, string>>, grade: CalcGrade): WrongAnswer[] {
  return question.fields
    .filter((f) => grade.fields[f.key] !== true)
    .map((f) => {
      const given = (answers[f.key] ?? "").trim();
      return { label: f.label, given: given === "" ? BLANK_ANSWER : given, expected: f.display };
    });
}
