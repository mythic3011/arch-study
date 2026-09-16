import type { StepContract } from "@lib/contracts/presentation";
import { formatHex, normalizeHex, parseHex } from "@domain/shared/numbers";
import { physicalAddress20, segmentBase } from "@domain/shared/real-mode";
import { writeRegisterSlice, type RegisterFamilyName } from "@domain/shared/register-family";
import { asByte8, asWord16 } from "@domain/shared/words";

export type RegisterTarget = RegisterFamilyName;
export type MovPresetId = "axbx" | "aximm" | "aldl";

export interface MovPreset {
  readonly id: MovPresetId;
  readonly label: string;
  readonly instruction: string;
  readonly destination: "AX" | "AL";
  readonly source: "BX" | "Immediate" | "DL";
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

  runMov(id: MovPresetId, values: { readonly ax: string; readonly bx: string; readonly dl: string; readonly immediate: string }): MovLabResult {
    const preset = this.repository.movPreset(id);
    const ax = asWord16(parseHex(values.ax));
    const bx = asWord16(parseHex(values.bx));
    const dl = asByte8(parseHex(values.dl));
    const immediate = asWord16(parseHex(values.immediate));
    const sourceValue = id === "axbx" ? bx : id === "aximm" ? immediate : dl;
    const result = id === "aldl" ? (ax & 0xff00) | dl : sourceValue;
    const source = id === "axbx" ? `BX = ${formatHex(bx)}H` : id === "aximm" ? `Immediate = ${formatHex(immediate)}H` : `DL = ${formatHex(dl, 2)}H`;
    const text = this.repository.stepText;
    const ah = formatHex((ax >> 8) & 0xff, 2);
    const al = formatHex(ax & 0xff, 2);
    const registers: MovRegisterFrame[] =
      id === "aldl"
        ? [
            { name: "DL", role: "source", before: formatHex(dl, 2), after: formatHex(dl, 2) },
            { name: "AH", role: "destination", before: ah, after: ah },
            { name: "AL", role: "destination", before: al, after: formatHex(dl, 2) },
          ]
        : [
            {
              name: id === "axbx" ? "BX" : "IMM",
              role: "source",
              before: formatHex(sourceValue),
              after: formatHex(sourceValue),
            },
            { name: "AX", role: "destination", before: formatHex(ax), after: formatHex(result) },
          ];
    return {
      instruction: preset.instruction,
      registers,
      steps: [
        { label: text.movSource, value: source, tone: "accent", note: text.movSourceNote },
        { label: text.movCopy, value: `source → ${preset.destination}`, note: text.movCopyNote },
        { label: text.movDestination, value: `AX = ${formatHex(result)}H`, tone: "ok", note: text.movDestinationNote },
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
        { label: text.compareNext, value: `${table}[${index}] → descriptor → base/limit/access-right checks`, tone: "accent", note: text.compareNextNote },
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
