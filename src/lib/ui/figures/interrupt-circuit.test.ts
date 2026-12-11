import { describe, expect, it } from "vitest";
import { FIXTURE_8086, FIXTURE_8088 } from "@domain/interrupts/encoder";
import { interruptCircuitLayout } from "./interrupt-circuit";

describe("interruptCircuitLayout", () => {
  it("8088 (Figure 4): devices A-D, mask 0111, 3 output cells and 5 zero cells", () => {
    const layout = interruptCircuitLayout(FIXTURE_8088);
    expect(layout.boxes.filter((b) => b.role === "interrupt").map((b) => b.text)).toEqual(["A", "B", "C", "D"]);
    expect(layout.boxes.filter((b) => b.role === "mask").map((b) => b.text)).toEqual(["0", "1", "1", "1"]);
    const vector = layout.boxes.filter((b) => b.role === "vector").map((b) => b.text);
    expect(vector).toEqual([...FIXTURE_8088.outputs, "0", "0", "0", "0", "0"]);
    expect(layout.gates).toHaveLength(4);
    expect(layout.texts.find((t) => t.role === "caption")?.text).toBe("Figure 4");
  });

  it("8086 (Figure 1): two output cells and six zero cells", () => {
    const vector = interruptCircuitLayout(FIXTURE_8086).boxes.filter((b) => b.role === "vector").map((b) => b.text);
    expect(vector.slice(0, 2)).toEqual([...FIXTURE_8086.outputs]);
    expect(vector.slice(2)).toEqual(["0", "0", "0", "0", "0", "0"]);
  });

  it("follows the definition: caption, devices and mask", () => {
    const layout = interruptCircuitLayout({ ...FIXTURE_8086, figureCaption: "Figure 42", mask: [1, 1, 1, 1] });
    expect(layout.texts.find((t) => t.role === "caption")?.text).toBe("Figure 42");
    expect(layout.boxes.filter((b) => b.role === "mask").map((b) => b.text)).toEqual(["1", "1", "1", "1"]);
    expect(() => interruptCircuitLayout({ ...FIXTURE_8086, mask: [1] })).toThrow(/no mask bit/);
  });
});
