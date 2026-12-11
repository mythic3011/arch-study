import type { BitFieldContract } from "@lib/contracts/binary";
import type { StepContract } from "@lib/contracts/presentation";
import {
  descriptorTypeDescriptions,
  x86DescriptorMessages,
} from "@lib/registries/x86Descriptors";
import { formatBinary, formatHex, isHex, normalizeHex, parseHex } from "@domain/shared/numbers";

export type DescriptorGeneration = "286" | "386";

export interface DescriptorInput {
  readonly segmentRegister: string;
  readonly descriptor: string;
  readonly offset: string;
  readonly generation: DescriptorGeneration;
}

export interface PagingInput {
  readonly linearAddress: string;
  readonly pageDirectoryBase: string;
  readonly pageDirectoryEntry: string;
  readonly pageTableEntry: string;
}

export interface CalculationOutput {
  readonly steps: readonly StepContract[];
  readonly bitFields: readonly BitFieldContract[];
}

export type CalculationResult = CalculationOutput | { readonly error: string };

export interface AccessTypeDescription {
  readonly segmentClass: "system" | "code" | "data";
  /** Type field, access-byte bits 3–0 (accessed bit included). */
  readonly type: number;
  readonly accessed: boolean;
  /** e.g. "data, read/write, expand-up, not accessed". */
  readonly summary: string;
  /** Meaning of each type bit for this segment class. */
  readonly bitGuide: string;
}

/**
 * Decodes the type field of an access-rights byte.
 * S (bit 4) = 1 means code/data. Bit 3 = 1 code, 0 data.
 * Data: bit 2 = expand-down, bit 1 = writable. Code: bit 2 = conforming, bit 1 = readable.
 * Bit 0 = accessed.
 */
export function describeAccessType(access: number): AccessTypeDescription {
  const words = descriptorTypeDescriptions;
  const type = access & 0x0f;
  const accessed = (access & 1) === 1;
  if (((access >> 4) & 1) === 0) {
    return { segmentClass: "system", type, accessed, summary: words.system, bitGuide: words.systemBits };
  }
  const bit2 = (access >> 2) & 1;
  const bit1 = (access >> 1) & 1;
  const accessedWord = accessed ? words.accessed : words.notAccessed;
  if ((access >> 3) & 1) {
    const summary = [words.code, bit1 ? words.executeRead : words.executeOnly, bit2 ? words.conforming : words.nonConforming, accessedWord].join(", ");
    return { segmentClass: "code", type, accessed, summary, bitGuide: words.codeBits };
  }
  const summary = [words.data, bit1 ? words.readWrite : words.readOnly, bit2 ? words.expandDown : words.expandUp, accessedWord].join(", ");
  return { segmentClass: "data", type, accessed, summary, bitGuide: words.dataBits };
}

function descriptorHex(value: string): string {
  return value.replace(/\s/g, "");
}

