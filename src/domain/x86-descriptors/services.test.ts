import { describe, expect, it } from "vitest";
import { describeAccessType, X86DescriptorsFacade } from "./services";
import { RandomSource } from "@domain/shared/numbers";
import { createDescriptorQuestion } from "@domain/assessment/test1-paper-questions";

describe("describeAccessType", () => {
  it.each([
    [0x92, "data", "data, read/write, expand-up, not accessed"],
    [0x9a, "code", "code, execute/read, non-conforming, not accessed"],
    [0x93, "data", "data, read/write, expand-up, accessed"],
    [0x96, "data", "data, read/write, expand-down, not accessed"],
    [0x98, "code", "code, execute-only, non-conforming, not accessed"],
    [0x9e, "code", "code, execute/read, conforming, not accessed"],
  ] as const)("decodes %sH", (access, segmentClass, summary) => {
    const result = describeAccessType(access);
    expect(result.segmentClass).toBe(segmentClass);
    expect(result.summary).toBe(summary);
    expect(result.type).toBe(access & 0x0f);
  });

  it("does not decode system descriptors as code/data", () => {
    expect(describeAccessType(0x82).segmentClass).toBe("system");
  });

  it("uses the decoded type in the descriptor decode steps (FFFF0000009ACF00)", () => {
    const result = new X86DescriptorsFacade().decodeDescriptor({ segmentRegister: "0008", descriptor: "FFFF0000009ACF00", offset: "", generation: "386" });
    if ("error" in result) throw new Error(result.error);
    const typeStep = result.steps.find((step) => step.label === "Type (bits 3–0)");
    expect(typeStep?.value).toBe("1010B = code, execute/read, non-conforming, not accessed");
    expect(result.steps.some((step) => /Data segment|read-only accessed|expand-down RO/.test(`${step.value} ${step.note ?? ""}`))).toBe(false);
  });

  it("agrees with the Test 1 descriptor quiz answers", () => {
    for (let seed = 1; seed <= 200; seed += 1) {
      let state = seed;
      const random = new RandomSource(() => {
        state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
        return state / 2 ** 32;
      });
      const question = createDescriptorQuestion(random);
      const access = Number.parseInt(/^0000 ([0-9A-F]{2})/.exec(question.prompt.split("descriptor of that selector is ")[1] ?? "")?.[1] ?? "", 16);
      const expected = question.fields.find((field) => field.key === "type")?.display.toLowerCase() ?? "";
      const [kind, rights] = expected.split(", ");
      expect(describeAccessType(access).summary.startsWith(`${kind}, ${rights}`), `seed ${seed}: ${expected}`).toBe(true);
    }
  });
});
