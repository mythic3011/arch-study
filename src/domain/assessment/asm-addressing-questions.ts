/**
 * Assembly addressing-mode questions in the two Test 1 styles:
 *  - independent: each instruction starts from the initial registers (Test 1A/1B);
 *  - dependent: instructions J, K, L run in order and each uses the previous
 *    result (2023/24 Q1a).
 * Fully generated from the injected RandomSource; pure.
 */
import type { RandomSource } from "@domain/shared/numbers";
import { hexOf, type CalcField, type CalcQuestion, type ContextBlock } from "./calc-question";

export const ASM_MODES = [
  "Immediate addressing",
  "Register addressing",
  "Direct addressing",
  "Register-indirect addressing",
  "Based addressing",
  "Index addressing",
  "Based-index addressing",
] as const;
export type AsmMode = (typeof ASM_MODES)[number];

const REGISTER_DESTINATIONS = ["AX", "AH", "AL"] as const;

export type Destination = { readonly type: "reg"; readonly name: (typeof REGISTER_DESTINATIONS)[number] } | { readonly type: "mem"; readonly physical: number };

export interface Step {
  readonly text: string;
  readonly mode: AsmMode;
  readonly destination: Destination;
  /** Data held by the destination afterwards. */
  readonly data: number;
  readonly width: 8 | 16;
}

const SEGMENT_POOL = [0x0100, 0x0200, 0x0300, 0x1000, 0x2000, 0x3000, 0x4000, 0xff00] as const;

function distinctSegments(random: RandomSource): [number, number, number] {
  const chosen: number[] = [];
  while (chosen.length < 3) {
    const candidate = SEGMENT_POOL[random.int(0, SEGMENT_POOL.length - 1)];
    if (candidate !== undefined && !chosen.includes(candidate)) chosen.push(candidate);
  }
  return chosen as [number, number, number];
}

/** Lazily generated memory shown as aligned 16-byte rows. */
function createMemory(random: RandomSource) {
  const rows = new Map<number, number[]>();
  const rowOf = (address: number): number[] => {
    const base = address - (address % 16);
    let row = rows.get(base);
    if (row === undefined) {
      row = Array.from({ length: 16 }, () => random.int(0, 255));
      rows.set(base, row);
    }
    return row;
  };
  const byte = (address: number): number => rowOf(address)[address % 16] as number;
  const block = (): ContextBlock => ({
    type: "table",
    head: ["Physical address", ...Array.from({ length: 16 }, (_, i) => `+${hexOf(i)}`)],
    rows: [...rows.entries()].sort(([a], [b]) => a - b).map(([base, row]) => [`${hexOf(base, 5)}H - ${hexOf(base + 15, 5)}H`, ...row.map((b) => hexOf(b, 2))]),
  });
  return { byte, block };
}

const word = (read: (address: number) => number, address: number): number => read(address) | (read(address + 1) << 8);

function stepFields(tag: string, step: Step): CalcField[] {
  const width = step.width === 8 ? 2 : 4;
  const destDisplay = step.destination.type === "reg" ? step.destination.name : `${hexOf(step.destination.physical, 5)}H`;
  return [
    { key: `${tag}-mode`, label: `${tag}. ${step.text}: mode`, match: { kind: "choice", value: step.mode, options: ASM_MODES }, display: step.mode },
    step.destination.type === "reg"
      ? { key: `${tag}-dest`, label: `${tag}. destination register`, match: { kind: "choice", value: step.destination.name, options: REGISTER_DESTINATIONS }, display: destDisplay }
      : { key: `${tag}-dest`, label: `${tag}. destination physical address (hex)`, match: { kind: "hex", value: step.destination.physical }, display: destDisplay },
    { key: `${tag}-data`, label: `${tag}. data in destination (hex)`, match: { kind: "hex", value: step.data }, display: `${hexOf(step.data, width)}H` },
  ];
}

const registerLine = (entries: readonly [string, number][]): string => entries.map(([name, value]) => `${name} = ${hexOf(value, 4)}H`).join(", ");

/* ---------- independent version ---------- */

