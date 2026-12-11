import type { StepContract } from "@lib/contracts/presentation";
import { formatHex, parseHex, RandomSource } from "@domain/shared/numbers";
import { combineLittleEndianWord } from "@domain/shared/little-endian";
import { physicalAddress20 } from "@domain/shared/real-mode";
import { registerPartSlices, writeRegisterSlice } from "@domain/shared/register-family";
import { asWord16 } from "@domain/shared/words";
import type {
  AddressingAnswer,
  AddressingGrade,
  AddressingKind,
  AddressingQuestion,
  AddressingQuestionDefinition,
  AddressingResult,
  AddressingSource,
  MemoryOperandForm,
  RegisterPartChange,
} from "./types";

export interface AddressingCopy {
  readonly invalidRax: string;
  readonly gradeMissing: string;
  readonly gradeCorrect: (mode: string) => string;
  readonly gradeWrong: (selected: string, correct: string) => string;
  readonly decodeLabel: string;
  readonly decodeNote: string;
  readonly stepText: Readonly<Record<AddressingKind, readonly StepContract[] | ((context: ExecutionContext) => readonly StepContract[])>>;
  readonly memorySteps: (context: MemoryExecutionContext) => readonly StepContract[];
}

export interface ExecutionContext {
  readonly question: AddressingQuestion;
  readonly before: bigint;
  readonly bx: number;
  readonly di: number;
  readonly ds: number;
}

export interface MemoryExecutionContext extends ExecutionContext {
  readonly effectiveAddress: number;
  readonly physicalAddress: number;
  readonly bytes: number;
  readonly value: number;
}

interface ExecutionOutcome {
  readonly after: bigint;
  readonly steps: readonly StepContract[];
}

interface AddressingStrategy {
  execute(context: ExecutionContext, copy: AddressingCopy): ExecutionOutcome;
}

function hexByBits(value: number, bits: number): string {
  return `${formatHex(value, bits / 4)}H`;
}

interface OperandValues {
  readonly immediate8: number;
  readonly immediate16: number;
  readonly immediate32: number;
  readonly displacement: number;
}

function immediateValue(sourceBits: 8 | 16 | 32, values: OperandValues): number {
  if (sourceBits === 8) return values.immediate8;
  if (sourceBits === 16) return values.immediate16;
  return values.immediate32;
}

function memoryOperand(form: MemoryOperandForm, displacement: number): string {
  const disp = hexByBits(displacement, 16);
  const templates: Record<MemoryOperandForm, string> = {
    disp: `[${disp}]`,
    "bx+disp": `[BX + ${disp}]`,
    "di+disp": `[DI + ${disp}]`,
    "bx+di": "[BX + DI]",
  };
  return templates[form];
}

function formatOperand(source: AddressingSource, values: OperandValues): string {
  if (source.type === "immediate") return hexByBits(immediateValue(source.bits, values), source.bits);
  if (source.type === "register") return source.name;
  return memoryOperand(source.form, values.displacement);
}

/** The quiz is 16-bit only: wider destinations (EAX/RAX) are never asked. */
const WIDE_REGISTER = /^[RE][A-Z]{2}$/;

/** Factory Method: creates a complete randomized Question from a registry definition. */
export class AddressingQuestionFactory {
  private readonly definitions: readonly AddressingQuestionDefinition[];

  constructor(
    definitions: readonly AddressingQuestionDefinition[],
    private readonly random: RandomSource,
  ) {
    this.definitions = definitions.filter((definition) => !WIDE_REGISTER.test(definition.destination));
  }

  create(): AddressingQuestion {
    if (this.definitions.length === 0) throw new Error("Addressing question registry must not be empty");
    const definition = this.definitions[this.random.int(0, this.definitions.length - 1)];
    if (!definition) throw new Error("Addressing question registry must not be empty");

    const immediate8 = this.random.int(0, 0xff);
    let immediate16 = this.random.int(0, 0xffff);
    let immediate32 = this.random.int(0, 0xffffffff) >>> 0;
    const displacement = this.random.int(0, 0x1f);
    if (definition.source.type === "immediate" && definition.source.overflow) {
      if (definition.source.bits === 16) immediate16 = this.random.int(0x100, 0xffff);
      if (definition.source.bits === 32) immediate32 = this.random.int(0x10000, 0xffffff);
    }

    const values = { immediate8, immediate16, immediate32, displacement };
    return {
      ...definition,
      ...values,
      instruction: `MOV ${definition.destination}, ${formatOperand(definition.source, values)}`,
    };
  }
}

class ConfiguredStrategy implements AddressingStrategy {
  constructor(private readonly update: (context: ExecutionContext) => bigint) {}

  execute(context: ExecutionContext, copy: AddressingCopy): ExecutionOutcome {
    const configured = copy.stepText[context.question.kind];
    return {
      after: this.update(context),
      steps: typeof configured === "function" ? configured(context) : configured,
    };
  }
}

