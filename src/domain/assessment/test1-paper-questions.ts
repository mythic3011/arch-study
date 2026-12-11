/**
 * Test 1 question types from the past papers: 80286 descriptor decoding,
 * direct-mapped cache slot mapping, and the direct-mapped loop hit-rate / EAT
 * question. Fully generated from the injected RandomSource; pure.
 */
import { descriptorLayoutFigure } from "@domain/figures/figure-spec";
import type { RandomSource } from "@domain/shared/numbers";
import { hexOf, type CalcField, type CalcQuestion } from "./calc-question";

/* ---------- 80286 descriptor ---------- */

export const SEGMENT_TYPES = ["Data, read-only", "Data, read/write", "Code, execute-only", "Code, execute/read"] as const;
/** Type field (bits 3..1 of the access byte: E, ED/C, W/R) for each entry of SEGMENT_TYPES. */
const TYPE_BITS = [0b000, 0b001, 0b100, 0b101] as const;

export function createDescriptorQuestion(random: RandomSource): CalcQuestion {
  const segmentRegister = random.int(0x0100, 0xffff);
  const selector = Math.floor(segmentRegister / 8);
  const typeIndex = random.int(0, SEGMENT_TYPES.length - 1);
  const present = random.int(0, 9) < 8 ? 1 : 0;
  const dpl = random.int(0, 3);
  const accessed = random.int(0, 1);
  const access = present * 0x80 + dpl * 0x20 + 0x10 + (TYPE_BITS[typeIndex] as number) * 2 + accessed;
  const baseHigh = random.int(0, 0x7f);
  const baseLow = random.int(0, 0xff) * 0x100;
  const limit = random.int(1, 0xff) * 0x10;
  const base = baseHigh * 0x10000 + baseLow;
  const withinLimit = random.int(0, 1) === 0;
  const testOffset = withinLimit ? random.int(0, limit) : limit + random.int(1, 0x40);
  const linearOffset = random.int(0, limit);
  const descriptor = `0000 ${hexOf(access, 2)}${hexOf(baseHigh, 2)} ${hexOf(baseLow, 4)} ${hexOf(limit, 4)}`;
  const fields: CalcField[] = [
    { key: "selector", label: "Selector (hex)", match: { kind: "hex", value: selector }, display: `${hexOf(selector, 4)}H` },
    { key: "possible", label: `Is offset ${hexOf(testOffset, 4)}H possible?`, match: { kind: "choice", value: withinLimit ? "Yes" : "No", options: ["Yes", "No"] }, display: withinLimit ? "Yes" : "No" },
    { key: "p", label: "Access right: P", match: { kind: "int", value: present }, display: String(present) },
    { key: "dpl", label: "Access right: DPL", match: { kind: "int", value: dpl }, display: String(dpl) },
    { key: "type", label: "Access right: type", match: { kind: "choice", value: SEGMENT_TYPES[typeIndex] as string, options: SEGMENT_TYPES }, display: SEGMENT_TYPES[typeIndex] as string },
    { key: "a", label: "Access right: A (accessed)", match: { kind: "int", value: accessed }, display: String(accessed) },
    { key: "linear", label: `Linear address for offset ${hexOf(linearOffset, 4)}H (hex)`, match: { kind: "hex", value: base + linearOffset }, display: `${hexOf(base + linearOffset, 6)}H` },
  ];
  return {
    kind: "descriptor",
    prompt: `An assembly instruction is found in an 80286, and its segment register holds ${hexOf(segmentRegister, 4)}H. (1) Find the selector in protected mode. The descriptor of that selector is ${descriptor} (hex; bytes 7..0 = 0000, access right, base B23-B16, base B15-B0, limit; see Fig. 1). (2) Is it possible that the offset register is ${hexOf(testOffset, 4)}H? (3) Decode the access right (access byte = P | DPL(2) | S | type(3) | A; S is 1; type bits are E, ED/C, W/R). (4) What is the linear address if the offset register is ${hexOf(linearOffset, 4)}H?`,
    blocks: [{ type: "figure", figure: descriptorLayoutFigure() }],
    fields,
  };
}

/* ---------- direct-mapped cache ---------- */

const log2 = (n: number): number => Math.round(Math.log2(n));

