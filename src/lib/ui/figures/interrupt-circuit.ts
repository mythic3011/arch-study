/**
 * Geometry for the interrupt circuit figure (Figure 1 / Figure 4), generated
 * from an EncoderDefinition: interrupt register, mask register, one AND gate
 * per device, the priority encoder, the 8-bit vector register and the CPU.
 * Pure: the Svelte component only draws what this returns.
 */
import type { EncoderDefinition } from "@domain/interrupts/encoder";

export type Point = readonly [number, number];

export interface CircuitBox {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
  readonly role: "interrupt" | "mask" | "encoder" | "vector" | "cpu";
  readonly text?: string;
}

export interface CircuitText {
  readonly x: number;
  readonly y: number;
  readonly text: string;
  readonly anchor: "start" | "middle" | "end";
  readonly role: "title" | "label" | "pin" | "caption" | "cell";
}

export interface CircuitWire {
  readonly points: readonly Point[];
  readonly arrow: boolean;
}

export interface CircuitLayout {
  readonly width: number;
  readonly height: number;
  readonly boxes: readonly CircuitBox[];
  readonly gates: readonly Point[];
  readonly wires: readonly CircuitWire[];
  readonly texts: readonly CircuitText[];
}

const REG_X = 20;
const REG_W = 48;
const CELL_H = 36;
const GATE_X = 160;
const GATE_HALF = 13;
const ENC_X = 230;
const ENC_W = 90;
const VEC_X = 420;
const VEC_W = 44;
const VEC_H = 22;
const VEC_CELLS = 8;
const CPU_X = 560;
const CPU_W = 96;

export const gatePath = ([x, y]: Point): string =>
  `M ${x} ${y - GATE_HALF} H ${x + 14} A ${GATE_HALF} ${GATE_HALF} 0 0 1 ${x + 14} ${y + GATE_HALF} H ${x} Z`;

export function interruptCircuitLayout(definition: EncoderDefinition): CircuitLayout {
  const n = definition.devices.length;
  const m = definition.outputs.length;
  const boxes: CircuitBox[] = [];
  const texts: CircuitText[] = [];
  const wires: CircuitWire[] = [];
  const gates: Point[] = [];

  const intY = 60;
  const maskY = intY + n * CELL_H + 50;
  const cy = (i: number): number => intY + i * CELL_H + CELL_H / 2;
  const my = (i: number): number => maskY + i * CELL_H + CELL_H / 2;

  texts.push({ x: REG_X, y: intY - 10, text: "Interrupt register", anchor: "start", role: "title" });
  texts.push({ x: REG_X, y: maskY - 10, text: "Mask register (0: masked)", anchor: "start", role: "title" });
  definition.devices.forEach((name, i) => {
    boxes.push({ x: REG_X, y: intY + i * CELL_H, w: REG_W, h: CELL_H, role: "interrupt", text: name });
    const maskBit = definition.mask[i];
    if (maskBit === undefined) throw new Error(`Encoder ${definition.id}: no mask bit for ${name}`);
    boxes.push({ x: REG_X, y: maskY + i * CELL_H, w: REG_W, h: CELL_H, role: "mask", text: String(maskBit) });
    gates.push([GATE_X, cy(i)]);
    const riser = 84 + i * 14;
    wires.push({ points: [[REG_X + REG_W, cy(i) - 7], [GATE_X, cy(i) - 7]], arrow: false });
    wires.push({ points: [[REG_X + REG_W, my(i)], [riser, my(i)], [riser, cy(i) + 7], [GATE_X, cy(i) + 7]], arrow: false });
    wires.push({ points: [[GATE_X + 14 + GATE_HALF, cy(i)], [ENC_X, cy(i)]], arrow: false });
    texts.push({ x: ENC_X + 6, y: cy(i) + 4, text: name, anchor: "start", role: "pin" });
  });

  const encY = intY - 10;
  const encH = n * CELL_H + 20;
  boxes.push({ x: ENC_X, y: encY, w: ENC_W, h: encH, role: "encoder" });
  texts.push({ x: ENC_X + ENC_W / 2, y: encY - 8, text: "Priority encoder", anchor: "middle", role: "title" });
  const pins = [...definition.outputs, "V"];
  const oy = (k: number): number => encY + ((k + 1) * encH) / (pins.length + 1);
  pins.forEach((pin, k) => texts.push({ x: ENC_X + ENC_W - 6, y: oy(k) + 4, text: pin, anchor: "end", role: "pin" }));

  const vecY = 40;
  const vcy = (k: number): number => vecY + k * VEC_H + VEC_H / 2;
  texts.push({ x: VEC_X + VEC_W / 2, y: vecY - 8, text: "Vector register (LSB at top)", anchor: "middle", role: "title" });
  for (let k = 0; k < VEC_CELLS; k += 1) {
    boxes.push({ x: VEC_X, y: vecY + k * VEC_H, w: VEC_W, h: VEC_H, role: "vector", text: definition.outputs[k] ?? "0" });
  }
  definition.outputs.forEach((_, k) => {
    const riser = 350 + k * 14;
    wires.push({ points: [[ENC_X + ENC_W, oy(k)], [riser, oy(k)], [riser, vcy(k)], [VEC_X, vcy(k)]], arrow: true });
  });
  const vecBottom = vecY + VEC_CELLS * VEC_H;

  const intrY = vecBottom + 30;
  const vRiser = 350 + m * 14 + 14;
  wires.push({ points: [[ENC_X + ENC_W, oy(m)], [vRiser, oy(m)], [vRiser, intrY], [CPU_X, intrY]], arrow: true });
  texts.push({ x: vRiser + 8, y: intrY - 6, text: "Interrupt to CPU", anchor: "start", role: "label" });

  const cpuY = intrY - 20;
  const cpuH = 100;
  boxes.push({ x: CPU_X, y: cpuY, w: CPU_W, h: cpuH, role: "cpu" });
  texts.push({ x: CPU_X + CPU_W / 2, y: cpuY + cpuH - 14, text: definition.cpu, anchor: "middle", role: "title" });
  texts.push({ x: CPU_X + 6, y: intrY + 4, text: "INTR", anchor: "start", role: "pin" });
  texts.push({ x: CPU_X + 6, y: intrY + 34, text: "NMI", anchor: "start", role: "pin" });
  wires.push({ points: [[CPU_X - 24, intrY + 30], [CPU_X, intrY + 30]], arrow: false });
  const intaX = CPU_X + CPU_W - 22;
  texts.push({ x: intaX, y: cpuY + 14, text: "INTA", anchor: "middle", role: "pin" });
  wires.push({ points: [[intaX, cpuY], [intaX, vcy(6)], [VEC_X + VEC_W, vcy(6)]], arrow: true });
  texts.push({ x: VEC_X + VEC_W + 6, y: vcy(6) - 6, text: "Interrupt acknowledge from CPU", anchor: "start", role: "label" });

  wires.push({ points: [[VEC_X + VEC_W, vcy(1)], [VEC_X + VEC_W + 90, vcy(1)]], arrow: true });
  texts.push({ x: VEC_X + VEC_W + 6, y: vcy(1) - 6, text: "To data bus", anchor: "start", role: "label" });

  const bottom = Math.max(maskY + n * CELL_H, cpuY + cpuH);
  texts.push({ x: 340, y: bottom + 30, text: definition.figureCaption, anchor: "middle", role: "caption" });
  return { width: 680, height: bottom + 44, boxes, gates, wires, texts };
}
