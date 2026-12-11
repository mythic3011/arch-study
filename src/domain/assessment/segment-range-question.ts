/**
 * Protected-mode segment range question (past-paper Q1b): from the segment
 * register value find the selector and which descriptor table it names (TI
 * bit), then read the segment's start and end linear addresses from its
 * descriptor, and translate one offset. Fully generated from the injected
 * RandomSource; pure.
 *
 * 80286 selector: bits 15..3 = descriptor index, bit 2 = TI (0 = GDT,
 * 1 = LDT), bits 1..0 = RPL. Descriptor bytes 7..0: 0000, access, base
 * B23-B16, base B15-B0, limit. Segment range = base .. base + limit.
 */
import { descriptorLayoutFigure } from "@domain/figures/figure-spec";
import type { RandomSource } from "@domain/shared/numbers";
import { hexOf, type CalcField, type CalcQuestion } from "./calc-question";

export function createSegmentRangeQuestion(random: RandomSource): CalcQuestion {
  const segmentRegister = random.int(0x0100, 0xffff);
  const selector = Math.floor(segmentRegister / 8);
  const table = Math.floor(segmentRegister / 4) % 2 === 1 ? "LDT" : "GDT";
  const access = [0x92, 0x92, 0x9a, 0xb2][random.int(0, 3)] as number;
  const baseHigh = random.int(0, 0x7f);
  const baseLow = random.int(0, 0xff) * 0x100;
  const limit = random.int(1, 0xff) * 0x10 + 0xf;
  const base = baseHigh * 0x10000 + baseLow;
  const offset = random.int(0, limit);
  const descriptor = `0000 ${hexOf(access, 2)}${hexOf(baseHigh, 2)} ${hexOf(baseLow, 4)} ${hexOf(limit, 4)}`;
  const fields: CalcField[] = [
    { key: "selector", label: "Selector (hex)", match: { kind: "hex", value: selector }, display: `${hexOf(selector, 4)}H` },
    { key: "table", label: "Descriptor table (TI bit)", match: { kind: "choice", value: table, options: ["GDT", "LDT"] }, display: table },
    { key: "start", label: "Segment start address (hex)", match: { kind: "hex", value: base }, display: `${hexOf(base, 6)}H` },
    { key: "end", label: "Segment end address (hex)", match: { kind: "hex", value: base + limit }, display: `${hexOf(base + limit, 6)}H` },
    { key: "linear", label: `Linear address for offset ${hexOf(offset, 4)}H (hex)`, match: { kind: "hex", value: base + offset }, display: `${hexOf(base + offset, 6)}H` },
  ];
  return {
    kind: "segment-range",
    prompt: `An 80286 instruction accesses memory through a segment register holding ${hexOf(segmentRegister, 4)}H. (1) Find the selector (the first 13 bits) and the descriptor table named by the TI bit (bit 2: 0 = GDT, 1 = LDT). (2) The descriptor of the selector is ${descriptor} (hex; bytes 7..0 = 0000, access right, base B23-B16, base B15-B0, limit; see Fig. 1). Give the start and end address of the segment (start = base, end = base + limit). (3) Give the linear address when the offset is ${hexOf(offset, 4)}H.`,
    blocks: [{ type: "figure", figure: descriptorLayoutFigure() }],
    fields,
  };
}
