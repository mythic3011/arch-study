import type { StepContract } from "@lib/contracts/presentation";
import type { AddressingModeId } from "@domain/shared/addressing-modes";
import type { MemoryWidthRegister, RegisterFamilyName } from "@domain/shared/register-family";

export type AddressingMode = AddressingModeId;

export type AddressingKind =
  | "imm16"
  | "imm8"
  | "ah8"
  | "eax32"
  | "reg16"
  | "reg8"
  | "direct8"
  | "direct16"
  | "based16"
  | "index16"
  | "bidx16"
  | "overflow8"
  | "overflow16";

export type ImmediateWidthBits = 8 | 16 | 32;

export type MemoryOperandForm = "disp" | "bx+disp" | "di+disp" | "bx+di";

export type AddressingSource =
  | { readonly type: "immediate"; readonly bits: ImmediateWidthBits; readonly overflow?: boolean }
  | { readonly type: "register"; readonly name: string }
  | { readonly type: "memory"; readonly form: MemoryOperandForm };

export interface AddressingQuestionDefinition {
  readonly mode: AddressingMode;
  readonly destination: string;
  readonly kind: AddressingKind;
  readonly source: AddressingSource;
  readonly sourceValue?: number;
}

export interface AddressingQuestion extends AddressingQuestionDefinition {
  readonly immediate8: number;
  readonly immediate16: number;
  readonly immediate32: number;
  readonly displacement: number;
  readonly instruction: string;
}

export interface AddressingAnswer {
  readonly selectedMode: AddressingMode | "";
  readonly rax: string;
  readonly bx: string;
  readonly di: string;
  readonly ds: string;
}

export interface AddressingGrade {
  readonly tone: "ok" | "bad";
  readonly message: string;
}

export interface RegisterPartChange {
  readonly name: Exclude<RegisterFamilyName, "RAX">;
  readonly width: number;
  readonly before: string;
  readonly after: string;
}

export interface AddressingResult {
  readonly grade: AddressingGrade;
  readonly steps: readonly StepContract[];
  readonly beforeRax: string;
  readonly afterRax: string;
  readonly registerParts: readonly RegisterPartChange[];
}

export type MemoryRegister = MemoryWidthRegister;

export interface MemoryWidthQuestion {
  readonly register: MemoryRegister;
  readonly startAddress: string;
  readonly memoryBytes: string;
}

export interface MemoryWidthAnswer {
  readonly register: MemoryRegister;
  readonly value: string;
  readonly bytesUsed: readonly number[];
  readonly steps: readonly StepContract[];
}

export interface AssessmentError {
  readonly error: string;
}
