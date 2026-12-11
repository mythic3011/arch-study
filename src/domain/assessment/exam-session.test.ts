import { describe, expect, it } from "vitest";
import { descriptorLayoutFigure, encoderTableFigure, memoryDumpFigure } from "@domain/figures/figure-spec";
import { FIXTURE_8088 } from "@domain/interrupts/encoder";
import { PAPER_PAGING_DUMP } from "@domain/x86-descriptors/memory-dump";
import type { CalcQuestion } from "./calc-question";
import { BLANK_ANSWER, parseExamSession, remainingSecondsAt, serializeExamSession, wrongAnswers, type ExamSession } from "./exam-session";

const question: CalcQuestion = {
  kind: "demo",
  prompt: "p",
  blocks: [
    { type: "text", lines: ["a"] },
    { type: "table", head: ["h"], rows: [["r"]] },
  ],
  fields: [
    { key: "x", label: "X", match: { kind: "hex", value: 256 }, display: "100H" },
    { key: "y", label: "Y", match: { kind: "intOrNone", value: null }, display: "none" },
  ],
};
const session: ExamSession = { scope: "both", count: 1, deadline: 1_000_000, items: [{ label: "Demo", question, answers: { x: "100" } }] };

describe("exam session", () => {
  it("round-trips questions, answers and deadline", () => {
    const parsed = parseExamSession(serializeExamSession(session), 0);
    expect(parsed).toEqual({ status: "ok", session, remainingSeconds: 1000 });
  });

  it("computes remaining seconds from the absolute deadline at a later now", () => {
    const raw = serializeExamSession(session);
    const later = parseExamSession(raw, 400_000);
    expect(later.status === "ok" && later.remainingSeconds).toBe(600);
    expect(remainingSecondsAt(1_000_000, 999_001)).toBe(1);
    expect(remainingSecondsAt(1_000_000, 2_000_000)).toBe(0);
  });

  it("reports nothing stored", () => {
    expect(parseExamSession(null, 0)).toEqual({ status: "none" });
  });

  it("rejects corrupt JSON and wrong shapes", () => {
    expect(parseExamSession("{nope", 0).status).toBe("corrupt");
    expect(parseExamSession("[]", 0).status).toBe("corrupt");
    expect(parseExamSession(JSON.stringify({ version: 99 }), 0).status).toBe("corrupt");
    const bad = JSON.parse(serializeExamSession(session));
    bad.items[0].question.fields[0].match = { kind: "hex", value: "256" };
    expect(parseExamSession(JSON.stringify(bad), 0).status).toBe("corrupt");
    const badDeadline = { ...JSON.parse(serializeExamSession(session)), deadline: "soon" };
    expect(parseExamSession(JSON.stringify(badDeadline), 0).status).toBe("corrupt");
    const badAnswers = JSON.parse(serializeExamSession(session));
    badAnswers.items[0].answers = { x: 1 };
    expect(parseExamSession(JSON.stringify(badAnswers), 0).status).toBe("corrupt");
  });

  it("flags an expired deadline explicitly and keeps the session", () => {
    const parsed = parseExamSession(serializeExamSession(session), 1_000_000);
    expect(parsed).toEqual({ status: "expired", session });
  });

  it("lists wrong answers with given and expected values", () => {
    const grade = { fields: { x: false, y: true }, correctCount: 1, total: 2 };
    expect(wrongAnswers(question, { x: " 99 " }, grade)).toEqual([{ label: "X", given: "99", expected: "100H" }]);
    expect(wrongAnswers(question, {}, { fields: {}, correctCount: 0, total: 2 }).map((w) => w.given)).toEqual([BLANK_ANSWER, BLANK_ANSWER]);
  });
});

describe("exam session with figure blocks", () => {
  it("round-trips a question carrying figures and rejects a malformed figure", () => {
    const withFigures: CalcQuestion = {
      ...question,
      blocks: [
        { type: "figure", figure: descriptorLayoutFigure() },
        { type: "figure", figure: memoryDumpFigure(PAPER_PAGING_DUMP) },
        { type: "figure", figure: encoderTableFigure(FIXTURE_8088) },
      ],
    };
    const stored: ExamSession = { ...session, items: [{ label: "Fig", question: withFigures, answers: {} }] };
    expect(parseExamSession(serializeExamSession(stored), 0)).toEqual({ status: "ok", session: stored, remainingSeconds: 1000 });
    const broken = serializeExamSession(stored).replace('"kind":"descriptor-layout"', '"kind":"photo"');
    expect(parseExamSession(broken, 0).status).toBe("corrupt");
  });
});
