/**
 * Generators for the Test 1 question types (addressing modes, segmentation,
 * two-level paging, cache, effective access time, pipeline). Fully generated
 * from the injected RandomSource; pure.
 */
import type { RandomSource } from "@domain/shared/numbers";
import { createAsmDependentQuestion, createAsmIndependentQuestion } from "./asm-addressing-questions";
import { createDescriptorQuestion, createDirectMappedLoopQuestion, createDirectMappedSlotsQuestion, createCacheFormatQuestion } from "./test1-paper-questions";
import { createInterruptEncoderQuestion } from "./interrupt-encoder-question";
import { createBankerVariantsQuestion } from "./banker-variants-question";
import { createCacheFollowupQuestion } from "./cache-followup-question";
import { createInterruptVariantsQuestion } from "./interrupt-variants-question";
import { createSegmentRangeQuestion } from "./segment-range-question";
import { createPipelineAnalysisQuestion } from "./pipeline-analysis-questions";
import { createRealTimeJudgementQuestion } from "./realtime-judgement-question";
import { descriptorLayoutFigure, memoryDumpFigure } from "@domain/figures/figure-spec";
import { pagingDumpFor, walkPagingDump } from "@domain/x86-descriptors/memory-dump";
import { hexOf, type CalcField, type CalcQuestion } from "./calc-question";

const pick = <T>(random: RandomSource, items: readonly T[]): T => {
  const item = items[random.int(0, items.length - 1)];
  if (item === undefined) throw new Error("pick from an empty list");
  return item;
};

/* ---------- Q1: 8086 addressing modes ---------- */

export const ADDRESSING_MODES = [
  "Register addressing",
  "Register-indirect addressing",
  "Based addressing",
  "Based-indexed addressing",
  "Direct addressing",
  "Immediate addressing",
  "Indexed addressing",
] as const;

export function createAddressingQuestion(random: RandomSource): CalcQuestion {
  const ds = random.int(0x10, 0x90) * 0x100;
  const memory = Array.from({ length: 32 }, () => random.int(0, 255));
  const ax = random.int(0, 0xffff);
  const bx = random.int(0, 4) * 2;
  const di = random.int(0, 7) * 2;
  const disp = random.int(1, 4) * 2;
  const direct = random.int(0, 30);
  const word = (offset: number): number => (memory[offset] ?? 0) | ((memory[offset + 1] ?? 0) << 8);
  const rows = [0, 8, 16, 24].map((start) => [hexOf(ds * 16 + start, 5) + "H", ...memory.slice(start, start + 8).map((b) => hexOf(b, 2))]);
  const cases: { text: string; mode: (typeof ADDRESSING_MODES)[number]; result: number }[] = [
    { text: "MOV AX, BX", mode: "Register addressing", result: bx },
    { text: "MOV AX, [BX]", mode: "Register-indirect addressing", result: word(bx) },
    { text: `MOV AX, [BX + ${disp}]`, mode: "Based addressing", result: word(bx + disp) },
    { text: "MOV AX, [BX + DI]", mode: "Based-indexed addressing", result: word(bx + di) },
    { text: `MOV AL, [${direct}H]`, mode: "Direct addressing", result: (ax & 0xff00) | (memory[direct] ?? 0) },
  ];
  const fields: CalcField[] = [];
  cases.forEach((c, i) => {
    const tag = String.fromCharCode(97 + i);
    fields.push({ key: `mode${tag}`, label: `${tag}. ${c.text}: mode`, match: { kind: "choice", value: c.mode, options: ADDRESSING_MODES }, display: c.mode });
    fields.push({ key: `ax${tag}`, label: `${tag}. ${c.text}: AX (hex)`, match: { kind: "hex", value: c.result }, display: `${hexOf(c.result, 4)}H` });
  });
  return {
    kind: "addressing",
    prompt: `The table shows some main memory of an 8086 system. AX = ${hexOf(ax, 4)}H, BX = ${hexOf(bx, 4)}H, DS = ${hexOf(ds, 4)}H, DI = ${hexOf(di, 4)}H. Each instruction runs on these initial values. Find the addressing mode and AX afterwards. Words are little-endian.`,
    blocks: [{ type: "table", head: ["Physical address", "+0", "+1", "+2", "+3", "+4", "+5", "+6", "+7"], rows }],
    fields,
  };
}

