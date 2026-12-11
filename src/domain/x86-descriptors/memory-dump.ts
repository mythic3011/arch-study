/**
 * 32-bit memory dump (address -> content) as data, and the two-level page walk
 * that reads its entries from that dump. The paging figure and the paging
 * question both use these rows, so the figure always shows what the answer
 * reads. Pure.
 */
import { formatHex } from "@domain/shared/numbers";

export type MemoryDumpRow =
  | { readonly kind: "word"; readonly address: number; readonly content: number | null }
  | { readonly kind: "gap" };

export interface MemoryDump {
  readonly rows: readonly MemoryDumpRow[];
  readonly caption: string;
}

export const HEX_REMARK = "Remark: All values are in hexadecimal.";

/** Reads a 32-bit word shown in the dump; fails loudly when it is not shown or is blank. */
export function readDumpWord(dump: MemoryDump, address: number): number {
  const row = dump.rows.find((r) => r.kind === "word" && r.address === address);
  if (row === undefined || row.kind !== "word") throw new Error(`Address ${formatHex(address, 8)}H is not shown in the memory dump`);
  if (row.content === null) throw new Error(`Address ${formatHex(address, 8)}H is blank in the memory dump`);
  return row.content;
}

export interface PagingDumpWalk {
  readonly directoryIndex: number;
  readonly pageIndex: number;
  readonly offset: number;
  readonly directoryEntryAddress: number;
  readonly directoryEntry: number;
  readonly pageTableBase: number;
  readonly pageEntryAddress: number;
  readonly pageEntry: number;
  readonly frame: number;
  readonly physical: number;
}

const ENTRY_BASE = 0xfffff000;

/** Two-level 80386 page walk that reads both entries from the dump. */
export function walkPagingDump(dump: MemoryDump, directoryBase: number, linear: number): PagingDumpWalk {
  const directoryIndex = (linear >>> 22) & 0x3ff;
  const pageIndex = (linear >>> 12) & 0x3ff;
  const offset = linear & 0xfff;
  const directoryEntryAddress = (directoryBase + directoryIndex * 4) >>> 0;
  const directoryEntry = readDumpWord(dump, directoryEntryAddress);
  if ((directoryEntry & 1) === 0) throw new Error(`Page directory entry at ${formatHex(directoryEntryAddress, 8)}H is not present`);
  const pageTableBase = (directoryEntry & ENTRY_BASE) >>> 0;
  const pageEntryAddress = (pageTableBase + pageIndex * 4) >>> 0;
  const pageEntry = readDumpWord(dump, pageEntryAddress);
  if ((pageEntry & 1) === 0) throw new Error(`Page table entry at ${formatHex(pageEntryAddress, 8)}H is not present`);
  const frame = (pageEntry & ENTRY_BASE) >>> 0;
  return { directoryIndex, pageIndex, offset, directoryEntryAddress, directoryEntry, pageTableBase, pageEntryAddress, pageEntry, frame, physical: (frame + offset) >>> 0 };
}

const word = (address: number, content: number | null): MemoryDumpRow => ({ kind: "word", address, content });
const GAP: MemoryDumpRow = { kind: "gap" };

/** The Test 1 paging figure: page directory at 2000H, page table at 3000H. */
export const PAPER_PAGING_DUMP: MemoryDump = Object.freeze({
  caption: HEX_REMARK,
  rows: [
    word(0x3ffc, 0x0003f003), word(0x3ff8, 0x0003e003), word(0x3ff4, 0x0003d003), word(0x3ff0, 0x0003c003),
    GAP,
    word(0x3328, 0x00112003), word(0x3324, 0x00111003), word(0x3320, 0x00110003),
    GAP,
    word(0x3008, 0x00002003), word(0x3004, 0x00001003), word(0x3000, 0x00000003),
    GAP,
    word(0x200c, null), word(0x2008, null), word(0x2004, null), word(0x2000, 0x00003003),
  ],
});

export const PAPER_PAGING_DIRECTORY_BASE = 0x2000;
export const PAPER_PAGING_LINEAR = 0x000ca004;

export interface PagingDumpPlan {
  readonly directoryBase: number;
  readonly directoryIndex: number;
  readonly pageTableBase: number;
  readonly pageIndex: number;
  readonly frame: number;
  readonly flags: number;
}

/**
 * Dump rows for a generated paging question, laid out like the paper figure:
 * the page-table entry with its neighbours (frames one page apart), a gap,
 * then directory entries 0..3 where only the used one holds a value.
 */
export function pagingDumpFor(plan: PagingDumpPlan): MemoryDump {
  if (plan.directoryIndex > 3) throw new Error(`Directory index ${plan.directoryIndex} is outside the shown entries 0..3`);
  const first = Math.min(Math.max(plan.pageIndex - 1, 0), 0x3ff - 2);
  const tableRows = [first + 2, first + 1, first].map((index) =>
    word(plan.pageTableBase + index * 4, (plan.frame + (index - plan.pageIndex) * 0x1000 + plan.flags) >>> 0));
  const directoryRows = [3, 2, 1, 0].map((index) =>
    word(plan.directoryBase + index * 4, index === plan.directoryIndex ? (plan.pageTableBase + plan.flags) >>> 0 : null));
  const regions = plan.pageTableBase > plan.directoryBase ? [tableRows, directoryRows] : [directoryRows, tableRows];
  return { caption: HEX_REMARK, rows: [GAP, ...regions[0]!, GAP, ...regions[1]!, GAP] };
}
