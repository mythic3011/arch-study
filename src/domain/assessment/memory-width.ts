import type { StepContract } from "@lib/contracts/presentation";
import { formatHex, isHex, parseHex } from "../shared/numbers";
import type { AssessmentError, MemoryRegister, MemoryWidthAnswer, MemoryWidthQuestion } from "./types";

export interface MemoryWidthCopy {
  readonly invalidAddress: string;
  readonly invalidByte: string;
  readonly insufficientBytes: (register: string, needed: number, supplied: number) => string;
  readonly destinationStep: (register: string, bytes: number) => StepContract;
  readonly readStep: (address: number, byte: number, first: boolean) => StepContract;
  readonly combineStep: (bytes: readonly number[], result: string) => StepContract;
  readonly finalStep: (register: string, result: string) => StepContract;
}

interface WidthStrategy {
  readonly bytes: number;
}

/** Strategy pattern: the Question's destination register selects its byte-width strategy. */
export class MemoryWidthAssessmentService {
  constructor(
    private readonly widths: Readonly<Record<MemoryRegister, WidthStrategy>>,
    private readonly copy: MemoryWidthCopy,
  ) {}

  answer(question: MemoryWidthQuestion): MemoryWidthAnswer | AssessmentError {
    const address = question.startAddress.replace(/h$/i, "").trim();
    if (!isHex(address)) return { error: this.copy.invalidAddress };

    const tokens = question.memoryBytes.trim().split(/[\s,]+/).filter(Boolean);
    const bytes = tokens.map((token) => Number.parseInt(token, 16));
    if (bytes.some((byte) => Number.isNaN(byte) || byte < 0 || byte > 0xff)) {
      return { error: this.copy.invalidByte };
    }

    const needed = this.widths[question.register].bytes;
    if (bytes.length < needed) return { error: this.copy.insufficientBytes(question.register, needed, bytes.length) };

    const used = bytes.slice(0, needed);
    let value = 0n;
    used.forEach((byte, index) => { value |= BigInt(byte) << BigInt(8 * index); });
    const result = value.toString(16).toUpperCase().padStart(needed * 2, "0");
    const start = parseHex(address);
    const steps: StepContract[] = [this.copy.destinationStep(question.register, needed)];
    used.forEach((byte, index) => steps.push(this.copy.readStep(start + index, byte, index === 0)));
    steps.push(this.copy.combineStep(used, result), this.copy.finalStep(question.register, result));
    return { register: question.register, value: result, bytesUsed: used, steps };
  }
}