/* ---------- Q2a: 80286 segmentation ---------- */

export function createSegmentationQuestion(random: RandomSource): CalcQuestion {
  const index = random.int(1, 0x1ff);
  const segment = index * 8 + random.int(0, 7);
  const baseHigh = random.int(0x10, 0xfe);
  const baseLow = random.int(0, 0xf) * 0x1000;
  const offset = random.int(0, 0xffff);
  const base = baseHigh * 0x10000 + baseLow;
  const descriptor = `0000${hexOf(0x92, 2)}${hexOf(baseHigh, 2)}${hexOf(baseLow, 4)}FFFF`;
  return {
    kind: "segmentation",
    prompt: `In an 80286 system the segment and offset of a logical address are ${hexOf(segment, 4)}H and ${hexOf(offset, 4)}H. (The selector is the first 13 bits of the segment value.) The descriptor of that selector is ${descriptor}H (bytes 7..0: 0000, access rights, base B23-B16, base B15-B0, limit; see Fig. 1).`,
    blocks: [{ type: "figure", figure: descriptorLayoutFigure() }],
    fields: [
      { key: "selector", label: "Selector (hex)", match: { kind: "hex", value: index }, display: `${hexOf(index, 4)}H` },
      { key: "linear", label: "Linear address (hex)", match: { kind: "hex", value: base + offset }, display: `${hexOf(base + offset, 6)}H` },
    ],
  };
}

/* ---------- Q2b: two-level paging ---------- */

export function createPagingQuestion(random: RandomSource): CalcQuestion {
  const dirBase = random.int(1, 7) * 0x1000;
  let tableBase = random.int(1, 7) * 0x1000;
  if (tableBase === dirBase) tableBase += 0x1000;
  const dirIndex = random.int(0, 3);
  const pageIndex = random.int(0, 0x3ff);
  const offset = random.int(0, 0xfff);
  const frame = random.int(0x10, 0x7ffff) * 0x1000;
  const linear = dirIndex * 0x400000 + pageIndex * 0x1000 + offset;
  const dump = pagingDumpFor({ directoryBase: dirBase, directoryIndex: dirIndex, pageTableBase: tableBase, pageIndex, frame, flags: 3 });
  const walk = walkPagingDump(dump, dirBase, linear);
  return {
    kind: "paging",
    prompt: `Using the memory contents shown in the figure, find the physical address of the linear address ${hexOf(linear, 8)}H. The page directory base address is ${hexOf(dirBase, 4)}H. Linear address = 10-bit directory | 10-bit page | 12-bit offset; each entry is 4 bytes, the low 12 bits of an entry are flags, and the rest is the base of the next level.`,
    blocks: [{ type: "figure", figure: memoryDumpFigure(dump) }],
    fields: [
      { key: "dir", label: "Directory index (hex)", match: { kind: "hex", value: walk.directoryIndex }, display: `${hexOf(walk.directoryIndex)}H` },
      { key: "page", label: "Page index (hex)", match: { kind: "hex", value: walk.pageIndex }, display: `${hexOf(walk.pageIndex)}H` },
      { key: "offset", label: "Offset (hex)", match: { kind: "hex", value: walk.offset }, display: `${hexOf(walk.offset)}H` },
      { key: "dirEntry", label: "Page directory entry address (hex)", match: { kind: "hex", value: walk.directoryEntryAddress }, display: `${hexOf(walk.directoryEntryAddress)}H` },
      { key: "pageEntry", label: "Page table entry address (hex)", match: { kind: "hex", value: walk.pageEntryAddress }, display: `${hexOf(walk.pageEntryAddress)}H` },
      { key: "physical", label: "Physical address (hex)", match: { kind: "hex", value: walk.physical }, display: `${hexOf(walk.physical)}H` },
    ],
  };
}

/* ---------- Q3a: set-associative cache ---------- */