/**
 * Set-associative cache simulation (ways = 1 is direct-mapped) with LRU
 * replacement, over block numbers. "slot" is the set the block maps to.
 */
export function simulateBlocks(cacheBlocks: number, blocks: readonly number[], ways = 1): { slot: number; miss: boolean }[] {
  if (cacheBlocks % ways !== 0) throw new Error(`${cacheBlocks} cache blocks cannot be split into ${ways} ways`);
  const sets = cacheBlocks / ways;
  const resident = new Map<number, number[]>(); // per set, least recently used first
  return blocks.map((block) => {
    const slot = block % sets;
    const lines = resident.get(slot) ?? [];
    const found = lines.indexOf(block);
    const miss = found === -1;
    if (!miss) lines.splice(found, 1);
    else if (lines.length === ways) lines.shift();
    lines.push(block);
    resident.set(slot, lines);
    return { slot, miss };
  });
}

const waysName = (ways: number): string => (ways === 1 ? "direct-mapped" : `${ways}-way set associative`);

export function createDirectMappedSlotsQuestion(random: RandomSource): CalcQuestion {
  const cacheBlocks = 2 ** random.int(2, 4);
  const ways = 2 ** random.int(0, 2);
  const sets = cacheBlocks / ways;
  const unit = ways === 1 ? "slot" : "set";
  const byteBits = random.int(1, 3);
  const addressBits = random.int(10, 13);
  const setBits = log2(sets);
  const tagBits = addressBits - setBits - byteBits;
  const first = random.int(0, 20);
  const second = random.int(0, 20);
  const blocks = [first, second, first + sets * random.int(1, 2), second + sets * random.int(1, 2), first, first + sets * 3];
  const result = simulateBlocks(cacheBlocks, blocks, ways);
  const misses = result.filter((r) => r.miss).length;
  const fields: CalcField[] = [
    { key: "byte", label: "Byte field bits", match: { kind: "int", value: byteBits }, display: String(byteBits) },
    { key: "set", label: "Set field bits", match: { kind: "int", value: setBits }, display: String(setBits) },
    { key: "tag", label: "Tag field bits", match: { kind: "int", value: tagBits }, display: String(tagBits) },
    ...blocks.map((block, i): CalcField => ({ key: `slot${i}`, label: `Cache ${unit} used by block ${block} (access ${i + 1})`, match: { kind: "int", value: result[i]?.slot as number }, display: String(result[i]?.slot) })),
    { key: "misses", label: "Number of misses", match: { kind: "int", value: misses }, display: String(misses) },
  ];
  return {
    kind: "cache-slots",
    prompt: `A ${waysName(ways)} cache has ${cacheBlocks} blocks (LRU replacement). Memory addresses are ${addressBits} bits and a block holds ${1 << byteBits} bytes (byte-addressable). The cache is initially empty. (1) Give the width of each address field. (2) Blocks ${blocks.join(", ")} are read in that order: give the ${unit} used by each, and the total number of misses.`,
    blocks: [],
    fields,
  };
}

/* ---------- direct-mapped loop: hit rate and EAT ---------- */

export interface LoopParams {
  readonly blockBytes: number;
  readonly cacheBlocks: number;
  readonly ways?: number;
  readonly start: number;
  readonly end: number;
  readonly loops: number;
}

export function simulateLoop(params: LoopParams): { accesses: number; misses: number } {
  const addresses: number[] = [];
  for (let loop = 0; loop < params.loops; loop += 1) {
    for (let address = params.start; address <= params.end; address += 1) addresses.push(Math.floor(address / params.blockBytes));
  }
  const result = simulateBlocks(params.cacheBlocks, addresses, params.ways ?? 1);
  return { accesses: addresses.length, misses: result.filter((r) => r.miss).length };
}

export interface AccessEvent {
  readonly address: number;
  readonly block: number;
  readonly slot: number;
  readonly miss: boolean;
}

/** Hit/miss of every address on the first pass of the loop (cache initially empty). */
export function firstPassEvents(blockBytes: number, cacheBlocks: number, start: number, end: number, ways = 1): AccessEvent[] {
  const addresses = Array.from({ length: end - start + 1 }, (_, i) => start + i);
  const blocks = addresses.map((address) => Math.floor(address / blockBytes));
  const result = simulateBlocks(cacheBlocks, blocks, ways);
  return addresses.map((address, i) => ({ address, block: blocks[i] as number, slot: result[i]?.slot as number, miss: result[i]?.miss as boolean }));
}

