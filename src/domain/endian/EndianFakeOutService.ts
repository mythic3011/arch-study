import { RandomSource } from "@domain/shared/numbers";
import { combineLittleEndianWord } from "@domain/shared/little-endian";

export interface EndianQuestionContext {
  readonly lowByte: number;
  readonly highByte: number;
  readonly address: number;
  readonly value: number;
}

export interface EndianAnswerOption {
  readonly label: string;
  readonly correct: boolean;
}

export type EndianQuestionVisual =
  | { readonly kind: "none" }
  | { readonly kind: "memory"; readonly cells: readonly { readonly address: string; readonly value: string }[] }
  | { readonly kind: "hint"; readonly text: string };

export interface EndianQuestion {
  readonly kind: string;
  readonly prompt: string;
  readonly visual: EndianQuestionVisual;
  readonly options: readonly EndianAnswerOption[];
  readonly explanation: string;
}

export interface EndianQuestionStrategy {
  readonly kind: string;
  create(context: EndianQuestionContext): Omit<EndianQuestion, "kind">;
}

export interface EndianQuestionRanges {
  readonly byteMin: number;
  readonly byteMax: number;
  readonly addressMin: number;
  readonly addressMax: number;
}

export interface EndianAnswerResult {
  readonly status: "unanswered" | "correct" | "incorrect";
  readonly banner: string;
  readonly explanation?: string;
}

/** Factory Method selects a question Strategy; each product exposes a typed Question/Answer contract. */
export class EndianFakeOutService {
  constructor(
    private readonly random: RandomSource,
    private readonly strategies: readonly EndianQuestionStrategy[],
    private readonly ranges: EndianQuestionRanges,
    private readonly messages: { readonly selectFirst: string; readonly correct: string; readonly incorrect: string },
  ) {
    if (strategies.length === 0) throw new Error("At least one endian question strategy is required.");
  }

  createQuestion(): EndianQuestion {
    const strategy = this.strategies[this.random.int(0, this.strategies.length - 1)];
    const lowByte = this.random.int(this.ranges.byteMin, this.ranges.byteMax);
    const highByte = this.random.int(this.ranges.byteMin, this.ranges.byteMax);
    const address = this.random.int(this.ranges.addressMin, this.ranges.addressMax);
    const product = strategy.create({ lowByte, highByte, address, value: combineLittleEndianWord(lowByte, highByte) });

    return { ...product, kind: strategy.kind, options: this.shuffle(product.options) };
  }

  answer(question: EndianQuestion, selectedIndex: number | null): EndianAnswerResult {
    if (selectedIndex === null || !Number.isInteger(selectedIndex) || !question.options[selectedIndex]) {
      return { status: "unanswered", banner: this.messages.selectFirst };
    }

    const selected = question.options[selectedIndex];
    return {
      status: selected.correct ? "correct" : "incorrect",
      banner: `${selected.correct ? this.messages.correct : this.messages.incorrect}: ${selected.label}`,
      explanation: question.explanation,
    };
  }

  private shuffle(options: readonly EndianAnswerOption[]): readonly EndianAnswerOption[] {
    const shuffled = [...options];
    for (let index = shuffled.length - 1; index > 0; index -= 1) {
      const target = this.random.int(0, index);
      [shuffled[index], shuffled[target]] = [shuffled[target], shuffled[index]];
    }
    return shuffled;
  }
}
