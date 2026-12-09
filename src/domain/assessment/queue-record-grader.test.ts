import { describe, expect, it } from "vitest";
import { simulateStates, toQueueRecords } from "@domain/scheduling/state-simulator";
import { gradeQueueRecords, parseQueueInput } from "./queue-record-grader";

const expected = [
  { t: 0, queue: ["P1"] },
  { t: 4, queue: ["P2", "P4"] },
  { t: 5.3, queue: ["P4", "P1"] },
  { t: 15, queue: [] },
];

describe("parseQueueInput", () => {
  it("accepts comma or space separated, case-insensitive, trimmed", () => {
    expect(parseQueueInput("P1, P3, P4")).toEqual(["P1", "P3", "P4"]);
    expect(parseQueueInput("  p1 p3   p4 ")).toEqual(["P1", "P3", "P4"]);
    expect(parseQueueInput("p1-t1,P2-T2 ,  p3-t1")).toEqual(["P1-T1", "P2-T2", "P3-T1"]);
  });

  it("treats Nil as the explicit empty queue and blank as unanswered", () => {
    expect(parseQueueInput(" nil ")).toEqual([]);
    expect(parseQueueInput("")).toBeNull();
    expect(parseQueueInput("   ")).toBeNull();
  });

  it("splits full-width punctuation and ignores spaces around hyphens", () => {
    expect(parseQueueInput("P1\uFF0CP2\u3001P3")).toEqual(["P1", "P2", "P3"]);
    expect(parseQueueInput("P1 - T1, p2 \u2013 t1")).toEqual(["P1-T1", "P2-T1"]);
  });
});

describe("gradeQueueRecords", () => {
  it("matches rows by T in any order, tolerant of 4 vs 4.0", () => {
    const grade = gradeQueueRecords(expected, [
      { t: 15, queue: [] },
      { t: 4.0, queue: ["P2", "P4"] },
      { t: 0, queue: ["p1"] },
      { t: 5.3, queue: ["P4", "P1"] },
    ]);
    expect(grade.results.map((result) => result.status)).toEqual(["correct", "correct", "correct", "correct"]);
    expect(grade.results.map((result) => result.rowIndex)).toEqual([2, 1, 3, 0]);
    expect(grade.extras).toEqual([]);
    expect(grade.correctCount).toBe(4);
    expect(grade.expectedCount).toBe(4);
  });

  it("reports wrong order, wrong members and missing per expected T", () => {
    const grade = gradeQueueRecords(expected, [
      { t: 0, queue: ["P1"] },
      { t: 4, queue: ["P4", "P2"] },
      { t: 5.3, queue: ["P4"] },
    ]);
    expect(grade.results).toEqual([
      { t: 0, status: "correct", expected: ["P1"], answered: ["P1"], rowIndex: 0, required: true },
      { t: 4, status: "wrong-order", expected: ["P2", "P4"], answered: ["P4", "P2"], rowIndex: 1, required: true },
      { t: 5.3, status: "wrong-members", expected: ["P4", "P1"], answered: ["P4"], rowIndex: 2, required: true },
      { t: 15, status: "missing", expected: [], answered: null, rowIndex: null, required: true },
    ]);
    expect(grade.correctCount).toBe(1);
  });

  it("lists blank, invalid, unexpected and duplicate rows separately; grades the first duplicate", () => {
    const grade = gradeQueueRecords(expected, [
      { t: null, queue: [] },
      { t: null, queue: ["P1"] },
      { t: Number.NaN, queue: ["P1"] },
      { t: -1, queue: ["P1"] },
      { t: 4.001, queue: ["P2", "P4"] },
      { t: 7, queue: ["P3"] },
      { t: 4, queue: ["P4", "P2"] },
      { t: 4.0, queue: ["P2", "P4"] },
    ]);
    expect(grade.extras.map((extra) => [extra.rowIndex, extra.reason])).toEqual([
      [1, "blank-t"],
      [2, "invalid-t"],
      [3, "invalid-t"],
      [4, "invalid-t"],
      [5, "unexpected-t"],
      [7, "duplicate-t"],
    ]);
    const atFour = grade.results.find((result) => result.t === 4);
    expect(atFour?.status).toBe("wrong-order");
    expect(atFour?.rowIndex).toBe(6);
  });

  it("grades against simulator output", () => {
    const records = toQueueRecords(
      simulateStates(
        [
          { id: "P1", processId: "P1", service: 2, arrival: 0 },
          { id: "P2", processId: "P2", service: 1, arrival: 0.5 },
        ],
        { level: "process", syscallDuration: 1, quantum: { kind: "fixed", units: 1 }, dispatch: { kind: "fifo" } },
      ).snapshots,
    );
    const grade = gradeQueueRecords(records, [
      { t: 0, queue: parseQueueInput("P1") },
      { t: 1, queue: parseQueueInput("p2, p1") },
      { t: 2, queue: parseQueueInput("P1") },
      { t: 3, queue: parseQueueInput("Nil") },
    ]);
    expect(grade.correctCount).toBe(4);
  });

  it("does not score a blank queue as Nil, but an explicit Nil is correct", () => {
    const blank = gradeQueueRecords(expected, [{ t: 15, queue: parseQueueInput("") }]);
    const last = blank.results.find((result) => result.t === 15);
    expect(last?.status).toBe("missing");
    expect(last?.answered).toBeNull();
    expect(last?.rowIndex).toBe(0);
    expect(blank.extras).toEqual([]);
    const nil = gradeQueueRecords(expected, [{ t: 15, queue: parseQueueInput("Nil") }]);
    expect(nil.results.find((result) => result.t === 15)?.status).toBe("correct");
  });

  it("counts only required instants; optional ones are reported but never penalized", () => {
    const rows = [
      { t: 0, queue: ["P1"] },
      { t: 4, queue: ["P9"] }, // optional and wrong
    ];
    const grade = gradeQueueRecords(expected, rows, { requiredTs: [0, 15] });
    expect(grade.expectedCount).toBe(2);
    expect(grade.correctCount).toBe(1); // T=15 required and missing
    expect(grade.results.map((r) => [r.t, r.required])).toEqual([[0, true], [4, false], [5.3, false], [15, true]]);
    expect(grade.results.find((r) => r.t === 4)?.status).toBe("wrong-members");
    expect(grade.extras).toEqual([]);
  });

  it("rejects a required T that is not an expected instant", () => {
    expect(() => gradeQueueRecords(expected, [], { requiredTs: [99] })).toThrow(/not an expected instant/);
  });

  it("rejects expected records with a repeated T", () => {
    expect(() => gradeQueueRecords([{ t: 1, queue: [] }, { t: 1.0, queue: [] }], [])).toThrow(/twice/);
  });
});