const SAMPLE_SIZE = 6;

/** A random sample of first-pass addresses with at least two hits and two misses, in address order. */
function sampleEvents(random: RandomSource, events: readonly AccessEvent[]): AccessEvent[] {
  for (let attempt = 0; attempt < 200; attempt += 1) {
    const chosen = new Map<number, AccessEvent>();
    while (chosen.size < SAMPLE_SIZE) {
      const event = events[random.int(0, events.length - 1)];
      if (event !== undefined) chosen.set(event.address, event);
    }
    const list = [...chosen.values()].sort((a, b) => a.address - b.address);
    const misses = list.filter((e) => e.miss).length;
    if (misses >= 2 && list.length - misses >= 2) return list;
  }
  throw new Error("Could not sample first-pass accesses with at least two hits and two misses");
}

export function createDirectMappedLoopQuestion(random: RandomSource): CalcQuestion {
  const blockBytes = 2 ** random.int(2, 3);
  const cacheBlocks = 2 ** random.int(2, 3);
  const ways = 2 ** random.int(0, 2);
  const unit = ways === 1 ? "slot" : "set";
  const memoryBlocks = 2 ** random.int(11, 13);
  const start = random.int(16, 60);
  const end = start + random.int(20, 48);
  const loops = random.int(5, 20);
  const access = random.int(2, 6) * 2;
  const fill = random.int(4, 16) * 25;
  const { accesses, misses } = simulateLoop({ blockBytes, cacheBlocks, ways, start, end, loops });
  const hits = accesses - misses;
  const hitRate = hits / accesses;
  const eatPlain = ((fill + access) * misses + access * hits) / accesses;
  const eatLoadThrough = (fill * misses + access * hits) / accesses;
  const byteBits = log2(blockBytes);
  const setBits = log2(cacheBlocks / ways);
  const addressBits = log2(memoryBlocks * blockBytes);
  const tagBits = addressBits - setBits - byteBits;
  const kBlocks = memoryBlocks / 1024;
  const sample = sampleEvents(random, firstPassEvents(blockBytes, cacheBlocks, start, end, ways));
  const accessFields = sample.flatMap((event): CalcField[] => [
    { key: `hm${event.address}`, label: `First loop, address ${event.address}: hit or miss`, match: { kind: "choice", value: event.miss ? "Miss" : "Hit", options: ["Hit", "Miss"] }, display: event.miss ? "Miss" : "Hit" },
    { key: `blk${event.address}`, label: `Address ${event.address}: memory block copied (or -)`, match: { kind: "intOrNone", value: event.miss ? event.block : null }, display: event.miss ? String(event.block) : "-" },
    { key: `slot${event.address}`, label: `Address ${event.address}: cache ${unit} written (or -)`, match: { kind: "intOrNone", value: event.miss ? event.slot : null }, display: event.miss ? String(event.slot) : "-" },
  ]);
  return {
    kind: "cache-loop",
    prompt: `A ${waysName(ways)} cache consists of ${cacheBlocks} blocks (LRU replacement). The main memory consists of ${kBlocks}K blocks, each containing ${blockBytes} bytes (byte-addressable). The cache access time is ${access} ns and the time required to fill a cache block is ${fill} ns. The cache is initially empty. (1) Give the width of each address field. (2) For the sampled addresses of the first loop, say whether each access hits or misses and, on a miss, which memory block is copied into which cache ${unit}. (3) A program loops ${loops} times over the memory addresses ${start} to ${end} (inclusive): find the number of misses, the hit rate and the effective memory access time without load-through (a miss costs fill time + cache access) and with load-through (a miss costs the fill time only).`,
    blocks: [],
    fields: [
      { key: "byte", label: "Byte field bits", match: { kind: "int", value: byteBits }, display: String(byteBits) },
      { key: "set", label: "Set field bits", match: { kind: "int", value: setBits }, display: String(setBits) },
      { key: "tag", label: "Tag field bits", match: { kind: "int", value: tagBits }, display: String(tagBits) },
      ...accessFields,
      { key: "misses", label: "Number of misses", match: { kind: "int", value: misses }, display: String(misses) },
      { key: "hit", label: "Hit rate (0.xxxx or xx%)", match: { kind: "number", value: hitRate, tolerance: 0.0006 }, display: hitRate.toFixed(4) },
      { key: "eat", label: "EAT without load-through (ns)", match: { kind: "number", value: eatPlain, tolerance: 0.06 }, display: `${eatPlain.toFixed(2)} ns` },
      { key: "eatLt", label: "EAT with load-through (ns)", match: { kind: "number", value: eatLoadThrough, tolerance: 0.06 }, display: `${eatLoadThrough.toFixed(2)} ns` },
    ],
  };
}

