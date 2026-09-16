import type { BitFieldContract } from "@lib/contracts/binary";
import type { StepContract } from "@lib/contracts/presentation";
import {
  descriptorTypeDescriptions,
  x86DescriptorMessages,
} from "@lib/registries/x86Descriptors";
import { formatBinary, formatHex, isHex, parseHex } from "@domain/shared/numbers";

export interface DescriptorInput {
  readonly segmentRegister: string;
  readonly descriptor: string;
  readonly offset: string;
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

function normalizeHex(value: string): string {
  return value.replace(/h$/i, "").trim();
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
    const base = ((bytes[7] << 24) | (bytes[6] << 16) | (bytes[4] << 8) | bytes[3]) >>> 0;
    const limit = (bytes[1] << 8) | bytes[0];
    const access = bytes[5];
    const present = (access >> 7) & 1;
    const privilege = (access >> 5) & 3;
    const segmentKind = (access >> 4) & 1;
    const type = (access >> 1) & 7;
    const accessed = access & 1;
    const typeDescription = descriptorTypeDescriptions[type];

    steps.push(
      { label: "Descriptor raw", value: descriptorValue.toUpperCase(), note: "8 bytes from descriptor table" },
      { label: "Base address (B7<<24|B6<<16|B4<<8|B3)", value: `${formatHex(base, 6)}H`, tone: "accent", note: "24-bit segment base" },
      { label: "Limit (B1<<8|B0)", value: `${formatHex(limit, 4)}H = ${limit} decimal`, note: "Segment size − 1" },
      { label: "Access rights byte", value: `${formatHex(access, 2)}H = ${formatBinary(access, 8)}B`, note: `P=${present} DPL=${privilege} S=${segmentKind} Type=${formatBinary(type, 3)}(${typeDescription}) A=${accessed}` },
      { label: "P (bit 7)", value: `P = ${present} → ${present ? "Segment present" : "Not present"}`, tone: present ? "ok" : "bad" },
      { label: "DPL (bits 6–5)", value: `Level ${privilege}`, note: privilege === 0 ? "Kernel level" : "User/intermediate level" },
      { label: "S (bit 4)", value: `S = ${segmentKind} → ${segmentKind ? "Code or data segment" : "System segment"}` },
      { label: "Type (bits 3–1)", value: `${formatBinary(type, 3)}B = ${typeDescription}`, note: "Data segment type field" },
    );

    if (offsetValue && isHex(offsetValue)) {
      const offset = parseHex(offsetValue);
      steps.push({ label: "Offset register", value: `${formatHex(offset, 4)}H`, note: "Instruction pointer into segment" });
      if (offset > limit) {
        steps.push({ label: `Limit check: ${formatHex(offset, 4)}H > ${formatHex(limit, 4)}H`, value: "SEGMENT VIOLATION", tone: "bad", note: "#GP fault — offset exceeds segment limit, access denied" });
      } else {
        const linear = (base + offset) >>> 0;
        steps.push(
          { label: `Limit check: ${formatHex(offset, 4)}H ≤ ${formatHex(limit, 4)}H`, value: "Access permitted", tone: "ok" },
          { label: "Linear address = base + offset", value: `${formatHex(base, 6)}H + ${formatHex(offset, 4)}H = ${formatHex(linear, 8)}H`, tone: "ok", note: "Fed to paging unit if paging enabled" },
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