export function createCacheQuestion(random: RandomSource): CalcQuestion {
  const setBits = random.int(2, 3);
  const byteBits = random.int(1, 2);
  const addressBits = random.int(11, 13);
  const tagBits = addressBits - setBits - byteBits;
  const sets = 1 << setBits;
  const blockSize = 1 << byteBits;
  type Line = { tag: number; data: number[] } | null;
  const cache: Line[][] = Array.from({ length: sets }, () => {
    const first = random.int(0, 9) < 7 ? random.int(0, (1 << tagBits) - 1) : null;
    let second = random.int(0, 9) < 7 ? random.int(0, (1 << tagBits) - 1) : null;
    if (second !== null && second === first) second = (second + 1) % (1 << tagBits);
    return [first, second].map((tag): Line => (tag === null ? null : { tag, data: Array.from({ length: blockSize }, () => random.int(0, 255)) }));
  });
  const validSets = cache.flatMap((lines, set) => lines.map((line, way) => (line === null ? null : { set, way })).filter((x) => x !== null));
  if (validSets.length === 0) return createCacheQuestion(random);
  const target = pick(random, validSets);
  const hitLine = cache[target.set]?.[target.way];
  if (hitLine === null || hitLine === undefined) throw new Error("hit line vanished");
  const compose = (tag: number, set: number, byte: number): number => (((tag << setBits) | set) << byteBits) | byte;
  const hitByte = random.int(0, blockSize - 1);
  const hit = { address: compose(hitLine.tag, target.set, hitByte), value: hitLine.data[hitByte] as number };
  const missSet = random.int(0, sets - 1);
  let missTag = random.int(0, (1 << tagBits) - 1);
  while ((cache[missSet] ?? []).some((line) => line !== null && line.tag === missTag)) missTag = (missTag + 1) % (1 << tagBits);
  const miss = { address: compose(missTag, missSet, random.int(0, blockSize - 1)), value: null as number | null };
  const queries = random.int(0, 1) === 0 ? [hit, miss] : [miss, hit];
  const hitMiss = ["Hit", "Miss"] as const;
  const fields: CalcField[] = [
    { key: "tag", label: "Tag bits", match: { kind: "int", value: tagBits }, display: String(tagBits) },
    { key: "set", label: "Set bits", match: { kind: "int", value: setBits }, display: String(setBits) },
    { key: "byte", label: "Byte bits", match: { kind: "int", value: byteBits }, display: String(byteBits) },
  ];
  queries.forEach((q, i) => {
    const addr = `${hexOf(q.address, Math.ceil(addressBits / 4))}H`;
    const outcome = q.value === null ? "Miss" : "Hit";
    fields.push({ key: `result${i}`, label: `${addr}: hit or miss`, match: { kind: "choice", value: outcome, options: hitMiss }, display: outcome });
    fields.push({
      key: `value${i}`,
      label: `${addr}: value returned (hex, or - if miss)`,
      match: { kind: "hexOrNone", value: q.value },
      display: q.value === null ? "-" : hexOf(q.value, 2),
    });
  });
  const rows = cache.map((lines, set) => [
    String(set),
    ...lines.flatMap((line) => (line === null ? ["", ""] : [hexOf(line.tag, 2), line.data.map((b) => hexOf(b, 2)).join(" ")])),
  ]);
  return {
    kind: "cache",
    prompt: `A 2-way set associative cache has ${sets} sets, two blocks per set, ${blockSize} bytes per block, and ${addressBits}-bit memory addresses. Fig. shows the cache (invalid lines are blank; tag and data in hex, data byte 0 first). Give the number of bits in each address field, then say whether each access hits and the value returned.`,
    blocks: [{ type: "table", head: ["Set", "Tag", "Data", "Tag", "Data"], rows }],
    fields,
  };
}

/* ---------- Q3b: overall hit rate and effective access time ---------- */

export function createEatQuestion(random: RandomSource): CalcQuestion {
  const reads = random.int(4, 12) * 500;
  const writes = random.int(2, 8) * 250;
  const readHit = random.int(70, 95) / 100;
  const writeHit = random.int(70, 95) / 100;
  const cacheRead = random.int(1, 3) * 50;
  const memRead = random.int(1, 3) * 500;
  const cacheWrite = cacheRead * 2;
  const memWrite = memRead * 2;
  const total = reads + writes;
  const overall = (reads * readHit + writes * writeHit) / total;
  const eat =
    (reads * (readHit * cacheRead + (1 - readHit) * memRead) + writes * (writeHit * cacheWrite + (1 - writeHit) * memWrite)) / total;
  return {
    kind: "eat",
    prompt: `A testing program has ${reads} read and ${writes} write instructions with hit rates ${readHit.toFixed(2)} (read) and ${writeHit.toFixed(2)} (write). Cache access time is ${cacheRead} ns for reads and ${cacheWrite} ns for writes; main memory access time is ${memRead} ns for reads and ${memWrite} ns for writes. On a miss the access time equals the main memory access time. Estimate the overall hit rate and the effective access time.`,
    blocks: [],
    fields: [
      { key: "hit", label: "Overall hit rate (0.xx or xx%)", match: { kind: "number", value: overall, tolerance: 0.0006 }, display: overall.toFixed(4) },
      { key: "eat", label: "Effective access time (ns)", match: { kind: "number", value: eat, tolerance: 0.06 }, display: `${eat.toFixed(2)} ns` },
    ],
  };
}

