import { formatHex } from "@domain/shared/numbers";
import type { StepContract } from "@lib/contracts/presentation";

export interface StackOp {
  readonly kind: "push" | "pop";
  readonly label: string;
  readonly value: number;
}

export interface StackSnapshot {
  readonly ss: number;
  readonly sp: number;
  readonly wordsLowToHigh: readonly { address: number; value: number; label: string }[];
  readonly steps: readonly StepContract[];
}

export function runStack(ss: number, sp: number, ops: readonly StackOp[]): StackSnapshot {
  let current = sp & 0xffff;
  const mem = new Map<number, { value: number; label: string }>();
  const steps: StepContract[] = [
    { label: "Initial SS:SP", value: `${formatHex(ss, 4)}:${formatHex(current, 4)}`, tone: "accent" },
  ];
  for (const op of ops) {
    if (op.kind === "push") {
      current = (current - 2) & 0xffff;
      mem.set(current, { value: op.value & 0xffff, label: op.label });
      steps.push({ label: `PUSH ${op.label}`, value: `SP=${formatHex(current, 4)}H ← ${formatHex(op.value, 4)}H`, tone: "ok", note: "SP -= 2, then store" });
    } else {
      const slot = mem.get(current);
      mem.delete(current);
      steps.push({ label: `POP ${op.label}`, value: `${formatHex(slot?.value ?? 0, 4)}H from [SS:${formatHex(current, 4)}]`, note: "read then SP += 2" });
      current = (current + 2) & 0xffff;
    }
  }
  const wordsLowToHigh = [...mem.keys()].sort((a, b) => a - b).map((address) => {
    const e = mem.get(address)!;
    return { address, value: e.value, label: e.label };
  });
  return { ss, sp: current, wordsLowToHigh, steps };
}

export function interruptPushOps(flags: number, cs: number, ip: number): readonly StackOp[] {
  return [
    { kind: "push", label: "FLAGS", value: flags },
    { kind: "push", label: "CS", value: cs },
    { kind: "push", label: "IP", value: ip },
  ];
}

export function gradeStackLabels(expected: readonly string[], actual: readonly string[]) {
  const n = Math.max(expected.length, actual.length);
  const mismatches: number[] = [];
  for (let i = 0; i < n; i += 1) if ((expected[i] ?? "") !== (actual[i] ?? "")) mismatches.push(i);
  return { correct: mismatches.length === 0, mismatches };
}
