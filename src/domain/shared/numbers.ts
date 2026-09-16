export interface NumberFormatter {
  readonly toHex: (value: number, width?: number) => string;
  readonly toBinary: (value: number, width?: number) => string;
  readonly toDecimal: (value: number) => string;
}

export class HexFormatter {
  constructor(private readonly width = 4) {}

  format(value: number): string {
    return (value >>> 0).toString(16).toUpperCase().padStart(this.width, "0");
  }
}

export function formatHex(value: number, width = 4): string {
  return (value >>> 0).toString(16).toUpperCase().padStart(width, "0");
}

export function formatBinary(value: number, width = 8): string {
  return (value >>> 0).toString(2).padStart(width, "0");
}

export function formatDecimal(value: number): string {
  return value.toLocaleString();
}

export function parseHex(value: string): number {
  return Number.parseInt(normalizeHex(value), 16) || 0;
}

export function isHex(value: string): boolean {
  return /^[0-9a-fA-F]+$/.test(normalizeHex(value));
}

export function normalizeHex(value: string): string {
  return value.replace(/^0x/i, "").replace(/h$/i, "").trim();
}

export class RandomSource {
  constructor(private readonly next: () => number = Math.random) {}

  int(min: number, max: number): number {
    return Math.floor(this.next() * (max - min + 1)) + min;
  }

  hexByte(min = 0x10, max = 0xef): string {
    return formatHex(this.int(min, max), 2);
  }
}
