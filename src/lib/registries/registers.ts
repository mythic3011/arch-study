import { registerFamilyWidths, REGISTER_FAMILY } from "@domain/shared/register-family";
import { demoCpuDefaults } from "@lib/registries/x86Memory";
import type { MovPresetId, RegisterTarget, RegistersDomainCatalog } from "@domain/registers/services";

export const registerTargets = Object.freeze(
  REGISTER_FAMILY.map((member) => ({ id: member.name, label: member.name })),
) satisfies readonly { readonly id: RegisterTarget; readonly label: string }[];

export const movSourceRegisters = Object.freeze([
  { name: "AL", bits: 8 }, { name: "AH", bits: 8 },
  { name: "BL", bits: 8 }, { name: "BH", bits: 8 },
  { name: "CL", bits: 8 }, { name: "CH", bits: 8 },
  { name: "DL", bits: 8 }, { name: "DH", bits: 8 },
  { name: "AX", bits: 16 }, { name: "BX", bits: 16 },
  { name: "CX", bits: 16 }, { name: "DX", bits: 16 },
]);

export const movPresets = Object.freeze([
  { id: "axbx", label: "MOV AX, BX", destination: "AX", sourceKind: "register", sourceName: "BX", sourceValue: "000C" },
  { id: "aximm", label: "MOV AX, 12H", destination: "AX", sourceKind: "immediate", sourceName: "IMM", sourceValue: "12" },
  { id: "aldl", label: "MOV AL, DL", destination: "AL", sourceKind: "register", sourceName: "DL", sourceValue: "34" },
] satisfies RegistersDomainCatalog["movPresets"]);

export const registersDomainCatalog: RegistersDomainCatalog = Object.freeze({
  registerWidths: registerFamilyWidths,
  maxVisibleAddresses: 16,
  movPresets,
  messages: { hexOnly: "Hex values only", valueDoesNotFit: "New value does not fit", binaryAddress: "Binary address", addressId: "Address ID", pointsTo: "Points to" },
  stepText: {
    registerBefore: "Before", registerBeforeNote: "Full 64-bit register state",
    registerUpdatePrefix: "Update only ", registerUpdateNote: "Partial register write", registerAfter: "After",
    registerEaxNote: "x86-64 rule: writing EAX clears upper 32 bits", registerPartialNote: "Unrelated bits stay unchanged",
    movSource: "Source / remote", movSourceNote: "Source remains unchanged", movCopy: "Clone / copy",
    movCopyNote: "MOV is not destructive like filesystem mv", movDestination: "Destination / local", movDestinationNote: "Destination receives the copied value",
    realSegment: "Segment", realSegmentNote: "16-bit segment value", realShift: "Shift left 4 bits / ×10H",
    realShiftNote: "Creates 20-bit segment base", realOffset: "Offset", realOffsetNote: "Relative location inside the segment",
    realPhysical: "Physical address", realPhysicalNote: "Final Real Mode physical address",
    compareInput: "Same 16-bit input", compareInputNote: "Same visible pair, different interpretation",
    compareReal: "Real Mode interpretation", compareRealNote: "Segment value directly contributes to address",
    compareProtected: "Protected Mode interpretation", compareProtectedNote: "Selector does not directly become the memory base",
    compareNext: "Protected Mode next step", compareNextNote: "Actual linear address depends on the descriptor contents",
    compare286: "80286 Protected Mode", compare286Note: "24-bit base, 16-bit limit, 64KB max, no paging",
    compare386: "80386 and above", compare386Note: "32-bit base, 20-bit limit, G/D/AV; paging optional",
    comparePaging: "80386 paging (if PG=1)", comparePagingNote: "Linear address splits into dir 10 | page 10 | offset 12",
  },
});

export const registerExplorer = Object.freeze({
  title: "Register explorer — partial update", resultTitle: "Before / after", initialLabel: "RAX initial value (16 hex digits)",
  targetLabel: "Target", newValueLabel: "New value (hex)", action: "Apply update", initialValue: demoCpuDefaults.rax,
  initialTarget: "AL" as RegisterTarget, initialNewValue: "FF",
  hint: "Docker mental model: RAX = full container state. AX/AH/AL = update only one layer/field instead of replacing the whole state.",
});

