import { describe, expect, it } from "vitest";
import { scheduleUniprocessor } from "./uniprocessor";

describe("scheduleUniprocessor algorithm switch", () => {
  it("FCFS and SPN give different results on the same input", () => {
    const input = [
      { id: "P1", arrival: 0, service: 8 },
      { id: "P2", arrival: 1, service: 4 },
      { id: "P3", arrival: 2, service: 1 },
    ];
    // FCFS waits: 0, 7, 10 -> 17/3.  SPN (P1, P3, P2) waits: 0, 8, 6 -> 14/3.
    expect(scheduleUniprocessor(input, "fcfs", 2).averageWaiting).toBeCloseTo(17 / 3, 5);
    expect(scheduleUniprocessor(input, "spn", 2).averageWaiting).toBeCloseTo(14 / 3, 5);
  });
});
