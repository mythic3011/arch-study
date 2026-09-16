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
  title: "Real Mode vs Protected Mode — Diff View", initialView: "diff" as ModeView,
  tabs: [{ id: "diff", label: "Diff view" }, { id: "flow", label: "Access flow" }, { id: "real", label: "Real Mode calc" }, { id: "exam", label: "Exam view" }] satisfies readonly { id: ModeView; label: string }[],
  hint: { prefix: "Mental model:", realLabel: "Real Mode", real: "≈ privileged container with host access.", protectedLabel: "Protected Mode", protected: "≈ container namespace + ACL + hardware-enforced access checks." },
  cards: [
    { id: "real", title: "Real Mode", subtitle: "≈ --privileged + host mount", rows: [
      ["Address input", "Segment : Offset", ""], ["Meaning of segment register", "Segment value directly helps form memory base", ""],
      ["Address calculation", "physical = segment × 10H + offset", "mono-box"], ["Permission check", "Almost none", "bad"],
      ["Memory isolation", "No strong process isolation", "bad"], ["Typical use", "Boot / BIOS / early x86 environment", ""],
    ], mentalTitle: "Docker mental model", mental: "docker run \\\n  --privileged \\\n  --pid=host \\\n  -v /:/host" },
    { id: "protected", title: "Protected Mode", subtitle: "≈ namespace + descriptor + permission checks", rows: [
      ["Address input", "Selector : Offset", ""], ["Meaning of segment register", "Selector used to look up a descriptor", ""],
      ["Address calculation", "selector → GDT/LDT → base + offset", "mono-box"], ["Permission check", "Limit + privilege + access-right checks", "ok"],
      ["Memory isolation", "Hardware-enforced protection available", "ok"], ["Typical use", "32-bit protected operating systems", ""],
    ], mentalTitle: "Docker mental model", mental: "container\n  ├─ namespace\n  ├─ permissions\n  ├─ capabilities\n  └─ isolated memory view" },
  ],
  diffTitle: "Line-by-line diff", diffHeaders: ["Topic", "Real Mode", "Protected Mode"], diffRows: [
    ["Segment register", "- actual segment value", "+ selector / index"], ["Lookup table", "- none", "+ GDT / LDT descriptor lookup"],
    ["Permission", "- almost unrestricted", "+ privilege + access-right checks"], ["Memory limit", "- old 20-bit physical model", "+ larger address space / segment limits"],
    ["Mental model", "- chmod 777 / privileged", "+ private/protected + runtime enforcement"],
  ],
  flows: [
    { title: "Real Mode access flow", nodes: ["Instruction wants memory", "Segment register", "Segment base", "Physical address", "Memory access directly"], arrows: ["↓", "↓ ×10H", "↓ + offset", "↓"], tones: ["", "", "", "ok-node", "bad-node"] },
    { title: "Protected Mode access flow", nodes: ["Instruction wants memory", "Segment selector", "GDT / LDT descriptor", "Check limit / privilege / rights", "Base + offset", "Allowed → memory access"], arrows: ["↓", "↓", "↓", "↓", "↓"], tones: ["", "", "", "", "ok-node", "ok-node"] },
  ],
  compare: { title: "Same request, different handling", segmentLabel: "Segment / selector (hex)", offsetLabel: "Offset (hex)", initialSegment: "1234", initialOffset: "0020", action: "Compare access" },
  exam: { title: "Exam answer version", question: "Q: What is the difference between Real Mode and Protected Mode?", realLabel: "Real Mode:", real: "uses segment:offset addressing where the segment value directly contributes to the physical address. It provides almost no memory protection.", protectedLabel: "Protected Mode:", protected: "uses segment selectors and descriptor tables such as GDT/LDT. The CPU checks segment limits, privilege levels, and access rights before allowing memory access.", hookPrefix: "Short memory hook:", hookReal: "Real = direct segment value", hookProtected: "Protected = selector → descriptor → check" },
});