/** Domain Service pattern: decodes selector and descriptor values without UI state. */
export class Descriptor80286Service {
  decode(input: DescriptorInput): CalculationResult {
    const segmentValue = normalizeHex(input.segmentRegister);
    const descriptorValue = descriptorHex(input.descriptor);
    const offsetValue = normalizeHex(input.offset);
    const generation = input.generation;

    if (!isHex(segmentValue)) return { error: x86DescriptorMessages.segmentHex };

    const segmentRegister = parseHex(segmentValue);
    const segmentBits = formatBinary(segmentRegister, 16);
    const selector = segmentRegister >> 3;
    const ti = (segmentRegister >> 2) & 1;
    const rpl = segmentRegister & 3;
    const steps: StepContract[] = [
      { label: "Segment register value", value: `${formatHex(segmentRegister)}H = ${segmentBits}B`, tone: "accent", note: "16-bit: bits 15–3=selector, bit 2=TI, bits 1–0=RPL" },
      { label: "Selector index (bits 15–3 >> 3)", value: `${formatHex(selector, 4)}H (${selector} decimal)`, tone: "accent", note: "Index into GDT or LDT" },
      { label: "TI flag (bit 2)", value: `${ti} → ${ti ? "LDT" : "GDT"}`, note: ti ? "Local Descriptor Table" : "Global Descriptor Table" },
      { label: "RPL (bits 1–0)", value: `Level ${rpl}`, note: rpl === 0 ? "Ring 0 = kernel" : rpl === 3 ? "Ring 3 = user" : "Intermediate privilege" },
    ];
    const bitFields: BitFieldContract[] = [{
      bits: segmentBits,
      ranges: [
        { start: 0, end: 13, className: "c0" },
        { start: 13, end: 14, className: "c1" },
        { start: 14, end: 16, className: "c2" },
      ],
      legends: [
        { className: "c0", label: "selector index (bits 15–3)" },
        { className: "c1", label: "TI (bit 2)" },
        { className: "c2", label: "RPL (bits 1–0)" },
      ],
    }];

    if (!descriptorValue) return { steps, bitFields };
    if (descriptorValue.length !== 16 || !isHex(descriptorValue)) {
      return { error: x86DescriptorMessages.descriptorLength };
    }

    const bytes = Array.from({ length: 8 }, (_, index) =>
      Number.parseInt(descriptorValue.slice(index * 2, index * 2 + 2), 16));
    const access = bytes[5];
    const present = (access >> 7) & 1;
    const privilege = (access >> 5) & 3;
    const segmentKind = (access >> 4) & 1;
    const accessType = describeAccessType(access);
    const baseLow = (bytes[3] << 8) | bytes[2];
    const baseMid = bytes[4];

    steps.push({ label: "Descriptor raw", value: descriptorValue.toUpperCase(), note: generation === "286" ? "8-byte 80286 descriptor (B6–B7 reserved)" : "8-byte 80386+ descriptor" });

    let base: number;
    let limit: number;
    let scaledLimit: number;
    if (generation === "286") {
      base = ((baseMid << 16) | baseLow) >>> 0;
      limit = (bytes[1] << 8) | bytes[0];
      scaledLimit = limit;
      steps.push(
        { label: "Base address (B4:B3:B2)", value: `${formatHex(base, 6)}H`, tone: "accent", note: "24-bit base — any location in 16MB" },
        { label: "Limit (B1:B0)", value: `${formatHex(limit, 4)}H = ${limit} decimal`, note: "80286 segment size 1–64KB" },
      );
    } else {
      base = ((bytes[7] << 24) | (baseMid << 16) | baseLow) >>> 0;
      limit = (((bytes[6] & 0x0f) << 16) | (bytes[1] << 8) | bytes[0]) >>> 0;
      const granularity = (bytes[6] >> 7) & 1;
      const defaultSize = (bytes[6] >> 6) & 1;
      const available = (bytes[6] >> 4) & 1;
      scaledLimit = granularity ? ((limit << 12) | 0xfff) >>> 0 : limit;
      steps.push(
        { label: "Base address (B7:B4:B3:B2)", value: `${formatHex(base, 8)}H`, tone: "accent", note: "32-bit base — any location in 4GB" },
        { label: "Limit 19–0 (B6[3:0]:B1:B0)", value: `${formatHex(limit, 5)}H`, note: "20-bit raw limit" },
        { label: "G bit (B6 bit 7)", value: `G = ${granularity} → ${granularity ? "limit × 4KB, append FFF" : "byte granularity"}`, tone: "accent", note: granularity ? "Segment 4KB–4GB" : "Segment 1B–1MB" },
        { label: "Effective limit", value: `${formatHex(scaledLimit, 8)}H`, tone: "ok", note: granularity ? `${formatHex(limit, 5)}H << 12 | FFFH` : "G=0 so effective limit = raw limit" },
        { label: "D bit (B6 bit 6)", value: `D = ${defaultSize} → ${defaultSize ? "32-bit instructions" : "16-bit 8086–80286 compatible"}` },
        { label: "AV bit (B6 bit 4)", value: `AV = ${available} → ${available ? "segment available" : "not available"}` },
      );
      bitFields.push({
        bits: formatBinary(bytes[6], 8),
        ranges: [
          { start: 0, end: 1, className: "c0" },
          { start: 1, end: 2, className: "c1" },
          { start: 2, end: 4, className: "c2" },
          { start: 4, end: 8, className: "c3" },
        ],
        legends: [
          { className: "c0", label: "G" },
          { className: "c1", label: "D" },
          { className: "c2", label: "AV / 0" },
          { className: "c3", label: "Limit 19–16" },
        ],
      });
    }

    steps.push(
      { label: "Access rights byte", value: `${formatHex(access, 2)}H = ${formatBinary(access, 8)}B`, note: `P=${present} DPL=${privilege} S=${segmentKind} Type=${formatBinary(accessType.type, 4)}B (${accessType.summary})` },
      { label: "P (bit 7)", value: `P = ${present} → ${present ? "Segment present" : "Not present"}`, tone: present ? "ok" : "bad" },
      { label: "DPL (bits 6–5)", value: `Level ${privilege}`, note: privilege === 0 ? "Kernel level" : "User/intermediate level" },
      { label: "S (bit 4)", value: `S = ${segmentKind} → ${segmentKind ? "Code or data segment" : "System segment"}` },
      { label: "Type (bits 3–0)", value: `${formatBinary(accessType.type, 4)}B = ${accessType.summary}`, note: accessType.bitGuide },
    );

    if (offsetValue && isHex(offsetValue)) {
      const offset = parseHex(offsetValue) >>> 0;
      const offsetWidth = generation === "286" ? 4 : 8;
      steps.push({ label: "Offset register", value: `${formatHex(offset, offsetWidth)}H`, note: "Offset into the segment" });
      if (offset > scaledLimit) {
        steps.push({ label: `Limit check: ${formatHex(offset, offsetWidth)}H > ${formatHex(scaledLimit, offsetWidth)}H`, value: "SEGMENT VIOLATION", tone: "bad", note: "#GP fault — offset exceeds segment limit, access denied" });
      } else {
        const linear = (base + offset) >>> 0;
        const end = (base + scaledLimit) >>> 0;
        steps.push(
          { label: `Limit check: ${formatHex(offset, offsetWidth)}H ≤ ${formatHex(scaledLimit, offsetWidth)}H`, value: "Access permitted", tone: "ok" },
          { label: "Starting / ending locations", value: `${formatHex(base, 8)}H … ${formatHex(end, 8)}H`, tone: "ok", note: "Base through base + effective limit" },
          { label: "Linear address = base + offset", value: `${formatHex(base, 8)}H + ${formatHex(offset, offsetWidth)}H = ${formatHex(linear, 8)}H`, tone: "ok", note: generation === "286" ? "80286 has no paging unit" : "Fed to paging unit if PG=1 on 80386 and above" },
        );
      }
    }

    bitFields.push({
      bits: formatBinary(access, 8),
      ranges: [
        { start: 0, end: 1, className: "c0" },
        { start: 1, end: 3, className: "c1" },
        { start: 3, end: 4, className: "c2" },
        { start: 4, end: 7, className: "c3" },
        { start: 7, end: 8, className: "c0" },
      ],
      legends: [
        { className: "c0", label: "P / A" },
        { className: "c1", label: "DPL" },
        { className: "c2", label: "S" },
        { className: "c3", label: "Type" },
      ],
    });
    return { steps, bitFields };
  }
}