export const movLab = Object.freeze({
  title: "MOV / registers", resultTitle: "Data flow", presetLabel: "Examples", action: "Clone source → destination",
  initialPreset: "axbx" as MovPresetId,
  initialDestination: "AX" as RegisterTarget,
  initialSource: "BX",
  initialRax: demoCpuDefaults.rax,
  raxLabel: "RAX initial value (16 hex digits)",
  destinationLabel: "Destination",
  sourceLabel: "Source",
  sourceValueLabel: "Source value (hex)",
  immediateOption: "Immediate",
  raxTransition: (before: string, after: string) => `RAX: ${before} → ${after}`,
  fields: { ax: { label: "AX", value: "0005" }, bx: { label: "BX", value: "000C" }, dl: { label: "DL", value: "34" }, immediate: { label: "Immediate", value: "12" } },
  hintPrefix: "Think:", hintStrong: "mov local, remote", hintSuffix: "= clone/copy remote/source value into local/destination. Source is not deleted. Destination width decides which slice of RAX changes.",
  animationTitle: "Registers",
  sourceRole: "source",
  destinationRole: "destination",
  copyArrow: "copy →",
});

export const memoryIpLab = Object.freeze({
  title: "Memory as IP addressing", resultTitle: "Result", bitsLabel: "Address bits", bytesLabel: "Bytes per address",
  initialBits: "3", initialBytes: "1", minBits: 1, maxBits: 24, minBytes: 1, maxRows: 16, action: "Build address space",
  hint: "Memory address ≈ IP address. Memory byte ≈ endpoint. If memory is byte-addressable, each address points to exactly 1 byte.",
  metrics: { bits: "Address bits", addresses: "Unique addresses", bytes: "Addressable bytes" },
  analogyPrefix: "IP analogy:", analogyHost: "host/address bits gives", analogyUnique: "unique endpoint IDs.", moreSuffix: "more addresses",
  columns: { binary: "Binary address", address: "Address ID", pointsTo: "Points to" },
});

export const realModeLab = Object.freeze({
  title: "Real Mode — Segment:Offset", resultTitle: "Step-by-step", segmentLabel: "Segment (hex)", offsetLabel: "Offset (hex)",
  initialSegment: "1234", initialOffset: "0020", action: "Calculate physical address",
  hint: "Real Mode rule: physical = segment × 10H + offset. Docker mental model: segment = mounted base, offset = relative path inside that mount.",
});

export type ModeView = "diff" | "flow" | "real" | "exam";

