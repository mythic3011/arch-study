import type { AddressFormat, CacheAccess, CacheParameters } from "@domain/cache/cache-service";

export const CACHE_DEFAULTS: CacheParameters & { readonly trace: string } = {
  addressBits: 12,
  cacheBlocks: 8,
  blockSize: 4,
  hitTime: 12,
  missTime: 300,
  trace: "2 8 10 18",
};

export const CACHE_LIMITS = {
  addressBits: { min: 4, max: 32 },
  cacheBlocks: { min: 1 },
  blockSize: { min: 1 },
} as const;

export const CACHE_TEXT = {
  parameterTitle: "Cache parameters",
  addressBitsLabel: "Address size (bits)",
  cacheBlocksLabel: "Cache blocks (N)",
  blockSizeLabel: "Block size (bytes)",
  hitTimeLabel: "Cache access time (ns)",
  missTimeLabel: "Fill time / miss penalty (ns)",
  calculateButton: "Calculate address format",
  formatTitle: "Address format result",
  traceTitle: "Block access trace (hit/miss simulation)",
  traceLabel: "Block numbers to access (comma or space separated, e.g. 2 8 10 18)",
  simulateButton: "Simulate trace",
  resultTitle: "Hit/miss trace",
  powerOfTwoError: "Block size and cache blocks must be powers of 2",
  emptyTraceError: "Enter block numbers",
  hit: "HIT",
  miss: "MISS",
  noAction: "—",
  stepPrefix: "step",
  tableHeaders: ["Access", "Block #", "Slot", "Cache tag", "Result", "Action"],
  metrics: {
    total: "Total accesses",
    hits: "Hits",
    misses: "Misses",
    hitRate: "Hit rate",
    loadThrough: "EAT (load-through)",
    noLoadThrough: "EAT (no load-through)",
  },
} as const;

export interface CacheFormatStep {
  readonly label: string;
  readonly value: string;
  readonly tone: "accent" | "ok";
  readonly note: string;
}

export function cacheFormatSteps(format: AddressFormat): readonly CacheFormatStep[] {
  return [
    {
      label: "Block size → byte field",
      value: `log₂(${format.blockSize}) = ${format.byteBits} bits`,
      tone: "accent",
      note: "Bits needed to address within a block",
    },
    {
      label: "Cache blocks → set field",
      value: `log₂(${format.cacheBlocks}) = ${format.setBits} bits`,
      tone: "accent",
      note: "Bits to select which cache slot",
    },
    {
      label: "Tag field",
      value: `${format.addressBits} − ${format.setBits} − ${format.byteBits} = ${format.tagBits} bits`,
      tone: "ok",
      note: "Remaining bits identify which memory block",
    },
    {
      label: "Address format",
      value: `[tag: ${format.tagBits} bits | set: ${format.setBits} bits | byte: ${format.byteBits} bits]`,
      tone: "ok",
      note: `Total = ${format.addressBits} bits ✓`,
    },
  ];
}

export function cacheSlotHeader(cacheBlocks: number): string {
  return `Slot (mod ${cacheBlocks})`;
}

export function cacheAction(access: CacheAccess): string {
  return access.hit ? CACHE_TEXT.noAction : `Load block ${access.block} → slot ${access.slot}`;
}

export function formatCachePercent(value: number): string {
  return `${value.toFixed(2)}%`;
}

export function formatCacheNanoseconds(value: number): string {
  return `${value.toFixed(2)} ns`;
}