/** Domain Service pattern: performs a deterministic two-level page-table walk. */
export class PagingService {
  walk(input: PagingInput): CalculationResult {
    const linearValue = normalizeHex(input.linearAddress);
    const directoryBaseValue = normalizeHex(input.pageDirectoryBase);
    const directoryEntryValue = normalizeHex(input.pageDirectoryEntry);
    const tableEntryValue = normalizeHex(input.pageTableEntry);
    if (!isHex(linearValue) || !isHex(directoryBaseValue)) return { error: x86DescriptorMessages.pagingHex };

    const linear = parseHex(linearValue) >>> 0;
    const directoryBase = parseHex(directoryBaseValue) >>> 0;
    const directoryIndex = (linear >>> 22) & 0x3ff;
    const pageIndex = (linear >>> 12) & 0x3ff;
    const offset = linear & 0xfff;
    const linearBits = formatBinary(linear, 32);
    const directoryEntryAddress = (directoryBase + directoryIndex * 4) >>> 0;
    const steps: StepContract[] = [
      { label: "Linear address", value: `${formatHex(linear, 8)}H = ${linearBits}B`, tone: "accent", note: "32-bit virtual address from CPU" },
      { label: "Split: [dir 10b | page 10b | offset 12b]", value: `dir=${formatHex(directoryIndex, 3)}H (${directoryIndex}) · page=${formatHex(pageIndex, 3)}H (${pageIndex}) · offset=${formatHex(offset, 3)}H`, tone: "accent" },
      { label: "Page directory base (CR3)", value: `${formatHex(directoryBase, 8)}H`, note: "Physical address of page directory" },
      { label: "PDE address = base + dir×4", value: `${formatHex(directoryBase, 8)}H + ${directoryIndex} × 4 = ${formatHex(directoryEntryAddress, 8)}H`, tone: "accent", note: "Each entry 4 bytes wide" },
    ];
    const bitFields: BitFieldContract[] = [{
      bits: linearBits,
      ranges: [
        { start: 0, end: 10, className: "c0" },
        { start: 10, end: 20, className: "c1" },
        { start: 20, end: 32, className: "c2" },
      ],
      legends: [
        { className: "c0", label: "dir index (bits 31–22)" },
        { className: "c1", label: "page index (bits 21–12)" },
        { className: "c2", label: "offset (bits 11–0)" },
      ],
    }];

    if (!directoryEntryValue || !isHex(directoryEntryValue)) return { steps, bitFields };
    const directoryEntry = parseHex(directoryEntryValue) >>> 0;
    const pageTableBase = directoryEntry & 0xfffff000;
    const directoryPresent = directoryEntry & 1;
    steps.push(
      { label: "PDE value", value: `${formatHex(directoryEntry, 8)}H = ${formatBinary(directoryEntry, 32)}B`, note: "Read from memory at PDE address" },
      { label: "Page table base (strip lower 12 bits)", value: `${formatHex(pageTableBase, 8)}H`, tone: directoryPresent ? "ok" : "bad", note: `Flags: P=${directoryPresent} R/W=${(directoryEntry >> 1) & 1} U/S=${(directoryEntry >> 2) & 1}` },
    );
    bitFields.push(this.entryBits(directoryEntry, "c0", "frame addr (bits 31–12)"));
    if (!directoryPresent) {
      steps.push({ label: "Present=0", value: "PAGE FAULT — PDE not present", tone: "bad", note: "OS must handle #PF" });
      return { steps, bitFields };
    }

    const tableEntryAddress = (pageTableBase + pageIndex * 4) >>> 0;
    steps.push({ label: "PTE address = ptBase + page×4", value: `${formatHex(pageTableBase, 8)}H + ${pageIndex} × 4 = ${formatHex(tableEntryAddress, 8)}H`, tone: "accent" });
    if (!tableEntryValue || !isHex(tableEntryValue)) return { steps, bitFields };

    const tableEntry = parseHex(tableEntryValue) >>> 0;
    const frameBase = tableEntry & 0xfffff000;
    const tablePresent = tableEntry & 1;
    steps.push({ label: "PTE value", value: `${formatHex(tableEntry, 8)}H`, note: "Read from memory at PTE address" });
    bitFields.push(this.entryBits(tableEntry, "c1", "physical frame (bits 31–12)"));
    if (!tablePresent) {
      steps.push({ label: "Present=0", value: "PAGE FAULT — PTE not present", tone: "bad", note: "Physical frame not in RAM" });
      return { steps, bitFields };
    }

    const physical = (frameBase + offset) >>> 0;
    steps.push(
      { label: "Frame base", value: `${formatHex(frameBase, 8)}H`, tone: "ok", note: `Flags: P=${tablePresent} R/W=${(tableEntry >> 1) & 1} Dirty=${(tableEntry >> 6) & 1}` },
      { label: "Physical = frame + offset", value: `${formatHex(frameBase, 8)}H + ${formatHex(offset, 3)}H = ${formatHex(physical, 8)}H`, tone: "ok", note: "Final physical address" },
    );
    bitFields.push({
      bits: formatBinary(physical, 32),
      ranges: [{ start: 0, end: 20, className: "c1" }, { start: 20, end: 32, className: "c2" }],
      legends: [{ className: "c1", label: "frame" }, { className: "c2", label: "offset within page" }],
    });
    return { steps, bitFields };
  }

  private entryBits(entry: number, frameClass: string, frameLabel: string): BitFieldContract {
    return {
      bits: formatBinary(entry, 32),
      ranges: [{ start: 0, end: 20, className: frameClass }, { start: 20, end: 32, className: "c2" }],
      legends: [{ className: frameClass, label: frameLabel }, { className: "c2", label: "flags (bits 11–0)" }],
    };
  }
}

/** Facade pattern: exposes one stable entry point for both x86 learning flows. */
export class X86DescriptorsFacade {
  constructor(
    private readonly descriptorService = new Descriptor80286Service(),
    private readonly pagingService = new PagingService(),
  ) {}

  decodeDescriptor(input: DescriptorInput): CalculationResult {
    return this.descriptorService.decode(input);
  }

  walkPages(input: PagingInput): CalculationResult {
    return this.pagingService.walk(input);
  }
}
