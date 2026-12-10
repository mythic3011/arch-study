/**
 * Test 1 "array" addressing pattern: a DW array declared in the data segment is
 * read with direct, indexed (ARR[SI]) and based-indexed (ARR[BX+SI]) operands.
 * Pure; all randomness comes from the injected RandomSource.
 */
import type { RandomSource } from "@domain/shared/numbers";
import { hexOf, type CalcField, type CalcQuestion } from "./calc-question";

export const ARRAY_ADDRESSING_MODES = [
  "Direct addressing",
  "Indexed addressing",
  "Based-indexed addressing",
] as const;

export function createArrayAddressingQuestion(random: RandomSource): CalcQuestion {
  const length = random.int(6, 8);
  const words = Array.from({ length }, () => random.int(0x0100, 0xffff));
  const ds = random.int(0x10, 0x90) * 0x100;
  const base = random.int(0, 8) * 0x10;
  const siIndex = random.int(1, length - 2);
  const bxIndex = random.int(0, Math.max(0, length - 2 - siIndex));
  const si = siIndex * 2;
  const bx = bxIndex * 2;
  const wordAt = (byteOffset: number): number => words[byteOffset / 2] ?? 0;

  const cases = [
    { text: "MOV AX, ARR", mode: ARRAY_ADDRESSING_MODES[0], ea: base, value: wordAt(0) },
    { text: "MOV AX, ARR[SI]", mode: ARRAY_ADDRESSING_MODES[1], ea: base + si, value: wordAt(si) },
    { text: "MOV AX, ARR[BX+SI]", mode: ARRAY_ADDRESSING_MODES[2], ea: base + bx + si, value: wordAt(bx + si) },
  ] as const;

  const fields: CalcField[] = [];
  cases.forEach((c, i) => {
    const tag = String.fromCharCode(97 + i);
    fields.push({ key: `mode${tag}`, label: `${tag}. ${c.text}: mode`, match: { kind: "choice", value: c.mode, options: ARRAY_ADDRESSING_MODES }, display: c.mode });
    fields.push({ key: `pa${tag}`, label: `${tag}. ${c.text}: physical address (hex)`, match: { kind: "hex", value: ds * 16 + c.ea }, display: `${hexOf(ds * 16 + c.ea, 5)}H` });
    fields.push({ key: `ax${tag}`, label: `${tag}. ${c.text}: AX (hex)`, match: { kind: "hex", value: c.value }, display: `${hexOf(c.value, 4)}H` });
  });
  fields.push({ key: "size", label: "Array size in bytes (decimal)", match: { kind: "int", value: length * 2 }, display: String(length * 2) });
  fields.push({ key: "last", label: "Offset of the last element (hex)", match: { kind: "hex", value: base + (length - 1) * 2 }, display: `${hexOf(base + (length - 1) * 2, 4)}H` });

  return {
    kind: "array-addressing",
    prompt: `An 8086 data segment holds the word array ARR, which starts at offset ${hexOf(base, 4)}H (ARR = ${hexOf(base, 4)}H). DS = ${hexOf(ds, 4)}H, SI = ${hexOf(si, 4)}H and BX = ${hexOf(bx, 4)}H (byte offsets, so SI = 2 × element index). Each instruction runs on these initial values. Give the addressing mode, the physical address accessed and AX afterwards.`,
    blocks: [
      { type: "code", lines: [`ARR DW ${words.map((w) => `${hexOf(w, 4)}H`).join(", ")}`] },
      { type: "table", head: ["Index", ...words.map((_, i) => String(i))], rows: [["Offset", ...words.map((_, i) => `${hexOf(base + i * 2, 4)}H`)], ["Word", ...words.map((w) => `${hexOf(w, 4)}H`)]] },
    ],
    fields,
  };
}
