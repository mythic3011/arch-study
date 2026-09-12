export interface CacheParameters {
  readonly addressBits: number;
  readonly cacheBlocks: number;
  readonly blockSize: number;
  readonly hitTime: number;
  readonly missTime: number;
}

export interface AddressFormat {
  readonly addressBits: number;
  readonly cacheBlocks: number;
  readonly blockSize: number;
  readonly byteBits: number;
  readonly setBits: number;
  readonly tagBits: number;
}

export type AddressFormatResult =
  | { readonly valid: true; readonly format: AddressFormat }
  | { readonly valid: false };

export interface CacheAccess {
  readonly access: number;
  readonly block: number;
  readonly slot: number;
  readonly tag: number;
  readonly hit: boolean;
}

export interface CacheSimulationResult {
  readonly accesses: readonly CacheAccess[];
  readonly total: number;
  readonly hits: number;
  readonly misses: number;
  readonly hitRate: number;
  readonly loadThroughEat: number;
  readonly noLoadThroughEat: number;
}

/** Specification pattern: validates and derives a direct-mapped address format. */
export class CacheAddressSpecification {
  evaluate(parameters: CacheParameters): AddressFormatResult {
    const byteBits = Math.log2(parameters.blockSize);
    const setBits = Math.log2(parameters.cacheBlocks);

    if (!Number.isInteger(byteBits) || !Number.isInteger(setBits)) {
      return { valid: false };
    }

    return {
      valid: true,
      format: {
        addressBits: parameters.addressBits,
        cacheBlocks: parameters.cacheBlocks,
        blockSize: parameters.blockSize,
        byteBits,
        setBits,
        tagBits: parameters.addressBits - setBits - byteBits,
      },
    };
  }
}

/** Simulation pattern: replays accesses against an isolated direct-mapped cache. */
export class DirectMappedCacheSimulation {
  run(
    blocks: readonly number[],
    parameters: Pick<CacheParameters, "cacheBlocks" | "hitTime" | "missTime">,
  ): CacheSimulationResult | null {
    if (blocks.length === 0) return null;

    const cache: Array<number | null> = new Array(parameters.cacheBlocks).fill(null);
    let hits = 0;

    const accesses = blocks.map((block, index): CacheAccess => {
      const slot = block % parameters.cacheBlocks;
      const hit = cache[slot] === block;
      if (hit) hits += 1;
      else cache[slot] = block;

      return { access: index + 1, block, slot, tag: block, hit };
    });

    const total = blocks.length;
    const misses = total - hits;
    return {
      accesses,
      total,
      hits,
      misses,
      hitRate: (hits / total) * 100,
      loadThroughEat: (misses * parameters.missTime + hits * parameters.hitTime) / total,
      noLoadThroughEat:
        (misses * (parameters.missTime + parameters.hitTime) + hits * parameters.hitTime) /
        total,
    };
  }
}

export function parseCacheTrace(value: string): readonly number[] {
  return value
    .trim()
    .split(/[\s,]+/)
    .map(Number)
    .filter((entry) => !Number.isNaN(entry));
}
