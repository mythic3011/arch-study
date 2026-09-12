export const descriptorExample = Object.freeze({
  segmentRegister: "ACBD",
  descriptor: "00009201FF0000D0",
  offset: "02",
});

export const pagingExample = Object.freeze({
  linearAddress: "000CA004",
  pageDirectoryBase: "2000",
  pageDirectoryEntry: "00003003",
  pageTableEntry: "00112003",
});

export const descriptorTypeDescriptions = Object.freeze([
  "read-only",
  "read-only accessed",
  "read/write",
  "read/write accessed",
  "expand-down RO",
  "expand-down RO acc",
  "expand-down RW",
  "expand-down RW acc",
]);

export const descriptorPane = Object.freeze({
  inputTitle: "Input",
  resultTitle: "Step-by-step decode",
  segmentLabel: "Segment register (hex, 16-bit)",
  segmentPlaceholder: "ACBD",
  descriptorLabel: "Descriptor (16 hex chars = 8 bytes)",
  descriptorPlaceholder: "00009201FF0000D0",
  offsetLabel: "Offset register (hex)",
  offsetPlaceholder: "02",
  submitLabel: "Decode",
  exampleLabel: "Load Test 1 example",
  hint: "Descriptor byte layout (80286): [B7=Base31-24][B6=0][B5=AccessRights][B4=Base23-16][B3-B2=Base15-0][B1-B0=Limit15-0]",
  accessBitsTitle: "Access rights byte bits",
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
});
