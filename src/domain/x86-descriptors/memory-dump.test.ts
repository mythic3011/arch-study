import { describe, expect, it } from "vitest";
import { RandomSource } from "@domain/shared/numbers";
import { createPagingQuestion } from "@domain/assessment/test1-questions";
import { pagingExample } from "@lib/registries/x86Descriptors";
import {
  HEX_REMARK,
  PAPER_PAGING_DIRECTORY_BASE,
  PAPER_PAGING_DUMP,
  PAPER_PAGING_LINEAR,
  pagingDumpFor,
  readDumpWord,
  walkPagingDump,
} from "./memory-dump";

function seeded(seed: number): RandomSource {
  let state = seed;
  for (let i = 0; i < 8; i += 1) state = (state * 1664525 + 1013904223) % 4294967296;
  return new RandomSource(() => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  });
}

describe("paper paging dump", () => {
  it("000CA004 -> 00112004 (directory 2000H, table 3000H, PTE 3328H)", () => {
    const walk = walkPagingDump(PAPER_PAGING_DUMP, PAPER_PAGING_DIRECTORY_BASE, PAPER_PAGING_LINEAR);
    expect(PAPER_PAGING_LINEAR).toBe(0x000ca004);
    expect(walk).toMatchObject({
      directoryIndex: 0,
      pageIndex: 0xca,
      offset: 4,
      directoryEntryAddress: 0x2000,
      directoryEntry: 0x00003003,
      pageEntryAddress: 0x3328,
      pageEntry: 0x00112003,
      physical: 0x00112004,
    });
    expect(PAPER_PAGING_DUMP.caption).toBe("Remark: All values are in hexadecimal.");
    expect(HEX_REMARK).toBe(PAPER_PAGING_DUMP.caption);
  });

  it("the paging pane example is read from the dump", () => {
    expect(pagingExample).toEqual({ linearAddress: "000CA004", pageDirectoryBase: "2000", pageDirectoryEntry: "00003003", pageTableEntry: "00112003" });
  });

  it("fails loudly on blank or unshown addresses and non-present entries", () => {
    expect(() => readDumpWord(PAPER_PAGING_DUMP, 0x2004)).toThrow(/blank/);
    expect(() => readDumpWord(PAPER_PAGING_DUMP, 0x5000)).toThrow(/not shown/);
    expect(() => walkPagingDump(PAPER_PAGING_DUMP, PAPER_PAGING_DIRECTORY_BASE, 0x00400000)).toThrow(/blank/);
    const notPresent = { ...PAPER_PAGING_DUMP, rows: [{ kind: "word" as const, address: 0x2000, content: 0x3002 }] };
    expect(() => walkPagingDump(notPresent, 0x2000, 0)).toThrow(/not present/);
  });
});

describe("generated paging dump", () => {
  it("pagingDumpFor shows the used entries and rejects directory index > 3", () => {
    const dump = pagingDumpFor({ directoryBase: 0x1000, directoryIndex: 2, pageTableBase: 0x5000, pageIndex: 0, frame: 0x40000, flags: 3 });
    expect(readDumpWord(dump, 0x1008)).toBe(0x5003);
    expect(readDumpWord(dump, 0x5000)).toBe(0x40003);
    expect(() => readDumpWord(dump, 0x1000)).toThrow(/blank/);
    expect(() => pagingDumpFor({ directoryBase: 0x1000, directoryIndex: 4, pageTableBase: 0x5000, pageIndex: 0, frame: 0x40000, flags: 3 })).toThrow(/outside/);
  });

  it("every paging question's answers equal the walk of the dump it shows", () => {
    for (let seed = 1; seed <= 200; seed += 1) {
      const q = createPagingQuestion(seeded(seed));
      const block = q.blocks.find((b) => b.type === "figure");
      if (block?.type !== "figure" || block.figure.kind !== "memory-dump") throw new Error(`seed ${seed}: no memory-dump figure`);
      const linear = Number.parseInt(/linear address ([0-9A-F]{8})H/.exec(q.prompt)![1]!, 16);
      const base = Number.parseInt(/base address is ([0-9A-F]+)H/.exec(q.prompt)![1]!, 16);
      const walk = walkPagingDump(block.figure.dump, base, linear);
      const value = (key: string): unknown => q.fields.find((f) => f.key === key)!.match;
      expect(value("physical"), `seed ${seed}`).toEqual({ kind: "hex", value: walk.physical });
      expect(value("dirEntry")).toEqual({ kind: "hex", value: walk.directoryEntryAddress });
      expect(value("pageEntry")).toEqual({ kind: "hex", value: walk.pageEntryAddress });
      expect(block.figure.dump.caption).toBe(HEX_REMARK);
    }
  });
});
