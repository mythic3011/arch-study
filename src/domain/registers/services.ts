import type { StepContract } from "@lib/contracts/presentation";
import { formatHex, normalizeHex, parseHex } from "@domain/shared/numbers";
import { physicalAddress20, segmentBase } from "@domain/shared/real-mode";
import { REGISTER_FAMILY, writeRegisterSlice, type RegisterFamilyName } from "@domain/shared/register-family";
import { asWord16 } from "@domain/shared/words";

export type RegisterTarget = RegisterFamilyName;
export type MovPresetId = "axbx" | "aximm" | "aldl";
export type MovSourceKind = "immediate" | "register";

export interface MovPreset {
  readonly id: MovPresetId;
  readonly label: string;
  readonly destination: RegisterTarget;
  readonly sourceKind: MovSourceKind;
  readonly sourceName: string;
  readonly sourceValue: string;
}

export interface MovRequest {
  readonly rax: string;
  readonly destination: RegisterTarget;
  readonly sourceKind: MovSourceKind;
  readonly sourceName: string;
  readonly sourceValue: string;
}

export interface RegistersDomainCatalog {
  readonly registerWidths: Readonly<Record<RegisterTarget, number>>;
  readonly maxVisibleAddresses: number;
  readonly movPresets: readonly MovPreset[];
  readonly messages: {
    readonly hexOnly: string;
    readonly valueDoesNotFit: string;
    readonly binaryAddress: string;
    readonly addressId: string;
    readonly pointsTo: string;
  };
  readonly stepText: {
    readonly registerBefore: string;
    readonly registerBeforeNote: string;
    readonly registerUpdatePrefix: string;
    readonly registerUpdateNote: string;
    readonly registerAfter: string;
    readonly registerEaxNote: string;
    readonly registerPartialNote: string;
    readonly movSource: string;
    readonly movSourceNote: string;
    readonly movCopy: string;
    readonly movCopyNote: string;
    readonly movDestination: string;
    readonly movDestinationNote: string;
    readonly realSegment: string;
    readonly realSegmentNote: string;
    readonly realShift: string;
    readonly realShiftNote: string;
    readonly realOffset: string;
    readonly realOffsetNote: string;
    readonly realPhysical: string;
    readonly realPhysicalNote: string;
    readonly compareInput: string;
    readonly compareInputNote: string;
    readonly compareReal: string;
    readonly compareRealNote: string;
    readonly compareProtected: string;
    readonly compareProtectedNote: string;
    readonly compareNext: string;
    readonly compareNextNote: string;
    readonly compare286: string;
    readonly compare286Note: string;
    readonly compare386: string;
    readonly compare386Note: string;
    readonly comparePaging: string;
    readonly comparePagingNote: string;
  };
}

export interface RegisterUpdateResult {
  readonly before: string;
  readonly after: string;
  readonly steps: readonly StepContract[];
}

export interface MemoryAddressRow {
  readonly binary: string;
  readonly address: string;
  readonly pointsTo: string;
}

export interface MemoryLabResult {
  readonly bits: number;
  readonly addressCount: number;
  readonly addressableBytes: number;
  readonly rows: readonly MemoryAddressRow[];
  readonly remainingAddresses: number;
}

export interface MovRegisterFrame {
  readonly name: string;
  readonly role: "source" | "destination";
  readonly before: string;
  readonly after: string;
}

export interface MovLabResult {
  readonly instruction: string;
  readonly steps: readonly StepContract[];
  readonly registers: readonly MovRegisterFrame[];
  readonly beforeRax: string;
  readonly afterRax: string;
}

export interface ModeComparisonResult {
  readonly index: number;
  readonly table: "GDT" | "LDT";
  readonly ti: number;
  readonly rpl: number;
  readonly steps: readonly StepContract[];
}

/** Repository pattern: catalog lookup is isolated behind a stable domain port. */
export class RegistersRepository {
  constructor(private readonly catalog: RegistersDomainCatalog) {}

  registerWidth(target: RegisterTarget): number {
    return this.catalog.registerWidths[target];
  }

  movPreset(id: MovPresetId): MovPreset {
    const preset = this.catalog.movPresets.find((candidate) => candidate.id === id);
    if (!preset) throw new Error(`Unknown MOV preset: ${id}`);
    return preset;
  }

  get messages(): RegistersDomainCatalog["messages"] { return this.catalog.messages; }
  get stepText(): RegistersDomainCatalog["stepText"] { return this.catalog.stepText; }
  get maxVisibleAddresses(): number { return this.catalog.maxVisibleAddresses; }
}

