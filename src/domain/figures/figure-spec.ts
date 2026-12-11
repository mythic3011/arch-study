/**
 * Figures shown next to questions and in study panes. Each spec is plain data
 * built from a domain definition (encoder fixture, descriptor layout, memory
 * dump, IVT bytes); the Svelte figure components only draw it. Pure.
 */
import { encoderTableRows, validateEncoder, type EncoderDefinition } from "@domain/interrupts/encoder";
import { DESCRIPTOR_LAYOUT_80286, DESCRIPTOR_LAYOUT_80386, type DescriptorLayout } from "@domain/x86-descriptors/descriptor-layout";
import type { MemoryDump } from "@domain/x86-descriptors/memory-dump";
import { formatHex } from "@domain/shared/numbers";

export interface EncoderTableFigure {
  readonly kind: "encoder-table";
  readonly caption: string;
  readonly inputHeading: string;
  readonly devices: readonly string[];
  readonly outputs: readonly string[];
  /** True when the rows carry case labels (8088 Figure 5). */
  readonly hasCase: boolean;
  readonly rows: ReturnType<typeof encoderTableRows>;
}

export interface IvtDumpFigure {
  readonly kind: "ivt-dump";
  readonly caption: string;
  /** One row per line: start address (4-digit hex) and its bytes (2-digit hex). */
  readonly rows: readonly { readonly address: string; readonly bytes: readonly string[] }[];
  /** True when more memory follows the shown bytes ("…"). */
  readonly continues: boolean;
}

export type FigureSpec =
  | { readonly kind: "interrupt-circuit"; readonly encoder: EncoderDefinition }
  | EncoderTableFigure
  | { readonly kind: "descriptor-layout"; readonly caption: string; readonly layouts: readonly DescriptorLayout[] }
  | { readonly kind: "memory-dump"; readonly dump: MemoryDump }
  | IvtDumpFigure;

export const interruptCircuitFigure = (encoder: EncoderDefinition): FigureSpec => ({ kind: "interrupt-circuit", encoder });

export function encoderTableFigure(encoder: EncoderDefinition): EncoderTableFigure {
  const rows = encoderTableRows(encoder);
  return {
    kind: "encoder-table",
    caption: encoder.tableCaption,
    inputHeading: encoder.inputHeading,
    devices: encoder.devices,
    outputs: encoder.tableOutputs,
    hasCase: rows.some((row) => row.label !== undefined),
    rows,
  };
}

export const DESCRIPTOR_FIGURE_CAPTION = "Fig. 1";

export const descriptorLayoutFigure = (): FigureSpec => ({
  kind: "descriptor-layout",
  caption: DESCRIPTOR_FIGURE_CAPTION,
  layouts: [DESCRIPTOR_LAYOUT_80286, DESCRIPTOR_LAYOUT_80386],
});

export const memoryDumpFigure = (dump: MemoryDump): FigureSpec => ({ kind: "memory-dump", dump });

const IVT_BYTES_PER_ROW = 16;

/** IVT memory dump from address 0000H, 16 bytes per row. */
export function ivtDumpFigure(bytes: readonly number[], caption: string, continues = true): IvtDumpFigure {
  if (bytes.length === 0) throw new Error("IVT dump needs at least one byte");
  bytes.forEach((byte) => {
    if (!Number.isInteger(byte) || byte < 0 || byte > 0xff) throw new Error(`IVT dump byte ${byte} is not 00–FF`);
  });
  const rows = Array.from({ length: Math.ceil(bytes.length / IVT_BYTES_PER_ROW) }, (_, r) => ({
    address: formatHex(r * IVT_BYTES_PER_ROW, 4),
    bytes: bytes.slice(r * IVT_BYTES_PER_ROW, (r + 1) * IVT_BYTES_PER_ROW).map((byte) => formatHex(byte, 2)),
  }));
  return { kind: "ivt-dump", caption, rows, continues };
}

/* ---------- runtime guard (for figures restored from storage) ---------- */

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const isString = (v: unknown): v is string => typeof v === "string";
const isStrings = (v: unknown): v is string[] => Array.isArray(v) && v.every(isString);
const isInt = (v: unknown): v is number => typeof v === "number" && Number.isInteger(v);
const isBit = (v: unknown): v is 0 | 1 => v === 0 || v === 1;

function isEncoderDefinition(v: unknown): v is EncoderDefinition {
  if (!isRecord(v)) return false;
  const shaped =
    isString(v["id"]) && (v["cpu"] === "8086" || v["cpu"] === "8088") && isStrings(v["devices"]) &&
    Array.isArray(v["mask"]) && v["mask"].every(isBit) && isStrings(v["outputs"]) && isStrings(v["tableOutputs"]) &&
    isString(v["figureCaption"]) && isString(v["tableCaption"]) && isString(v["inputHeading"]) &&
    Array.isArray(v["rows"]) && v["rows"].every((row: unknown) =>
      isRecord(row) && isBit(row["valid"]) && isRecord(row["outputs"]) && Object.values(row["outputs"]).every(isBit) &&
      (row["inputs"] === "others" || (Array.isArray(row["inputs"]) && row["inputs"].every((c: unknown) => c === "1" || c === "0" || c === "x"))) &&
      (row["label"] === undefined || isString(row["label"])));
  if (!shaped) return false;
  try {
    validateEncoder(v as unknown as EncoderDefinition);
    return true;
  } catch {
    return false;
  }
}

function isDescriptorLayout(v: unknown): v is DescriptorLayout {
  return isRecord(v) && isString(v["title"]) && Array.isArray(v["rows"]) && v["rows"].every((row: unknown) =>
    isRecord(row) && isInt(row["leftByte"]) && isInt(row["rightByte"]) && Array.isArray(row["cells"]) &&
    row["cells"].every((cell: unknown) => isRecord(cell) && isString(cell["label"]) && isInt(cell["bits"])));
}

function isMemoryDump(v: unknown): v is MemoryDump {
  return isRecord(v) && isString(v["caption"]) && Array.isArray(v["rows"]) && v["rows"].every((row: unknown) =>
    isRecord(row) && (row["kind"] === "gap" || (row["kind"] === "word" && isInt(row["address"]) && (row["content"] === null || isInt(row["content"])))));
}

/** Structural check for a figure spec read back from storage. */
export function isFigureSpec(v: unknown): v is FigureSpec {
  if (!isRecord(v)) return false;
  switch (v["kind"]) {
    case "interrupt-circuit":
      return isEncoderDefinition(v["encoder"]);
    case "encoder-table":
      return isString(v["caption"]) && isString(v["inputHeading"]) && isStrings(v["devices"]) && isStrings(v["outputs"]) &&
        typeof v["hasCase"] === "boolean" && Array.isArray(v["rows"]) && v["rows"].every((row: unknown) =>
          isRecord(row) && (row["inputs"] === "Others" || isStrings(row["inputs"])) && isStrings(row["outputs"]) && isString(row["valid"]) &&
          (row["label"] === undefined || isString(row["label"])));
    case "descriptor-layout":
      return isString(v["caption"]) && Array.isArray(v["layouts"]) && v["layouts"].every(isDescriptorLayout);
    case "memory-dump":
      return isMemoryDump(v["dump"]);
    case "ivt-dump":
      return isString(v["caption"]) && typeof v["continues"] === "boolean" && Array.isArray(v["rows"]) &&
        v["rows"].every((row: unknown) => isRecord(row) && isString(row["address"]) && isStrings(row["bytes"]));
    default:
      return false;
  }
}
