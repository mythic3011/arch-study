import { formatHex } from "@domain/shared/numbers";
import { PAPER_PAGING_DIRECTORY_BASE, PAPER_PAGING_DUMP, PAPER_PAGING_LINEAR, walkPagingDump } from "@domain/x86-descriptors/memory-dump";

export const descriptorGenerations = Object.freeze([
  { id: "286", label: "80286" },
  { id: "386", label: "80386 and above" },
] as const);

export const descriptorExamples = Object.freeze({
  "286": { segmentRegister: "ACBD", descriptor: "FF000000F0920000", offset: "02" },
  "386": { segmentRegister: "0105", descriptor: "FFFF000000920001", offset: "02" },
});

export const descriptorExample = descriptorExamples["386"];

const paperPagingWalk = walkPagingDump(PAPER_PAGING_DUMP, PAPER_PAGING_DIRECTORY_BASE, PAPER_PAGING_LINEAR);

/** The Test 1 paging figure example; entries are read from PAPER_PAGING_DUMP, not copied. */
export const pagingExample = Object.freeze({
  linearAddress: formatHex(PAPER_PAGING_LINEAR, 8),
  pageDirectoryBase: formatHex(PAPER_PAGING_DIRECTORY_BASE, 4),
  pageDirectoryEntry: formatHex(paperPagingWalk.directoryEntry, 8),
  pageTableEntry: formatHex(paperPagingWalk.pageEntry, 8),
});

/** Words for the access-byte type field (bits 3–0) of a code/data descriptor (S = 1). */
export const descriptorTypeDescriptions = Object.freeze({
  system: "system segment (S = 0, type not decoded here)",
  data: "data",
  code: "code",
  readOnly: "read-only",
  readWrite: "read/write",
  expandUp: "expand-up",
  expandDown: "expand-down",
  executeOnly: "execute-only",
  executeRead: "execute/read",
  conforming: "conforming",
  nonConforming: "non-conforming",
  accessed: "accessed",
  notAccessed: "not accessed",
  dataBits: "Bit 3 = 0 data · bit 2 = E (expand-down) · bit 1 = W (writable) · bit 0 = A (accessed)",
  codeBits: "Bit 3 = 1 code · bit 2 = C (conforming) · bit 1 = R (readable) · bit 0 = A (accessed)",
  systemBits: "S = 0: system descriptor, type field has a different meaning",
});

export const descriptorPane = Object.freeze({
  inputTitle: "Input",
  resultTitle: "Step-by-step decode",
  generationLabel: "CPU generation",
  initialGeneration: "386" as const,
  segmentLabel: "Segment register (hex, 16-bit)",
  segmentPlaceholder: "0105",
  descriptorLabel: "Descriptor (16 hex chars = 8 bytes, B0…B7)",
  descriptorPlaceholder: "FFFF000000920001",
  offsetLabel: "Offset register (hex)",
  offsetPlaceholder: "02",
  submitLabel: "Decode",
  exampleLabel: "Load lecture example",
  hints: {
    "286": "80286: 8 bytes. Base is 24-bit (B4:B3:B2), limit is 16-bit (B1:B0), access is B5, B6–B7 reserved. Segment size 1–64KB in 16MB.",
    "386": "80386+: Base is 32-bit (B7:B4:B3:B2), limit is 20-bit (B6[3:0]:B1:B0). G=1 multiplies the limit by 4KB and appends FFF (1B–1MB if G=0, 4KB–4GB if G=1). D selects 16 vs 32-bit ops. Paging is a later 80386 step.",
  },
  accessBitsTitle: "Access rights byte bits",
  flagsBitsTitle: "80386+ flag byte (B6)",
});

export const pagingPane = Object.freeze({
  inputTitle: "Input",
  resultTitle: "Two-level page walk — step by step",
  linearLabel: "Linear address (32-bit hex)",
  linearPlaceholder: "000CA004",
  directoryBaseLabel: "Page directory base (hex)",
  directoryBasePlaceholder: "2000",
  directoryEntryLabel: "Page dir entry value (4-byte hex)",
  directoryEntryPlaceholder: "00003003",
  tableEntryLabel: "Page table entry value (4-byte hex)",
  tableEntryPlaceholder: "00112003",
  submitLabel: "Walk",
  exampleLabel: "Load Test 1 example",
  hint: "Linear addr = [dir:10 bits | page:10 bits | offset:12 bits] · Page size = 4KB · Strip lower 12 bits of entry for base address · Bit 0 = Present flag",
});

export const x86DescriptorMessages = Object.freeze({
  segmentHex: "Segment register must be hex",
  descriptorLength: "Descriptor must be exactly 16 hex chars",
  pagingHex: "Values must be hex",
  descriptorRequired: "Enter a segment register and a descriptor first",
});