/* ---------- address format ---------- */

export function decomposeAddress(setBits: number, byteBits: number, address: number): { tag: number; set: number; byte: number } {
  const byte = address % 2 ** byteBits;
  const set = Math.floor(address / 2 ** byteBits) % 2 ** setBits;
  const tag = Math.floor(address / 2 ** (byteBits + setBits));
  return { tag, set, byte };
}

const sizeText = (blocks: number): string => (blocks >= 1024 ? `${blocks / 1024}K` : String(blocks));

export function createCacheFormatQuestion(random: RandomSource): CalcQuestion {
  const cacheBlocks = 2 ** random.int(2, 5);
  const wayChoices = [1, 2, 4, cacheBlocks].filter((w, i, all) => w <= cacheBlocks && all.indexOf(w) === i);
  const ways = wayChoices[random.int(0, wayChoices.length - 1)] as number;
  const sets = cacheBlocks / ways;
  const byteBits = random.int(1, 3);
  const addressBits = random.int(12, 16);
  const setBits = log2(sets);
  const tagBits = addressBits - setBits - byteBits;
  const blockBytes = 2 ** byteBits;

  const mapping = ways === 1 ? "direct-mapped" : ways === cacheBlocks ? "fully associative" : `${ways}-way set associative`;
  const cacheText =
    random.int(0, 1) === 0 || ways === 1 || ways === cacheBlocks
      ? `A ${mapping} cache contains ${cacheBlocks} blocks`
      : `A ${mapping} cache has ${sets} sets with ${ways} blocks per set`;
  const memoryVariant = random.int(0, 2);
  const memoryText =
    memoryVariant === 0
      ? `The size of a memory address is ${addressBits} bits and a block contains ${blockBytes} bytes (byte-addressable)`
      : memoryVariant === 1
        ? `The main memory consists of ${sizeText(2 ** (addressBits - byteBits))} blocks, each containing ${blockBytes} bytes (byte-addressable)`
        : `The main memory is ${2 ** (addressBits - 10)} KB and a block contains ${blockBytes} bytes (byte-addressable)`;

  const address = random.int(0, 2 ** addressBits - 1);
  const parts = decomposeAddress(setBits, byteBits, address);
  const width = Math.ceil(addressBits / 4);
  const fields: CalcField[] = [
    { key: "addr", label: "Memory address size (bits)", match: { kind: "int", value: addressBits }, display: String(addressBits) },
    { key: "tag", label: "Tag field (bits)", match: { kind: "int", value: tagBits }, display: String(tagBits) },
    { key: "set", label: "Set field (bits)", match: { kind: "int", value: setBits }, display: String(setBits) },
    { key: "byte", label: "Byte field (bits)", match: { kind: "int", value: byteBits }, display: String(byteBits) },
    { key: "tagValue", label: `Tag of ${hexOf(address, width)}H (hex)`, match: { kind: "hex", value: parts.tag }, display: `${hexOf(parts.tag)}H` },
    { key: "setValue", label: `Set of ${hexOf(address, width)}H (hex)`, match: { kind: "hex", value: parts.set }, display: `${hexOf(parts.set)}H` },
    { key: "byteValue", label: `Byte of ${hexOf(address, width)}H (hex)`, match: { kind: "hex", value: parts.byte }, display: `${hexOf(parts.byte)}H` },
  ];
  return {
    kind: "cache-format",
    prompt: `${cacheText}. ${memoryText}. (1) Show the format of the memory address in terms of tag, set and byte fields (give the size of the address and the width of each field; a fully associative cache has a 0-bit set field). (2) Split the address ${hexOf(address, width)}H into its tag, set and byte values.`,
    blocks: [],
    fields,
  };
}
