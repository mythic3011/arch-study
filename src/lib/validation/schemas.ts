import { CACHE_LIMITS } from "@lib/registries/cache";
import { z } from "zod";

const digits = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ";

export const nonNegativeNumber = z.coerce
  .number({ error: "Enter a number" })
  .finite("Enter a finite number")
  .nonnegative("Must be zero or greater");

export const positiveInt = z.coerce
  .number({ error: "Enter a whole number" })
  .int("Must be a whole number")
  .positive("Must be greater than zero");

export function intInRange(min: number, max: number) {
  return z.coerce
    .number({ error: "Enter a whole number" })
    .int("Must be a whole number")
    .min(min, `Must be at least ${min}`)
    .max(max, `Must be at most ${max}`);
}

export const hexString = z
  .string()
  .trim()
  .min(1, "Hex value required")
  .regex(/^(0x)?[0-9a-fA-F]+h?$/i, "Invalid hex");

export const binaryBits = z
  .string()
  .trim()
  .min(1, "Binary value required")
  .regex(/^[01]+$/, "Binary digits only (0 or 1)");

export const radix = z.coerce
  .number()
  .refine((value) => [2, 8, 10, 16].includes(value), "Unsupported number base");

export function digitsForBase(base: number) {
  const alphabet = digits.slice(0, base);
  return z
    .string()
    .trim()
    .min(1, "Value required")
    .regex(new RegExp(`^[${alphabet}]+$`, "i"), `Invalid for base ${base}`);
}

function numberList(message: string, integer = false) {
  return z
    .string()
    .trim()
    .min(1, message)
    .transform((value, context) => {
      const tokens = value.split(/[\s,]+/).filter(Boolean);
      const numbers: number[] = [];
      for (const token of tokens) {
        const parsed = Number(token);
        if (!Number.isFinite(parsed) || parsed < 0 || (integer && !Number.isInteger(parsed))) {
          context.addIssue({ code: "custom", message });
          return z.NEVER;
        }
        numbers.push(parsed);
      }
      if (numbers.length === 0) {
        context.addIssue({ code: "custom", message });
        return z.NEVER;
      }
      return numbers;
    });
}

export const numberVector = numberList("Enter numbers only");

export const nonNegativeIntMatrix = z.array(z.array(z.coerce.number().int().nonnegative()));

export const cacheParameters = z.object({
  addressBits: intInRange(CACHE_LIMITS.addressBits.min, CACHE_LIMITS.addressBits.max),
  cacheBlocks: z.coerce.number({ error: "Enter a whole number" }).int("Must be a whole number").min(CACHE_LIMITS.cacheBlocks.min, `Must be at least ${CACHE_LIMITS.cacheBlocks.min}`),
  blockSize: z.coerce.number({ error: "Enter a whole number" }).int("Must be a whole number").min(CACHE_LIMITS.blockSize.min, `Must be at least ${CACHE_LIMITS.blockSize.min}`),
  hitTime: nonNegativeNumber,
  missTime: nonNegativeNumber,
});

export const cacheTrace = numberList("Trace must be block numbers", true);

export function bankerCounts(processMin: number, processMax: number, resourceMin: number, resourceMax: number) {
  return z.object({
    processCount: intInRange(processMin, processMax),
    resourceCount: intInRange(resourceMin, resourceMax),
  });
}

export const storageValue = nonNegativeNumber;

export const commaSeparatedPositives = z
  .string()
  .trim()
  .min(1, "Enter values")
  .transform((value, context) => {
    const tokens = value.split(/[,\s]+/).filter(Boolean);
    const numbers: number[] = [];
    for (const token of tokens) {
      const parsed = Number(token);
      if (!Number.isFinite(parsed) || parsed <= 0) {
        context.addIssue({ code: "custom", message: "Need positive numbers" });
        return z.NEVER;
      }
      numbers.push(parsed);
    }
    if (numbers.length === 0) {
      context.addIssue({ code: "custom", message: "Need at least one value" });
      return z.NEVER;
    }
    return numbers;
  });

export const optionalPositiveInt = z
  .string()
  .trim()
  .transform((value, context) => {
    if (value === "") return null;
    const parsed = Number.parseInt(value, 10);
    if (!Number.isInteger(parsed) || parsed <= 0) {
      context.addIssue({ code: "custom", message: "Must be a whole number" });
      return z.NEVER;
    }
    return parsed;
  });

export const periodicTask = z.object({
  period: positiveInt,
  execution: positiveInt,
  deadline: positiveInt,
});

export const hexByteList = z
  .string()
  .trim()
  .min(1, "Enter hex bytes")
  .refine(
    (value) => value.split(/[\s,]+/).filter(Boolean).every((token) => /^(0x)?[0-9a-fA-F]{1,2}h?$/i.test(token)),
    "Each byte must be hex 00–FF",
  );
