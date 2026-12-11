import { describe, expect, it } from "vitest";
import { visibleError } from "./error-visibility";

const REQUIRED = "Enter a segment register and a descriptor first";

describe("visibleError", () => {
  it("does not show a hex error while the form is pristine; asks for input instead", () => {
    expect(visibleError(false, "Segment register must be hex", REQUIRED)).toBe(REQUIRED);
  });
  it("shows the hex error once the user has typed", () => {
    expect(visibleError(true, "Segment register must be hex", REQUIRED)).toBe("Segment register must be hex");
  });
  it("shows nothing when there is no error", () => {
    expect(visibleError(true, "", REQUIRED)).toBe("");
    expect(visibleError(false, "", REQUIRED)).toBe("");
  });
});
