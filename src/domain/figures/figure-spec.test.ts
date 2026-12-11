import { describe, expect, it } from "vitest";
import { FIXTURE_8086, FIXTURE_8088 } from "@domain/interrupts/encoder";
import { DESCRIPTOR_LAYOUT_80286, DESCRIPTOR_LAYOUT_80386 } from "@domain/x86-descriptors/descriptor-layout";
import { PAPER_PAGING_DUMP } from "@domain/x86-descriptors/memory-dump";
import {
  descriptorLayoutFigure,
  encoderTableFigure,
  interruptCircuitFigure,
  isFigureSpec,
  ivtDumpFigure,
  memoryDumpFigure,
} from "./figure-spec";

describe("figure specs follow their data", () => {
  it("encoder table figure comes from the encoder rows and captions", () => {
    const f = encoderTableFigure(FIXTURE_8088);
    expect(f.caption).toBe("Figure 5");
    expect(f.hasCase).toBe(true);
    expect(f.rows).toHaveLength(FIXTURE_8088.rows.length);
    expect(f.rows[0]).toMatchObject({ inputs: ["1", "0", "x", "x"], outputs: ["0", "1", "0"], valid: "1" });
    const changed = encoderTableFigure({ ...FIXTURE_8086, tableCaption: "Table 7" });
    expect(changed.caption).toBe("Table 7");
    expect(changed.hasCase).toBe(false);
  });

  it("descriptor and memory figures carry the domain data, not copies", () => {
    const d = descriptorLayoutFigure();
    expect(d).toEqual({ kind: "descriptor-layout", caption: "Fig. 1", layouts: [DESCRIPTOR_LAYOUT_80286, DESCRIPTOR_LAYOUT_80386] });
    expect(memoryDumpFigure(PAPER_PAGING_DUMP)).toEqual({ kind: "memory-dump", dump: PAPER_PAGING_DUMP });
  });

  it("IVT dump splits 16 bytes per row and rejects non-bytes", () => {
    const f = ivtDumpFigure(Array.from({ length: 20 }, (_, i) => i), "c");
    expect(f.rows.map((r) => r.address)).toEqual(["0000", "0010"]);
    expect(f.rows[1]!.bytes).toEqual(["10", "11", "12", "13"]);
    expect(() => ivtDumpFigure([], "c")).toThrow(/at least one/);
    expect(() => ivtDumpFigure([256], "c")).toThrow(/00–FF/);
  });
});

describe("isFigureSpec", () => {
  it("accepts every builder's output after a JSON round-trip", () => {
    for (const f of [
      interruptCircuitFigure(FIXTURE_8086),
      interruptCircuitFigure(FIXTURE_8088),
      encoderTableFigure(FIXTURE_8088),
      descriptorLayoutFigure(),
      memoryDumpFigure(PAPER_PAGING_DUMP),
      ivtDumpFigure([1, 2, 3], "c"),
    ]) {
      expect(isFigureSpec(JSON.parse(JSON.stringify(f))), f.kind).toBe(true);
    }
  });

  it("rejects unknown kinds and malformed data", () => {
    expect(isFigureSpec({ kind: "photo" })).toBe(false);
    expect(isFigureSpec(null)).toBe(false);
    expect(isFigureSpec({ kind: "memory-dump", dump: { caption: "c", rows: [{ kind: "word", address: "x", content: 1 }] } })).toBe(false);
    expect(isFigureSpec({ kind: "interrupt-circuit", encoder: { ...FIXTURE_8086, mask: [1] } })).toBe(false);
  });
});
