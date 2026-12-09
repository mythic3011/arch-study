/**
 * Grades a student's ready-queue records ("T = x, Q = ...") against the
 * simulator's expected snapshots. Pure; no display concerns.
 *
 * The student is not told the instants. They submit a free list of rows in
 * any order, possibly with blank, duplicate or invalid T values. Rows are
 * matched to expected records by numeric T on the tick grid (4 and 4.0 match).
 * Queue order is compared exactly; any free-text note is not graded.
 *
 * A row whose queue is null was left blank (not answered); it is graded
 * "missing". An explicit empty list [] means the student wrote Nil.
 *
 * Required instants: official solutions print only some of the simulator's
 * snapshot instants. With options.requiredTs only those instants count toward
 * correctCount/expectedCount; the other expected instants are optional: still
 * graded and reported (required: false) but never penalized when missing/wrong.
 *
 * Duplicate T policy: the first row for a T (in submission order) is graded;
 * later rows for the same T are reported as extras with reason "duplicate-t".
 */
import { isTickAligned, toTicks } from "@domain/scheduling/ticks";
import type { QueueRecord } from "@domain/scheduling/state-simulator";

export interface StudentQueueRow {
  readonly t: number | null;
  /** null = the queue was left blank; [] = the student explicitly wrote Nil. */
  readonly queue: readonly string[] | null;
}

/** "wrong-order" and "wrong-members" are both a wrong queue; they only differ in feedback. */
export type QueueRecordStatus = "correct" | "wrong-order" | "wrong-members" | "missing";

export interface ExpectedQueueResult {
  readonly t: number;
  readonly status: QueueRecordStatus;
  readonly expected: readonly string[];
  /** The graded student queue, or null when missing or left blank. */
  readonly answered: readonly string[] | null;
  /** Index into the submitted rows, or null when no row used this T. A blank-queue row keeps its index. */
  readonly rowIndex: number | null;
  /** false = optional instant: reported for feedback but not counted in the score. */
  readonly required: boolean;
}

export interface GradeOptions {
  /** T instants that count toward the score. Omitted = every expected instant is required. */
  readonly requiredTs?: readonly number[];
}

export type ExtraRowReason = "blank-t" | "invalid-t" | "unexpected-t" | "duplicate-t";

export interface ExtraQueueRow {
  readonly rowIndex: number;
  readonly t: number | null;
  readonly queue: readonly string[] | null;
  readonly reason: ExtraRowReason;
}

export interface QueueRecordGrade {
  readonly results: readonly ExpectedQueueResult[];
  readonly extras: readonly ExtraQueueRow[];
  readonly correctCount: number;
  readonly expectedCount: number;
}

export function gradeQueueRecords(
  expected: readonly QueueRecord[],
  rows: readonly StudentQueueRow[],
  options: GradeOptions = {},
): QueueRecordGrade {
  const expectedByTick = new Map<number, QueueRecord>();
  for (const record of expected) {
    const tick = toTicks(record.t);
    if (expectedByTick.has(tick)) throw new Error(`Expected queue records contain T = ${record.t} twice`);
    expectedByTick.set(tick, record);
  }

  let requiredTicks: ReadonlySet<number> | null = null;
  if (options.requiredTs !== undefined) {
    const ticks = new Set<number>();
    for (const t of options.requiredTs) {
      const tick = toTicks(t);
      if (!expectedByTick.has(tick)) throw new Error(`Required T = ${t} is not an expected instant`);
      ticks.add(tick);
    }
    requiredTicks = ticks;
  }
  const isRequired = (tick: number): boolean => requiredTicks === null || requiredTicks.has(tick);

  const graded = new Map<number, number>();
  const extras: ExtraQueueRow[] = [];
  rows.forEach((row, rowIndex) => {
    if (row.t === null && (row.queue === null || row.queue.length === 0)) return; // an untouched blank row
    const extra = (reason: ExtraRowReason) => extras.push({ rowIndex, t: row.t, queue: row.queue, reason });
    if (row.t === null) return extra("blank-t");
    if (row.t < 0 || !isTickAligned(row.t)) return extra("invalid-t");
    const tick = toTicks(row.t);
    if (!expectedByTick.has(tick)) return extra("unexpected-t");
    if (graded.has(tick)) return extra("duplicate-t");
    graded.set(tick, rowIndex);
  });

  const results = [...expectedByTick.entries()]
    .sort(([a], [b]) => a - b)
    .map(([tick, record]): ExpectedQueueResult => {
      const rowIndex = graded.get(tick);
      const row = rowIndex === undefined ? undefined : rows[rowIndex];
      const required = isRequired(tick);
      if (rowIndex === undefined || row === undefined) {
        return { t: record.t, status: "missing", expected: record.queue, answered: null, rowIndex: null, required };
      }
      if (row.queue === null) {
        return { t: record.t, status: "missing", expected: record.queue, answered: null, rowIndex, required };
      }
      return {
        t: record.t,
        status: compareQueues(record.queue, row.queue),
        expected: record.queue,
        answered: row.queue,
        rowIndex,
        required,
      };
    });
  const scored = results.filter((result) => result.required);

  return {
    results,
    extras,
    correctCount: scored.filter((result) => result.status === "correct").length,
    expectedCount: scored.length,
  };
}

function compareQueues(expected: readonly string[], answered: readonly string[]): QueueRecordStatus {
  const want = expected.map(normalizeEntity);
  const got = answered.map(normalizeEntity);
  if (want.length === got.length && want.every((entity, index) => entity === got[index])) return "correct";
  const sorted = (list: string[]) => [...list].sort().join(" ");
  return sorted(want) === sorted(got) ? "wrong-order" : "wrong-members";
}

function normalizeEntity(entity: string): string {
  return entity.trim().toUpperCase();
}

/**
 * Parses a typed queue: "P1, P3, P4", "p1 p3 p4" or "P1-T1,P2-T2".
 * Separators: whitespace, ASCII or full-width commas, enumeration commas and
 * semicolons. Spaces around a hyphen are ignored ("P1 - T1" is "P1-T1").
 * Trimmed and upper-cased. "Nil" alone is the explicit empty queue [];
 * blank input is null (left unanswered), which is not the same as Nil.
 */
export function parseQueueInput(text: string): string[] | null {
  const tokens = text
    .replace(/\s*[-\u2010-\u2015]\s*/g, "-")
    .split(/[\s,\uFF0C\u3001;\uFF1B]+/)
    .map(normalizeEntity)
    .filter((token) => token !== "");
  if (tokens.length === 0) return null;
  if (tokens.length === 1 && tokens[0] === "NIL") return [];
  return tokens;
}
