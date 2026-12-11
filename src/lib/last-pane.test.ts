import { describe, expect, it } from "vitest";
import { LAST_PANE_KEY, loadLastPane, saveLastPane } from "./last-pane";

function memoryStorage(initial: Record<string, string> = {}) {
  const data = new Map(Object.entries(initial));
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
  };
}

const ids = ["a", "b", "c"] as const;

describe("last pane", () => {
  it("restores a saved known pane", () => {
    expect(loadLastPane(memoryStorage({ [LAST_PANE_KEY]: "b" }), ids, "a")).toBe("b");
  });
  it("falls back when nothing saved, unknown id, or no storage", () => {
    expect(loadLastPane(memoryStorage(), ids, "a")).toBe("a");
    expect(loadLastPane(memoryStorage({ [LAST_PANE_KEY]: "gone" }), ids, "a")).toBe("a");
    expect(loadLastPane(undefined, ids, "a")).toBe("a");
  });
  it("round-trips and tolerates throwing storage", () => {
    const storage = memoryStorage();
    saveLastPane(storage, "c");
    expect(loadLastPane(storage, ids, "a")).toBe("c");
    const broken = { getItem: () => { throw new Error("x"); }, setItem: () => { throw new Error("x"); } };
    expect(() => saveLastPane(broken, "c")).not.toThrow();
    expect(loadLastPane(broken, ids, "a")).toBe("a");
  });
});
