import { describe, expect, it } from "vitest";
import { DESCRIPTOR_LAYOUT_80286, DESCRIPTOR_LAYOUT_80386, validateDescriptorLayout } from "./descriptor-layout";

describe("descriptor layouts (Fig. 1)", () => {
  it("both layouts are bytes 7..0, 16 bits per row", () => {
    for (const layout of [DESCRIPTOR_LAYOUT_80286, DESCRIPTOR_LAYOUT_80386]) {
      expect(layout.rows.map((r) => [r.leftByte, r.rightByte])).toEqual([[7, 6], [5, 4], [3, 2], [1, 0]]);
      for (const row of layout.rows) expect(row.cells.reduce((s, c) => s + c.bits, 0)).toBe(16);
    }
  });

  it("80386 byte 6 is G D 0 AV Limit(L19-L16), with a zero digit not the letter O", () => {
    expect(DESCRIPTOR_LAYOUT_80386.rows[0]!.cells.map((c) => c.label)).toEqual(["Base (B31–B24)", "G", "D", "0", "AV", "Limit (L19–L16)"]);
    expect(DESCRIPTOR_LAYOUT_80386.rows[0]!.cells.some((c) => c.label === "O")).toBe(false);
    expect(DESCRIPTOR_LAYOUT_80286.rows[0]!.cells.map((c) => c.label)).toEqual(["00000000", "00000000"]);
  });

  it("80286 and 80386 share bytes 5..0", () => {
    expect(DESCRIPTOR_LAYOUT_80386.rows.slice(1)).toEqual(DESCRIPTOR_LAYOUT_80286.rows.slice(1));
    expect(DESCRIPTOR_LAYOUT_80286.rows[1]!.cells.map((c) => c.label)).toEqual(["Access rights", "Base (B23–B16)"]);
  });

  it("rejects a row that does not cover 16 bits or bytes out of order", () => {
    const rows = DESCRIPTOR_LAYOUT_80286.rows;
    expect(() => validateDescriptorLayout({ title: "bad", rows: [{ ...rows[0]!, cells: [{ label: "x", bits: 15 }] }, ...rows.slice(1)] })).toThrow(/15 bits/);
    expect(() => validateDescriptorLayout({ title: "bad", rows: [rows[1]!, rows[0]!, rows[2]!, rows[3]!] })).toThrow(/expected 7\|6/);
    expect(() => validateDescriptorLayout({ title: "bad", rows: rows.slice(1) })).toThrow(/3 rows/);
  });
});
