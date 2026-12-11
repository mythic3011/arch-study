/**
 * Server-side render tests for the figure components: each figure is drawn
 * from its data (change the data, the markup changes), and every generated
 * question that mentions a figure renders that figure next to its prompt.
 */
import { describe, expect, it } from "vitest";
import { render } from "svelte/server";
import { RandomSource } from "@domain/shared/numbers";
import { TEST1_KINDS } from "@domain/assessment/test1-questions";
import { TEST2_KINDS } from "@domain/assessment/test2-questions";
import { createInterruptQuestion } from "@domain/assessment/interrupt-question";
import { createInterruptQuiz } from "@domain/assessment/interrupts";
import { FIXTURE_8086, FIXTURE_8088 } from "@domain/interrupts/encoder";
import {
  DESCRIPTOR_FIGURE_CAPTION,
  descriptorLayoutFigure,
  encoderTableFigure,
  interruptCircuitFigure,
  ivtDumpFigure,
  memoryDumpFigure,
  type FigureSpec,
} from "@domain/figures/figure-spec";
import { HEX_REMARK, PAPER_PAGING_DUMP, type MemoryDump } from "@domain/x86-descriptors/memory-dump";
import { ivtPresets } from "@lib/registries/interrupts";
import CalcQuestionView from "@lib/ui/CalcQuestionView.svelte";
import FigureView from "./FigureView.svelte";
import MemoryDumpFigure from "./MemoryDumpFigure.svelte";

function seeded(seed: number): RandomSource {
  let state = seed;
  for (let i = 0; i < 8; i += 1) state = (state * 1664525 + 1013904223) % 4294967296;
  return new RandomSource(() => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  });
}

const html = (figure: FigureSpec): string => render(FigureView, { props: { figure } }).body;
const count = (body: string, needle: string): number => body.split(needle).length - 1;

describe("figure components render their data", () => {
  it("descriptor Fig. 1 shows the 80286 and 80386 layouts with every field", () => {
    const body = html(descriptorLayoutFigure());
    expect(count(body, 'data-figure="descriptor-layout"')).toBe(1);
    expect(body).toContain('data-layout="80286"');
    expect(body).toContain('data-layout="80386/80486/Pentium/Pentium Pro"');
    expect(body).toContain(DESCRIPTOR_FIGURE_CAPTION);
    for (const label of ["Access rights", "Base (B23–B16)", "Base (B15–B0)", "Limit (L15–L0)", "Base (B31–B24)", "Limit (L19–L16)", "AV"]) {
      expect(body, label).toContain(label);
    }
  });

  it("descriptor figure follows a changed layout", () => {
    const figure = descriptorLayoutFigure();
    if (figure.kind !== "descriptor-layout") throw new Error("wrong kind");
    const renamed = { ...figure, caption: "Fig. 9", layouts: [{ ...figure.layouts[0]!, title: "Changed" }] };
    const body = html(renamed);
    expect(body).toContain("Fig. 9");
    expect(body).toContain('data-layout="Changed"');
    expect(body).not.toContain("80386");
  });

  it("paging memory dump shows the paper rows, blanks and the hexadecimal remark", () => {
    const body = html(memoryDumpFigure(PAPER_PAGING_DUMP));
    expect(body).toContain(HEX_REMARK);
    expect(body).toContain("Remark: All values are in hexadecimal.");
    expect(body).toContain("Memory address");
    expect(body).toContain("Memory content");
    expect(body).toContain('data-row="00003328"');
    expect(body).toContain("00112003");
    expect(count(body, 'data-row="gap"')).toBe(3);
    expect(body).toMatch(/data-row="0000200C"[^>]*>\s*<td[^>]*>0000200C<\/td>\s*<td[^>]*><\/td>/);
  });

  it("memory dump follows the data and highlights the walked entries", () => {
    const dump: MemoryDump = { caption: "Changed caption", rows: [{ kind: "word", address: 0x1234, content: 0xabcdef01 }] };
    const body = render(MemoryDumpFigure, { props: { dump, highlight: [0x1234] } }).body;
    expect(body).toContain("Changed caption");
    expect(body).toContain("ABCDEF01");
    expect(body).not.toContain("00112003");
    expect(body).toMatch(/class="bg-accent-soft"[^>]*data-row="00001234"/);
  });

  it("interrupt circuit is drawn from the encoder definition", () => {
    const b8088 = html(interruptCircuitFigure(FIXTURE_8088));
    expect(b8088).toContain('data-encoder="' + FIXTURE_8088.id + '"');
    expect(b8088).toContain("Figure 4");
    for (const device of ["A", "B", "C", "D"]) expect(b8088).toContain(`>${device}<`);
    expect(b8088).toContain("8088");
    const b8086 = html(interruptCircuitFigure({ ...FIXTURE_8086, figureCaption: "Figure 77" }));
    expect(b8086).toContain("Figure 77");
    expect(b8086).not.toContain("Figure 1<");
  });

  it("encoder truth table is drawn from the rows", () => {
    const body = html(encoderTableFigure(FIXTURE_8088));
    expect(body).toContain("Figure 5");
    expect(body).toContain("Others");
    expect(count(body, "data-row=")).toBe(FIXTURE_8088.rows.length);
    const fewer = html(encoderTableFigure({ ...FIXTURE_8086, tableCaption: "Table 9" }));
    expect(fewer).toContain("Table 9");
    expect(count(fewer, "data-row=")).toBe(FIXTURE_8086.rows.length);
  });

  it("IVT dump of the tut04-3 preset starts 0000: 10 03 22 44", () => {
    const preset = ivtPresets.find((p) => p.id === "tut04-3");
    if (preset === undefined) throw new Error("tut04-3 preset missing");
    const figure = ivtDumpFigure(preset.bytes, preset.note);
    expect(figure.rows[0]).toEqual({ address: "0000", bytes: ["10", "03", "22", "44", "21", "10", "54", "57", "12", "54", "03", "10", "38", "29", "00", "10"] });
    const body = html(figure);
    expect(body).toMatch(/0000[\s\S]*10[\s\S]*03[\s\S]*22[\s\S]*44/);
    expect(body).toContain("…");
    expect(html(ivtDumpFigure([0xab], "x", false))).not.toContain("…");
  });
});