/** Mediator pattern: coordinates parsing, register writes, and address calculations for all register panes. */
export class RegistersMediator {
  constructor(private readonly repository: RegistersRepository) {}

  updateRegister(rawValue: string, target: RegisterTarget, rawNewValue: string): RegisterUpdateResult | { readonly error: string } {
    const initial = normalizeHex(rawValue);
    const replacement = normalizeHex(rawNewValue);
    if (!/^[0-9a-fA-F]{1,16}$/.test(initial) || !/^[0-9a-fA-F]+$/.test(replacement)) {
      return { error: this.repository.messages.hexOnly };
    }

    const before = BigInt(`0x${initial}`);
    const next = BigInt(`0x${replacement}`);
    const width = this.repository.registerWidth(target);
    if (next >= (1n << BigInt(width))) return { error: `${this.repository.messages.valueDoesNotFit} ${target}` };

    const after = writeRegisterSlice(before, target, next);

    const text = this.repository.stepText;
    const beforeHex = formatBigHex(before, 16);
    const afterHex = formatBigHex(after, 16);
    return {
      before: beforeHex,
      after: afterHex,
      steps: [
        { label: text.registerBefore, value: `RAX = ${beforeHex}`, tone: "accent", note: text.registerBeforeNote },
        { label: `${text.registerUpdatePrefix}${target}`, value: `${target} ← ${replacement.toUpperCase()}H`, note: text.registerUpdateNote },
        { label: text.registerAfter, value: `RAX = ${afterHex}`, tone: "ok", note: target === "EAX" ? text.registerEaxNote : text.registerPartialNote },
      ],
    };
  }

  runMov(request: MovRequest): MovLabResult | { readonly error: string } {
    const raxHex = normalizeHex(request.rax);
    const sourceHex = normalizeHex(request.sourceValue);
    if (!/^[0-9a-fA-F]{1,16}$/.test(raxHex) || !/^[0-9a-fA-F]+$/.test(sourceHex)) {
      return { error: this.repository.messages.hexOnly };
    }

    const width = this.repository.registerWidth(request.destination);
    const incoming = BigInt(`0x${sourceHex}`);
    if (incoming >= (1n << BigInt(width))) {
      return { error: `${this.repository.messages.valueDoesNotFit} ${request.destination}` };
    }

    const before = BigInt(`0x${raxHex}`);
    const after = writeRegisterSlice(before, request.destination, incoming);
    const digits = width / 4;
    const sourceBits = formatWidth(incoming, digits);
    const sourceLabel = request.sourceKind === "immediate" ? `${sourceBits}H` : request.sourceName;
    const instruction = `MOV ${request.destination}, ${sourceLabel}`;
    const text = this.repository.stepText;
    const destAfter = formatSlice(after, request.destination);
    const sourceFrame: MovRegisterFrame = {
      name: request.sourceKind === "immediate" ? "IMM" : request.sourceName,
      role: "source",
      before: sourceBits,
      after: sourceBits,
    };
    const destFrames: MovRegisterFrame[] =
      request.destination === "AL" || request.destination === "AH"
        ? [
            { name: "AH", role: "destination", before: formatSlice(before, "AH"), after: formatSlice(after, "AH") },
            { name: "AL", role: "destination", before: formatSlice(before, "AL"), after: formatSlice(after, "AL") },
          ]
        : [
            {
              name: request.destination,
              role: "destination",
              before: formatSlice(before, request.destination),
              after: destAfter,
            },
          ];

    return {
      instruction,
      beforeRax: formatBigHex(before, 16),
      afterRax: formatBigHex(after, 16),
      registers: [sourceFrame, ...destFrames],
      steps: [
        { label: text.movSource, value: `${sourceFrame.name} = ${sourceBits}H`, tone: "accent", note: text.movSourceNote },
        { label: text.movCopy, value: `source → ${request.destination}`, note: text.movCopyNote },
        { label: text.movDestination, value: `${request.destination} = ${destAfter}H`, tone: "ok", note: text.movDestinationNote },
        { label: text.registerAfter, value: `RAX = ${formatBigHex(after, 16)}`, tone: "ok", note: request.destination === "EAX" ? text.registerEaxNote : text.registerPartialNote },
      ],
    };
  }

