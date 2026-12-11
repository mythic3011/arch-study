import { describe, expect, it } from "vitest";
import { MeasurementService, parseNumberInput } from "@domain/measurement/services";

describe("parseNumberInput", () => {
  it.each(["1FH", "1fh", "1Fh", "1F", " 1f "])("parses hex %s as 31", (raw) => {
    expect(parseNumberInput(raw, 16)).toEqual({ digits: "1F", value: 31 });
  });
  it("rejects invalid hex digits", () => {
    expect(parseNumberInput("1G", 16)).toEqual({ error: "Invalid for base 16" });
  });
  it("rejects a bare H suffix", () => {
    expect(parseNumberInput("H", 16)).toEqual({ error: "Hex needs at least one digit before the H suffix" });
  });
  it("rejects empty and blank input", () => {
    expect(parseNumberInput("", 16)).toEqual({ error: "Value required" });
    expect(parseNumberInput("  ", 10)).toEqual({ error: "Value required" });
  });
  it("does not accept H suffix outside base 16", () => {
    expect(parseNumberInput("12H", 10)).toEqual({ error: "Invalid for base 10" });
  });
  it("rejects digits out of range for the base", () => {
    expect(parseNumberInput("102", 2)).toEqual({ error: "Invalid for base 2" });
  });
});

describe("MeasurementService.convertNumber", () => {
  const service = new MeasurementService();
  it("converts 1FH to 31 decimal", () => {
    const result = service.convertNumber("1FH", 16);
    if ("error" in result) throw new Error(result.error);
    expect(result.representations[0]).toEqual({ label: "Decimal", value: "31" });
    expect(result.representations[1]).toEqual({ label: "Hex", value: "1FH" });
  });
  it("returns an error for 1G", () => {
    expect(service.convertNumber("1G", 16)).toEqual({ error: "Invalid for base 16" });
  });
});