/* ---------- Q4: pipeline ---------- */

/** Smallest n with ratio * pipelined(n) <= unpipelined(n); all times in tenths of ms. Null if none up to the cap. */
export function minimumOperations(stages: readonly number[], unpipelined: number, ratioTenths: number, cap = 200): number | null {
  const sum = stages.reduce((a, b) => a + b, 0);
  const slowest = Math.max(...stages);
  for (let n = 1; n <= cap; n += 1) {
    if (ratioTenths * (sum + (n - 1) * slowest) <= 10 * unpipelined * n) return n;
  }
  return null;
}

export function createPipelineQuestion(random: RandomSource): CalcQuestion {
  for (let attempt = 0; attempt < 500; attempt += 1) {
    const stages = [random.int(1, 4), random.int(1, 4), random.int(1, 4)];
    const sum = stages.reduce((a, b) => a + b, 0);
    const slowest = Math.max(...stages);
    const unpipelined = random.int(Math.max(slowest + 1, sum - 2), sum);
    const ratioTenths = random.int(11, 19);
    const n = minimumOperations(stages, unpipelined, ratioTenths);
    if (n === null || n < 2 || n > 20) continue;
    const ms = (tenths: number): string => (tenths / 10).toFixed(1);
    return {
      kind: "pipeline",
      prompt: `A 3-stage pipeline has stages taking ${stages.map(ms).join(" ms, ")} ms. The same process takes ${ms(unpipelined)} ms without pipelining. What is the minimum number of consecutive operations such that (total time without pipelining) / (total time with the pipeline) is at least ${(ratioTenths / 10).toFixed(1)}?`,
      blocks: [],
      fields: [{ key: "n", label: "Minimum n", match: { kind: "int", value: n }, display: String(n) }],
    };
  }
  throw new Error("Could not generate a pipeline question in 500 attempts");
}

export const TEST1_KINDS = [
  { id: "addressing", label: "Addressing modes", create: createAddressingQuestion },
  { id: "segmentation", label: "Segmentation", create: createSegmentationQuestion },
  { id: "segment-range", label: "Segment range (GDT/LDT)", create: createSegmentRangeQuestion },
  { id: "interrupt-variants", label: "Interrupt (INT nn / pins)", create: createInterruptVariantsQuestion },
  { id: "interrupt-encoder", label: "Interrupt encoder + mask", create: createInterruptEncoderQuestion },
  { id: "paging", label: "Paging walk", create: createPagingQuestion },
  { id: "cache", label: "Cache hit/miss", create: createCacheQuestion },
  { id: "eat", label: "Hit rate and EAT", create: createEatQuestion },
  { id: "pipeline", label: "Pipeline", create: createPipelineQuestion },
  { id: "pipeline-speedup", label: "Pipeline speedup", create: createPipelineAnalysisQuestion },
  { id: "asm-independent", label: "Asm (independent)", create: createAsmIndependentQuestion },
  { id: "asm-dependent", label: "Asm (dependent)", create: createAsmDependentQuestion },
  { id: "descriptor", label: "Segment descriptor", create: createDescriptorQuestion },
  { id: "cache-followup", label: "Cache figure (set/tag/addresses)", create: createCacheFollowupQuestion },
  { id: "banker-variants", label: "Banker (all safe sequences)", create: createBankerVariantsQuestion },
  { id: "cache-format", label: "Address format", create: createCacheFormatQuestion },
  { id: "cache-slots", label: "Cache slots (direct/N-way)", create: createDirectMappedSlotsQuestion },
  { id: "cache-loop", label: "Cache loop EAT (direct/N-way)", create: createDirectMappedLoopQuestion },
  { id: "realtime-judgement", label: "Real-time schedulability", create: createRealTimeJudgementQuestion },
] as const;