  buildMemoryLab(rawBits: string | number, rawBytesPerAddress: string | number): MemoryLabResult {
    const parsedBits = Number.parseInt(String(rawBits), 10);
    const parsedBytes = Number.parseInt(String(rawBytesPerAddress), 10);
    const bits = parsedBits || 1;
    const bytesPerAddress = parsedBytes || 1;
    const addressCount = 2 ** bits;
    const shown = Math.min(addressCount, this.repository.maxVisibleAddresses);
    const rows = Array.from({ length: shown }, (_, address) => ({
      binary: address.toString(2).padStart(bits, "0"),
      address: `0x${address.toString(16).toUpperCase()}`,
      pointsTo: `${bytesPerAddress} byte${bytesPerAddress > 1 ? "s" : ""}`,
    }));
    return { bits, addressCount, addressableBytes: addressCount * bytesPerAddress, rows, remainingAddresses: addressCount - shown };
  }

  calculateRealMode(rawSegment: string, rawOffset: string): { readonly physical: number; readonly steps: readonly StepContract[] } | { readonly error: string } {
    const values = this.parseAddressPair(rawSegment, rawOffset);
    if ("error" in values) return values;
    const { segment, offset } = values;
    const base = segmentBase(segment);
    const physical = physicalAddress20(segment, offset);
    const text = this.repository.stepText;
    return {
      physical,
      steps: [
        { label: text.realSegment, value: `${formatHex(segment)}H`, tone: "accent", note: text.realSegmentNote },
        { label: text.realShift, value: `${formatHex(segment)}H × 10H = ${formatHex(base, 5)}H`, tone: "accent", note: text.realShiftNote },
        { label: text.realOffset, value: `${formatHex(offset)}H`, note: text.realOffsetNote },
        { label: text.realPhysical, value: `${formatHex(base, 5)}H + ${formatHex(offset)}H = ${formatHex(physical, 5)}H`, tone: "ok", note: text.realPhysicalNote },
      ],
    };
  }

  compareModes(rawSegment: string, rawOffset: string): ModeComparisonResult | { readonly error: string } {
    const values = this.parseAddressPair(rawSegment, rawOffset);
    if ("error" in values) return values;
    const { segment, offset } = values;
    const realBase = segmentBase(segment);
    const realPhysical = physicalAddress20(segment, offset);
    const index = segment >> 3;
    const ti = (segment >> 2) & 1;
    const rpl = segment & 3;
    const table = ti ? "LDT" : "GDT";
    const text = this.repository.stepText;
    return {
      index, ti, rpl, table,
      steps: [
        { label: text.compareInput, value: `${formatHex(segment)}H : ${formatHex(offset)}H`, tone: "accent", note: text.compareInputNote },
        { label: text.compareReal, value: `segment=${formatHex(segment)}H → base=${formatHex(realBase, 5)}H → physical=${formatHex(realPhysical, 5)}H`, tone: "ok", note: text.compareRealNote },
        { label: text.compareProtected, value: `selector=${formatHex(segment)}H → index=${index}, TI=${ti}, RPL=${rpl}`, tone: "warn", note: text.compareProtectedNote },
        { label: text.compare286, value: `${table}[${index}] → 24-bit base + 16-bit limit (max 64KB), no paging`, tone: "accent", note: text.compare286Note },
        { label: text.compare386, value: `${table}[${index}] → 32-bit base + 20-bit limit; G scales by 4KB`, tone: "ok", note: text.compare386Note },
        { label: text.comparePaging, value: `linear → dir(10) | page(10) | offset(12) if CR0.PG=1`, tone: "ok", note: text.comparePagingNote },
      ],
    };
  }

  private parseAddressPair(rawSegment: string, rawOffset: string): { readonly segment: number; readonly offset: number } | { readonly error: string } {
    const segment = normalizeHex(rawSegment);
    const offset = normalizeHex(rawOffset);
    if (!/^[0-9a-fA-F]+$/.test(segment) || !/^[0-9a-fA-F]+$/.test(offset)) return { error: this.repository.messages.hexOnly };
    return { segment: asWord16(parseHex(segment)), offset: asWord16(parseHex(offset)) };
  }
}

function formatBigHex(value: bigint, width: number): string {
  return value.toString(16).toUpperCase().padStart(width, "0");
}

function formatWidth(value: bigint, digits: number): string {
  if (digits > 8) return formatBigHex(value, digits);
  return formatHex(Number(value), digits);
}

function formatSlice(value: bigint, name: RegisterFamilyName): string {
  const member = REGISTER_FAMILY.find((entry) => entry.name === name);
  if (!member) return formatWidth(value, 4);
  return formatWidth((value >> member.shift) & member.mask, member.digits);
}
