import { describe, expect, it } from "vitest";
import { FIXTURE_8086, FIXTURE_8088, allRequestCombinations, encoderTableRows, resolveEncoder, type EncoderDefinition } from "./encoder";

const req = (definition: EncoderDefinition, ...on: string[]): boolean[] => definition.devices.map((name) => on.includes(name));

describe("8086 encoder (Figures 1 and 2)", () => {
  it.each([
    // [effective D3..D0 requests, A0, A1, vector]
    [["D2"], 0, 0, 0],
    [["D2", "D1", "D0"], 0, 0, 0],
    [["D0"], 0, 1, 2],
    [["D1"], 1, 0, 1],
    [["D1", "D0"], 1, 1, 3],
  ] as const)("row for %j gives A0=%i A1=%i vector %i", (on, a0, a1, vector) => {
    const result = resolveEncoder(FIXTURE_8086, req(FIXTURE_8086, ...on));
    expect(result.valid).toBe(true);
    expect(result.outputs).toEqual({ A0: a0, A1: a1 });
    expect(result.vector).toBe(vector);
  });

  it("x000 gives V = 0", () => {
    const result = resolveEncoder(FIXTURE_8086, req(FIXTURE_8086));
    expect(result.valid).toBe(false);
    expect(result.vector).toBeNull();
    expect(result.rowIndex).toBe(4);
  });

  it("D0 + D2 -> vector 0, winner D2", () => {
    const result = resolveEncoder(FIXTURE_8086, req(FIXTURE_8086, "D0", "D2"));
    expect(result.vector).toBe(0);
    expect(result.contributors).toEqual(["D2"]);
    expect(result.winnerText).toBe("D2 -> code 00");
  });

  it("D1 + D2 -> vector 0", () => {
    expect(resolveEncoder(FIXTURE_8086, req(FIXTURE_8086, "D1", "D2")).vector).toBe(0);
  });

  it("D1 + D0 names both inputs", () => {
    expect(resolveEncoder(FIXTURE_8086, req(FIXTURE_8086, "D1", "D0")).winnerText).toBe("D1 and D0 -> code 11");
  });

  it("D3 alone is masked: V = 0", () => {
    const result = resolveEncoder(FIXTURE_8086, req(FIXTURE_8086, "D3"));
    expect(result.effective).toEqual([false, false, false, false]);
    expect(result.valid).toBe(false);
  });

  it("D0 alone -> IVT entry 008H", () => {
    const result = resolveEncoder(FIXTURE_8086, req(FIXTURE_8086, "D0"));
    expect(result.ivtAddress).toBe(0x008);
    expect(result.steps.find((s) => s.label === "IVT entry")?.value).toBe("008H");
  });
});

describe("8088 encoder (Figures 4 and 5)", () => {
  it.each([
    // [case label, effective A..D, A2 A1 A0, vector]
    ["1", "1000", "010", 2],
    ["2", "0100", "101", 5],
    ["3", "0001", "100", 4],
    ["4", "0010", "011", 3],
  ] as const)("case %s", (label, effective, code, vector) => {
    const unmasked = { ...FIXTURE_8088, mask: [1, 1, 1, 1] as const };
    const result = resolveEncoder(unmasked, [...effective].map((c) => c === "1"));
    expect(result.row.label).toBe(label);
    expect(result.code).toBe(code);
    expect(result.vector).toBe(vector);
  });

  it("case 5: 0000 -> V = 0; case 6 Others -> vector 0, V = 1", () => {
    expect(resolveEncoder(FIXTURE_8088, req(FIXTURE_8088)).valid).toBe(false);
    const others = FIXTURE_8088.rows[5]!;
    expect(others.inputs).toBe("others");
    expect(others.valid).toBe(1);
    expect(encoderTableRows(FIXTURE_8088)[5]).toEqual({ label: "6", inputs: "Others", outputs: ["0", "0", "0"], valid: "1" });
  });

  it("A + D -> case 3, vector 4, IVT 010H", () => {
    const result = resolveEncoder(FIXTURE_8088, req(FIXTURE_8088, "A", "D"));
    expect(result.row.label).toBe("3");
    expect(result.vector).toBe(4);
    expect(result.ivtAddress).toBe(0x10);
    expect(result.winnerText).toBe("D -> code 100");
  });

  it("B + C -> vector 5", () => {
    expect(resolveEncoder(FIXTURE_8088, req(FIXTURE_8088, "B", "C")).vector).toBe(5);
  });

  it("C -> vector 3", () => {
    expect(resolveEncoder(FIXTURE_8088, req(FIXTURE_8088, "C")).vector).toBe(3);
  });

  it("A only is masked: V = 0", () => {
    const result = resolveEncoder(FIXTURE_8088, req(FIXTURE_8088, "A"));
    expect(result.valid).toBe(false);
    expect(result.winnerText).toBe("none (V = 0)");
  });
});

describe("resolveEncoder", () => {
  it("every request combination resolves (tables are complete)", () => {
    for (const definition of [FIXTURE_8086, FIXTURE_8088]) {
      for (const requests of allRequestCombinations(definition)) {
        expect(() => resolveEncoder(definition, requests)).not.toThrow();
      }
    }
  });

  it("fails loudly on a wrong request width or an incomplete table", () => {
    expect(() => resolveEncoder(FIXTURE_8086, [true])).toThrow(/requests/);
    const partial = { ...FIXTURE_8086, rows: FIXTURE_8086.rows.slice(0, 1) };
    expect(() => resolveEncoder(partial, req(FIXTURE_8086, "D0"))).toThrow(/no truth-table row/);
  });
});
