/**
 * Real-mode interrupt vector variants (past-paper Q2a): INT nn to its IVT
 * address and ISR, and a device placing its vector number on pins D7..D0.
 * Fully generated from the injected RandomSource; pure.
 *
 * Real-mode IVT sits at physical 0. Vector n occupies bytes 4n..4n+3 holding
 * IP (low byte first, then high) and then CS (low byte first, then high).
 * The ISR entry is CS * 16 + IP.
 */
import type { RandomSource } from "@domain/shared/numbers";
import { hexOf, type CalcField, type CalcQuestion } from "./calc-question";

function intInstructionQuestion(random: RandomSource): CalcQuestion {
  const vector = random.int(0x10, 0xff);
  const address = vector * 4;
  const ip = random.int(0x0100, 0xffff);
  const cs = random.int(0x0100, 0xf000);
  const bytes = [ip & 0xff, ip >> 8, cs & 0xff, cs >> 8];
  const isr = cs * 16 + ip;
  const fields: CalcField[] = [
    { key: "ivt", label: "Physical address of the vector (hex)", match: { kind: "hex", value: address }, display: `${hexOf(address, 5)}H` },
    { key: "logical", label: "Logical address 0000:offset, offset (hex)", match: { kind: "hex", value: address }, display: `${hexOf(address, 4)}H` },
    { key: "ip", label: "IP of the ISR (hex)", match: { kind: "hex", value: ip }, display: `${hexOf(ip, 4)}H` },
    { key: "cs", label: "CS of the ISR (hex)", match: { kind: "hex", value: cs }, display: `${hexOf(cs, 4)}H` },
    { key: "isr", label: "Physical address of the ISR (hex)", match: { kind: "hex", value: isr }, display: `${hexOf(isr, 5)}H` },
  ];
  return {
    kind: "interrupt-variants",
    prompt: `An 8086 executes INT ${hexOf(vector, 2)}H in real mode (the interrupt vector table starts at physical address 0 and every vector takes 4 bytes: IP then CS, low byte first). (1) Give the physical address of the vector and its logical address as 0000:offset. (2) The four bytes stored there are shown below; give the IP and CS of the interrupt service routine and its physical address (CS x 16 + IP).`,
    blocks: [
      {
        type: "table",
        head: ["Memory address", "Content"],
        rows: bytes.map((value, i) => [`${hexOf(address + i, 5)}H`, `${hexOf(value, 2)}H`]),
      },
    ],
    fields,
  };
}

function pinsQuestion(random: RandomSource): CalcQuestion {
  const vector = random.int(0x10, 0xff);
  const address = vector * 4;
  const pins = Array.from({ length: 8 }, (_, i) => `D${7 - i} = ${(vector >> (7 - i)) & 1}`).join(", ");
  const fields: CalcField[] = [
    { key: "vector", label: "Vector number (hex)", match: { kind: "hex", value: vector }, display: `${hexOf(vector, 2)}H` },
    ...[0, 1, 2, 3].map((i): CalcField => ({
      key: `byte${i}`,
      label: `Physical address of vector byte ${i} (hex)`,
      match: { kind: "hex", value: address + i },
      display: `${hexOf(address + i, 5)}H`,
    })),
  ];
  return {
    kind: "interrupt-variants",
    prompt: `After the interrupt acknowledge cycle the interrupting device places its 8-bit vector number on the data pins: ${pins}. In real mode the interrupt vector table starts at physical address 0 and every vector takes 4 bytes. (1) What is the vector number? (2) Give the physical addresses of the 4 bytes of its vector.`,
    blocks: [],
    fields,
  };
}

export function createInterruptVariantsQuestion(random: RandomSource): CalcQuestion {
  return random.int(0, 1) === 0 ? intInstructionQuestion(random) : pinsQuestion(random);
}