export function createAsmIndependentQuestion(random: RandomSource): CalcQuestion {
  const [ds, , ss] = distinctSegments(random);
  const ax = random.int(0, 0xffff);
  const bx = random.int(1, 7) * 2;
  const index = random.int(1, 7) * 2;
  const indexName = random.int(0, 1) === 0 ? "DI" : "SI";
  const bp = random.int(1, 7) * 2;
  const immediate = random.int(0x100, 0xffff);
  const indexDisp = random.int(1, 8);
  const storeDisp = random.int(1, 8);
  const direct = random.int(0, 14);
  const memory = createMemory(random);
  const dsBase = ds * 16;

  const steps: Step[] = [
    { text: `MOV AX, ${hexOf(immediate)}H`, mode: "Immediate addressing", destination: { type: "reg", name: "AX" }, data: immediate, width: 16 },
    { text: `MOV AX, [${indexName} + ${hexOf(indexDisp)}H]`, mode: "Index addressing", destination: { type: "reg", name: "AX" }, data: word(memory.byte, dsBase + index + indexDisp), width: 16 },
    { text: `MOV AX, [BX][${indexName}]`, mode: "Based-index addressing", destination: { type: "reg", name: "AX" }, data: word(memory.byte, dsBase + bx + index), width: 16 },
    { text: `MOV ${hexOf(storeDisp)}H[BP], AX`, mode: "Based addressing", destination: { type: "mem", physical: ss * 16 + bp + storeDisp }, data: ax, width: 16 },
    { text: `MOV AH, [${hexOf(direct)}H]`, mode: "Direct addressing", destination: { type: "reg", name: "AH" }, data: memory.byte(dsBase + direct), width: 8 },
  ];
  const fields = steps.flatMap((step, i) => stepFields(String.fromCharCode(97 + i), step));
  const ahLoaded = steps[4]?.data ?? 0;
  const axAfter = (ahLoaded << 8) | (ax & 0xff);
  fields.push({ key: "e-ax", label: "e. AX after execution (hex)", match: { kind: "hex", value: axAfter }, display: `${hexOf(axAfter, 4)}H` });
  return {
    kind: "asm-independent",
    prompt: `Table shows some memory of an 8086 system. ${registerLine([["AX", ax], ["BX", bx], [indexName, index], ["BP", bp], ["DS", ds], ["SS", ss]])}. Find the addressing mode, the destination (register, or physical address if memory) and the data in the destination after each instruction. The instructions are independent of each other: each starts from the registers above.`,
    blocks: [
      memory.block(),
      { type: "code", lines: steps.map((s, i) => `(${String.fromCharCode(97 + i)}) ${s.text}`) },
    ],
    fields,
  };
}

/* ---------- dependent version ---------- */

export interface DependentSpec {
  readonly ax: number;
  readonly bx: number;
  readonly bp: number;
  readonly ds: number;
  readonly es: number;
  readonly ss: number;
  readonly load: "AH" | "AL";
  readonly direct: number;
  readonly op: "ADD" | "SUB";
  /** Explicit segment override on the store, or null for the default segment of the base register. */
  readonly override: "ES" | null;
  readonly base: "BP" | "BX";
  readonly disp: number;
}

export function solveDependent(spec: DependentSpec, readByte: (physical: number) => number): Step[] {
  const loaded = readByte(spec.ds * 16 + spec.direct);
  const axAfterJ = spec.load === "AH" ? (loaded << 8) | (spec.ax & 0xff) : (spec.ax & 0xff00) | loaded;
  const axAfterK = (spec.op === "ADD" ? axAfterJ + spec.bx : axAfterJ - spec.bx) & 0xffff;
  const segment = spec.override === "ES" ? spec.es : spec.base === "BP" ? spec.ss : spec.ds;
  const baseValue = spec.base === "BP" ? spec.bp : spec.bx;
  return [
    { text: `MOV ${spec.load}, [${hexOf(spec.direct)}H]`, mode: "Direct addressing", destination: { type: "reg", name: spec.load }, data: loaded, width: 8 },
    { text: `${spec.op} AX, BX`, mode: "Register addressing", destination: { type: "reg", name: "AX" }, data: axAfterK, width: 16 },
    {
      text: `MOV ${spec.override === null ? "" : `${spec.override}:`}[${spec.base} + ${hexOf(spec.disp)}H], AX`,
      mode: "Based addressing",
      destination: { type: "mem", physical: segment * 16 + baseValue + spec.disp },
      data: axAfterK,
      width: 16,
    },
  ];
}

export function createAsmDependentQuestion(random: RandomSource): CalcQuestion {
  const [ds, es, ss] = distinctSegments(random);
  const spec: DependentSpec = {
    ax: random.int(0, 0xffff),
    bx: random.int(0x100, 0xffff),
    bp: random.int(1, 7) * 2,
    ds,
    es,
    ss,
    load: random.int(0, 1) === 0 ? "AH" : "AL",
    direct: random.int(0, 14),
    op: random.int(0, 1) === 0 ? "ADD" : "SUB",
    override: random.int(0, 1) === 0 ? "ES" : null,
    base: "BP",
    disp: random.int(1, 8),
  };
  const memory = createMemory(random);
  const steps = solveDependent(spec, memory.byte);
  const names = ["J", "K", "L"];
  const fields = steps.flatMap((step, i) => stepFields(names[i] as string, step));
  return {
    kind: "asm-dependent",
    prompt: `Table shows some memory of an 8086 system. ${registerLine([["AX", spec.ax], ["BX", spec.bx], ["BP", spec.bp], ["DS", spec.ds], ["ES", spec.es], ["SS", spec.ss]])}. Some program code is shown. Find the addressing mode, the destination and the data in the destination after (J) instruction J, (K) instruction K once J has executed, and (L) instruction L once J and K have executed.`,
    blocks: [memory.block(), { type: "code", lines: ["…", ...steps.map((s, i) => `${s.text.padEnd(28)} ; Instruction ${names[i]}`), "…"] }],
    fields,
  };
}
