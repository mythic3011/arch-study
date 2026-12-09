import { describe, expect, it } from "vitest";
import { RandomSource } from "@domain/shared/numbers";
import { createRagQuestion, detectDeadlock, gradeDeadlockSet, gradeRagEdges, toggleEdge } from "./rag-question";

function seeded(seed: number): RandomSource {
  let state = seed;
  for (let i = 0; i < 8; i += 1) state = (state * 1664525 + 1013904223) % 4294967296;
  return new RandomSource(() => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  });
}

describe("detectDeadlock", () => {
  const r = (id: string, instances: number) => ({ id, instances });
  it("finds a classic two-process cycle", () => {
    const edges = [
      { from: "R1", to: "P1" },
      { from: "R2", to: "P2" },
      { from: "P1", to: "R2" },
      { from: "P2", to: "R1" },
    ];
    expect(detectDeadlock(["P1", "P2"], [r("R1", 1), r("R2", 1)], edges)).toEqual(["P1", "P2"]);
  });

  it("a cycle through a multi-instance resource is not a deadlock when a free instance exists", () => {
    const edges = [
      { from: "R1", to: "P1" },
      { from: "R2", to: "P2" },
      { from: "P1", to: "R2" },
      { from: "P2", to: "R1" },
      { from: "R2", to: "P3" },
    ];
    // R1 has 2 instances (1 free for P2), R2 has 2 (P3 holds one, P2 the other) -> P3 finishes, P1 gets R2
    expect(detectDeadlock(["P1", "P2", "P3"], [r("R1", 2), r("R2", 2)], edges)).toEqual([]);
  });

  it("reports only the stuck processes, not those that can finish", () => {
    const edges = [
      { from: "R1", to: "P1" },
      { from: "R2", to: "P2" },
      { from: "P1", to: "R2" },
      { from: "P2", to: "R1" },
      { from: "P3", to: "R1" },
    ];
    expect(detectDeadlock(["P1", "P2", "P3"], [r("R1", 1), r("R2", 1)], edges)).toEqual(["P1", "P2", "P3"]);
  });
});

describe("createRagQuestion", () => {
  it("is deterministic and always consistent with the resource counts", () => {
    expect(createRagQuestion(seeded(4))).toEqual(createRagQuestion(seeded(4)));
    const outcomes = new Set<boolean>();
    for (let seed = 1; seed <= 300; seed += 1) {
      const q = createRagQuestion(seeded(seed));
      outcomes.add(q.deadlocked.length > 0);
      for (const res of q.resources) {
        expect(q.edges.filter((e) => e.from === res.id).length, `seed ${seed}`).toBeLessThanOrEqual(res.instances);
      }
      const pairs = q.edges.map((e) => [e.from, e.to].sort().join("-"));
      expect(new Set(pairs).size).toBe(pairs.length);
      expect(q.statements.length).toBe(q.resources.length + q.edges.length);
    }
    expect(outcomes.size).toBe(2);
  });
});

describe("grading helpers", () => {
  const expected = [{ from: "R1", to: "P1" }, { from: "P2", to: "R1" }];
  it("reports missing and extra (including wrong-direction) edges", () => {
    const grade = gradeRagEdges(expected, [{ from: "P1", to: "R1" }, { from: "P2", to: "R1" }]);
    expect(grade.missing).toEqual([{ from: "R1", to: "P1" }]);
    expect(grade.extras).toEqual([{ from: "P1", to: "R1" }]);
    expect(grade.perfect).toBe(false);
    expect(gradeRagEdges(expected, [...expected].reverse()).perfect).toBe(true);
  });
  it("toggles edges and compares process sets ignoring order", () => {
    expect(toggleEdge([], expected[0]!)).toEqual([expected[0]]);
    expect(toggleEdge([expected[0]!], expected[0]!)).toEqual([]);
    expect(gradeDeadlockSet(["P1", "P2"], ["P2", "P1"])).toBe(true);
    expect(gradeDeadlockSet([], ["P1"])).toBe(false);
  });
});