class MemoryStrategy implements AddressingStrategy {
  constructor(private readonly address: (context: ExecutionContext) => { effectiveAddress: number; bytes: number }) {}

  execute(context: ExecutionContext, copy: AddressingCopy): ExecutionOutcome {
    const { effectiveAddress, bytes } = this.address(context);
    const physicalAddress = physicalAddress20(context.ds, effectiveAddress);
    const low = physicalAddress & 0xff;
    const high = (physicalAddress >>> 8) & 0xff;
    const value = bytes === 1 ? low : combineLittleEndianWord(low, high);
    const details = { ...context, effectiveAddress, physicalAddress, bytes, value };
    const after = writeRegisterSlice(context.before, bytes === 1 ? "AL" : "AX", BigInt(value));
    return { after, steps: copy.memorySteps(details) };
  }
}

const strategies: Readonly<Record<AddressingKind, AddressingStrategy>> = {
  overflow8: new ConfiguredStrategy(({ before }) => before),
  overflow16: new ConfiguredStrategy(({ before }) => before),
  imm16: new ConfiguredStrategy(({ before, question }) => writeRegisterSlice(before, "AX", BigInt(question.immediate16))),
  imm8: new ConfiguredStrategy(({ before, question }) => writeRegisterSlice(before, "AL", BigInt(question.immediate8))),
  ah8: new ConfiguredStrategy(({ before, question }) => writeRegisterSlice(before, "AH", BigInt(question.immediate8))),
  eax32: new ConfiguredStrategy(({ question }) => writeRegisterSlice(0n, "EAX", BigInt(question.immediate32 >>> 0))),
  reg16: new ConfiguredStrategy(({ before, bx }) => writeRegisterSlice(before, "AX", BigInt(bx))),
  reg8: new ConfiguredStrategy(({ before, question }) => {
    if (question.sourceValue === undefined) throw new Error("Register source value is required");
    return writeRegisterSlice(before, "AL", BigInt(question.sourceValue));
  }),
  direct8: new MemoryStrategy(({ question }) => ({ effectiveAddress: question.displacement, bytes: 1 })),
  direct16: new MemoryStrategy(({ question }) => ({ effectiveAddress: question.displacement, bytes: 2 })),
  based16: new MemoryStrategy(({ question, bx }) => ({ effectiveAddress: asWord16(bx + question.displacement), bytes: 2 })),
  index16: new MemoryStrategy(({ question, di }) => ({ effectiveAddress: asWord16(di + question.displacement), bytes: 2 })),
  bidx16: new MemoryStrategy(({ bx, di }) => ({ effectiveAddress: asWord16(bx + di), bytes: 2 })),
};

/** Strategy pattern: delegates each instruction kind to its pure execution strategy. */
export class AddressingAssessmentService {
  constructor(private readonly copy: AddressingCopy) {}

  answer(question: AddressingQuestion, answer: AddressingAnswer): AddressingResult | { error: string } {
    const rawRax = answer.rax.replace(/^0x/i, "").trim();
    if (!/^[0-9a-fA-F]{1,16}$/.test(rawRax)) return { error: this.copy.invalidRax };

    const before = BigInt(`0x${rawRax}`);
    const context: ExecutionContext = {
      question,
      before,
      bx: asWord16(parseHex(answer.bx)),
      di: asWord16(parseHex(answer.di)),
      ds: asWord16(parseHex(answer.ds)),
    };
    const outcome = strategies[question.kind].execute(context, this.copy);
    const grade = this.grade(question, answer.selectedMode);
    return {
      grade,
      steps: [{ label: this.copy.decodeLabel, value: question.instruction, tone: "accent", note: this.copy.decodeNote }, ...outcome.steps],
      beforeRax: this.formatRax(before),
      afterRax: this.formatRax(outcome.after),
      registerParts: this.parts(before, outcome.after),
    };
  }

  private grade(question: AddressingQuestion, selected: AddressingAnswer["selectedMode"]): AddressingGrade {
    if (!selected) return { tone: "bad", message: this.copy.gradeMissing };
    if (selected === question.mode) return { tone: "ok", message: this.copy.gradeCorrect(question.mode) };
    return { tone: "bad", message: this.copy.gradeWrong(selected, question.mode) };
  }

  private formatRax(value: bigint): string {
    return value.toString(16).toUpperCase().padStart(16, "0");
  }

  private parts(before: bigint, after: bigint): readonly RegisterPartChange[] {
    return registerPartSlices.map((slice) => ({
      name: slice.name as RegisterPartChange["name"],
      width: slice.widthBits,
      before: formatHex(Number((before >> slice.shift) & slice.mask), slice.digits),
      after: formatHex(Number((after >> slice.shift) & slice.mask), slice.digits),
    }));
  }
}