export const modeComparison = Object.freeze({
  title: "CPU modes — Real, 80286, 80386+", initialView: "diff" as ModeView,
  tabs: [{ id: "diff", label: "Diff view" }, { id: "flow", label: "Access flow" }, { id: "real", label: "Real Mode calc" }, { id: "exam", label: "Exam view" }] satisfies readonly { id: ModeView; label: string }[],
  hint: {
    prefix: "Course split:",
    realLabel: "Real Mode", real: "even a Pentium still boots in 1MB segment:offset.",
    protectedLabel: "Protected Mode", protected: "starts at 80286 (selector + 8-byte descriptor). 80386+ adds 32-bit base, G/D/AV bits, and optional paging.",
  },
  cards: [
    { id: "real", title: "Real Mode", subtitle: "8086/8088 compatible, including Pentium at reset", rows: [
      ["Address input", "Segment : Offset", ""],
      ["Meaning of segment register", "Actual 16-bit segment value", ""],
      ["Address calculation", "physical = segment × 10H + offset", "mono-box"],
      ["Segment size", "64KB", ""],
      ["Addressable memory", "1MB (20-bit)", ""],
      ["Permission check", "Almost none", "bad"],
      ["Paging", "None", "bad"],
    ], mentalTitle: "Docker mental model", mental: "docker run \\\n  --privileged \\\n  --pid=host \\\n  -v /:/host" },
    { id: "p286", title: "80286 Protected Mode", subtitle: "selector → 8-byte descriptor, no paging", rows: [
      ["Address input", "Selector : Offset", ""],
      ["Meaning of segment register", "Index + TI + RPL (not a base)", ""],
      ["Address calculation", "descriptor base (24-bit) + offset", "mono-box"],
      ["Segment size", "1–64KB", ""],
      ["Addressable memory", "16MB (24-bit base)", ""],
      ["Permission check", "Limit + DPL + access rights", "ok"],
      ["Paging", "None", "bad"],
    ], mentalTitle: "Docker mental model", mental: "container\n  ├─ 8-byte descriptor\n  ├─ 64KB max segment\n  └─ no page tables" },
    { id: "p386", title: "80386 and above", subtitle: "32-bit protected mode; paging is optional", rows: [
      ["Address input", "Selector : Offset (then linear → physical if PG=1)", ""],
      ["Meaning of segment register", "Same selector format, plus FS/GS", ""],
      ["Address calculation", "32-bit base + offset; G scales the limit", "mono-box"],
      ["Segment size", "1B–1MB (G=0) or 4KB–4GB (G=1)", ""],
      ["Addressable memory", "4GB (32-bit base)", ""],
      ["Permission check", "Limit + DPL + access rights; D selects 16/32-bit ops", "ok"],
      ["Paging", "Optional two-level 4KB pages (PG in CR0)", "ok"],
    ], mentalTitle: "Docker mental model", mental: "container\n  ├─ 32-bit descriptor\n  ├─ G / D / AV flags\n  └─ optional page walk" },
  ],
  diffTitle: "Line-by-line (Tutorial 2 table, expanded)",
  diffHeaders: ["Topic", "Real Mode", "80286", "80386+"],
  diffRows: [
    ["Segment size", "64KB", "1–64KB", "1B–1MB or 4KB–4GB (G)"],
    ["Base of a segment", "segment × 10H (paragraph)", "24-bit in descriptor", "32-bit in descriptor"],
    ["Segment register", "actual segment value", "selector (index/TI/RPL)", "selector (index/TI/RPL)"],
    ["Lookup", "none", "GDT / LDT, 8-byte desc", "same + G/D/AV in B6"],
    ["Paging", "none", "none", "optional, 10+10+12"],
    ["Typical exam CPU", "8086 compatible", "80286", "80386 / Pentium 4"],
  ],
  flows: [
    { title: "Real Mode", nodes: ["Instruction wants memory", "Segment register", "Segment × 10H", "Physical address", "Access with almost no check"], arrows: ["↓", "↓", "↓ + offset", "↓"], tones: ["", "", "", "ok-node", "bad-node"] },
    { title: "80286 Protected", nodes: ["Instruction wants memory", "Selector (index/TI/RPL)", "GDT / LDT 8-byte descriptor", "24-bit base + 16-bit limit check", "Linear = physical (no paging)"], arrows: ["↓", "↓", "↓", "↓"], tones: ["", "", "", "ok-node", "ok-node"] },
    { title: "80386 and above", nodes: ["Instruction wants memory", "Selector → descriptor", "32-bit base, G scales limit", "Linear address", "If PG=1: dir | page | offset", "Physical page + 12-bit offset"], arrows: ["↓", "↓", "↓", "↓", "↓"], tones: ["", "", "ok-node", "", "ok-node", "ok-node"] },
  ],
  compare: { title: "Same selector:offset, three interpretations", segmentLabel: "Segment / selector (hex)", offsetLabel: "Offset (hex)", initialSegment: "1234", initialOffset: "0020", action: "Compare access" },
  exam: {
    title: "Exam answer version",
    question: "Q: How do Real Mode, 80286 Protected Mode, and 80386+ differ?",
    realLabel: "Real Mode:",
    real: "uses segment:offset. The segment value is shifted left 4 bits and added to the offset, giving a 20-bit physical address in 1MB. Segment size is 64KB. Even Pentium boots this way.",
    protectedLabel: "80286 Protected Mode:",
    protected: "the segment register is a selector (13-bit index, TI, RPL). An 8-byte descriptor supplies a 24-bit base and 16-bit limit (1–64KB) in a 16MB space. The CPU checks limit and access rights. No paging.",
    extraLabel: "80386 and above:",
    extra: "same selector, but the descriptor has a 32-bit base, 20-bit limit, G (×4KB and append FFF), D (16 vs 32-bit ops), and AV. Paging can then split a 32-bit linear address into dir(10)+page(10)+offset(12).",
    hookPrefix: "Short memory hook:",
    hookReal: "Real = seg×10H + off",
    hookProtected: "286 = selector → 24-bit base, 64KB max",
    hookExtra: "386+ = 32-bit base + G bit + optional paging",
  },
});
