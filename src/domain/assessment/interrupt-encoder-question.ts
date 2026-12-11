/**
 * 4-device priority-encoder interrupt question with a mask register (past
 * papers 2022/23 Q2a and 2018/19 Q10). A truth table (D3..D0 -> A0 A1 V)
 * hides the device priority; a mask register (0 = masked) gates the requests.
 * The student reads the priority order from the table, finds a device's
 * real-mode interrupt service routine, and says which device is served when
 * several request at once under a mask. Fully generated from the injected
 * RandomSource; pure.
 *
 * Table row for the device of priority rank r: every higher-priority device is
 * 0, the device itself is 1, lower-priority devices are x. The vector number is
 * A1A0 with A0 as the least significant bit. Real-mode IVT: vector n sits at
 * 4n, IP then CS (low byte first); the ISR starts at CS * 16 + IP.
 */
import { encoderTableFigure, ivtDumpFigure } from "@domain/figures/figure-spec";
import { resolveEncoder, type Bit, type EncoderCell, type EncoderDefinition, type EncoderRow } from "@domain/interrupts/encoder";
import type { RandomSource } from "@domain/shared/numbers";
import { hexOf, type CalcField, type CalcQuestion } from "./calc-question";

const DEVICES = [3, 2, 1, 0] as const; // column order D3 D2 D1 D0
const TABLE_CAPTION = "Table 1";

function shuffled<T>(random: RandomSource, items: readonly T[]): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = random.int(0, i);
    [out[i], out[j]] = [out[j] as T, out[i] as T];
  }
  return out;
}

export function createInterruptEncoderQuestion(random: RandomSource): CalcQuestion {
  const priority = shuffled(random, [0, 1, 2, 3]); // highest priority first
  const vectorOf = shuffled(random, [0, 1, 2, 3]); // vector number per device index
  const rank = (device: number): number => priority.indexOf(device);

  const bit = (value: number): Bit => (value & 1 ? 1 : 0);
  const rows: EncoderRow[] = priority.map((device) => {
    const inputs = DEVICES.map((d): EncoderCell => (d === device ? "1" : rank(d) < rank(device) ? "0" : "x"));
    const vector = vectorOf[device] as number;
    return { inputs, outputs: { A0: bit(vector), A1: bit(vector >> 1) }, valid: 1 };
  });
  rows.push({ inputs: ["0", "0", "0", "0"], outputs: { A0: 0, A1: 0 }, valid: 0 });

  const memory = Array.from({ length: 16 }, () => random.int(0x10, 0xff));
  const target = random.int(0, 3);
  const vector = vectorOf[target] as number;
  const address = vector * 4;
  const ip = (memory[address + 1] as number) * 256 + (memory[address] as number);
  const cs = (memory[address + 3] as number) * 256 + (memory[address + 2] as number);
  const isr = cs * 16 + ip;

  // Masked simultaneous requests: at least two requests and at least one masked device.
  const mask: number[] = Array.from({ length: 4 }, () => random.int(0, 1));
  if (!mask.includes(0)) mask[random.int(0, 3)] = 0;
  const requesting = shuffled(random, [0, 1, 2, 3]).slice(0, random.int(2, 4)).sort((a, b) => b - a);
  const encoder: EncoderDefinition = {
    id: "generated-priority",
    cpu: "8086",
    devices: DEVICES.map((d) => `D${d}`),
    mask: DEVICES.map((d) => bit(mask[d] as number)),
    outputs: ["A0", "A1"],
    tableOutputs: ["A0", "A1"],
    rows,
    figureCaption: "Figure 1",
    tableCaption: TABLE_CAPTION,
    inputHeading: "Input",
  };
  const resolution = resolveEncoder(encoder, DEVICES.map((d) => requesting.includes(d)));
  const winner = resolution.valid ? resolution.contributors[0] : undefined;
  if (resolution.valid && (winner === undefined || resolution.contributors.length !== 1)) {
    throw new Error(`Generated encoder matched ${resolution.contributors.length} devices; expected exactly one`);
  }
  const served = winner === undefined ? undefined : Number(winner.slice(1));
  const maskText = DEVICES.map((d) => mask[d]).join("");

  const fields: CalcField[] = [
    { key: "priority", label: "Device priority, highest first (e.g. D2 D0 D1 D3)", match: { kind: "sequenceList", values: [priority.map((d) => `D${d}`).join(",")] }, display: priority.map((d) => `D${d}`).join(" > ") },
    { key: "vector", label: `Vector number of D${target} (decimal)`, match: { kind: "int", value: vector }, display: String(vector) },
    { key: "ivt", label: `Physical address of the vector of D${target} (hex)`, match: { kind: "hex", value: address }, display: `${hexOf(address, 4)}H` },
    { key: "ip", label: `IP of the ISR of D${target} (hex)`, match: { kind: "hex", value: ip }, display: `${hexOf(ip, 4)}H` },
    { key: "cs", label: `CS of the ISR of D${target} (hex)`, match: { kind: "hex", value: cs }, display: `${hexOf(cs, 4)}H` },
    { key: "isr", label: `Starting address of the ISR of D${target} (hex)`, match: { kind: "hex", value: isr }, display: `${hexOf(isr, 5)}H` },
    {
      key: "served",
      label: "Device served first under the mask",
      match: { kind: "choice", value: served === undefined ? "None" : `D${served}`, options: ["D3", "D2", "D1", "D0", "None"] },
      display: served === undefined ? "None" : `D${served}`,
    },
  ];
  return {
    kind: "interrupt-encoder",
    prompt: `Four devices D3..D0 are connected to a priority encoder (${TABLE_CAPTION}). The encoder output A1A0 (A0 is the least significant bit) is the interrupt vector number, and V = 1 shows that a request is active. (1) Determine the priority of the devices. (2) The system runs in real mode (the interrupt vector table starts at physical address 0 and every vector takes 4 bytes: IP then CS, low byte first). Memory from address 0000H is shown. If only D${target} requests an interrupt, find the starting address of its interrupt service routine. (3) The mask register for D3..D0 is ${maskText} (1 = enabled, 0 = masked; a masked device is ignored). Devices ${requesting.map((d) => `D${d}`).join(", ")} request at the same time. Which device is served first?`,
    blocks: [
      { type: "figure", figure: encoderTableFigure(encoder) },
      { type: "figure", figure: ivtDumpFigure(memory, "Memory from address 0000H (hexadecimal)") },
    ],
    fields,
  };
}