const MENTIONS_FIGURE = /\bfig(ure)?\b|\bfig\.|memory contents shown|table 1\b/i;
const ALL_KINDS = [...TEST1_KINDS, ...TEST2_KINDS];

describe("every question that mentions a figure renders it", () => {
  it.each(ALL_KINDS.map((k) => [k.id, k.create] as const))("%s", (_id, create) => {
    for (let seed = 1; seed <= 25; seed += 1) {
      const question = create(seeded(seed));
      const figures = question.blocks.flatMap((b) => (b.type === "figure" ? [b.figure] : []));
      const tables = question.blocks.filter((b) => b.type === "table");
      if (MENTIONS_FIGURE.test(question.prompt)) expect(figures.length + tables.length, `seed ${seed}: ${question.prompt}`).toBeGreaterThan(0);
      if (/Fig\. 1\b/.test(question.prompt)) expect(figures.map((f) => f.kind), `seed ${seed}`).toContain("descriptor-layout");
      if (/memory contents shown in the figure/.test(question.prompt)) expect(figures.map((f) => f.kind), `seed ${seed}`).toContain("memory-dump");
      const body = render(CalcQuestionView, { props: { question, answers: {} } }).body;
      for (const figure of figures) expect(body, `seed ${seed}`).toContain(`data-figure="${figure.kind}"`);
    }
  });

  it("descriptor, segment-range, segmentation and paging questions carry their figure", () => {
    const expected: Record<string, string> = { descriptor: "descriptor-layout", "segment-range": "descriptor-layout", segmentation: "descriptor-layout", paging: "memory-dump" };
    for (const [id, kind] of Object.entries(expected)) {
      const entry = TEST1_KINDS.find((k) => k.id === id);
      if (entry === undefined) throw new Error(`kind ${id} missing`);
      const question = entry.create(seeded(4));
      expect(question.blocks.some((b) => b.type === "figure" && b.figure.kind === kind), id).toBe(true);
    }
  });

  it("interrupt questions render circuit, truth table and memory figures", () => {
    for (let seed = 1; seed <= 20; seed += 1) {
      const q = createInterruptQuestion(seeded(seed));
      const body = q.figures.map(html).join("");
      expect(body).toContain(q.encoder.figureCaption);
      expect(body).toContain(q.encoder.tableCaption);
      for (const kind of ["interrupt-circuit", "encoder-table", "ivt-dump"]) expect(body).toContain(`data-figure="${kind}"`);
      const quiz = createInterruptQuiz(seeded(seed));
      if (/Figure|truth table|memory dump/.test(quiz.prompt)) expect(quiz.figures.length, quiz.prompt).toBe(3);
    }
  });
});
