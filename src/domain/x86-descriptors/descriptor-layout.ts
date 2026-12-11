/**
 * Segment descriptor layouts (Fig. 1 of the 80286 / 80386 questions) as data:
 * byte 7 at the top, byte 0 at the bottom, two bytes per row, every row
 * exactly 16 bits. The descriptor figure is drawn from these rows. Pure.
 */
export interface DescriptorLayoutCell {
  readonly label: string;
  readonly bits: number;
}

export interface DescriptorLayoutRow {
  readonly leftByte: number;
  readonly rightByte: number;
  readonly cells: readonly DescriptorLayoutCell[];
}

export interface DescriptorLayout {
  readonly title: string;
  readonly rows: readonly DescriptorLayoutRow[];
}

const ROW_BITS = 16;

export function validateDescriptorLayout(layout: DescriptorLayout): DescriptorLayout {
  if (layout.rows.length !== 4) throw new Error(`Descriptor layout ${layout.title}: ${layout.rows.length} rows, expected 4`);
  layout.rows.forEach((row, index) => {
    const expectedLeft = 7 - index * 2;
    if (row.leftByte !== expectedLeft || row.rightByte !== expectedLeft - 1) {
      throw new Error(`Descriptor layout ${layout.title}: row ${index + 1} is bytes ${row.leftByte}|${row.rightByte}, expected ${expectedLeft}|${expectedLeft - 1}`);
    }
    const bits = row.cells.reduce((sum, cell) => sum + cell.bits, 0);
    if (bits !== ROW_BITS) throw new Error(`Descriptor layout ${layout.title}: bytes ${row.leftByte}|${row.rightByte} cover ${bits} bits, expected ${ROW_BITS}`);
  });
  return layout;
}

const LOWER_ROWS: readonly DescriptorLayoutRow[] = [
  { leftByte: 5, rightByte: 4, cells: [{ label: "Access rights", bits: 8 }, { label: "Base (B23–B16)", bits: 8 }] },
  { leftByte: 3, rightByte: 2, cells: [{ label: "Base (B15–B0)", bits: 16 }] },
  { leftByte: 1, rightByte: 0, cells: [{ label: "Limit (L15–L0)", bits: 16 }] },
];

export const DESCRIPTOR_LAYOUT_80286: DescriptorLayout = validateDescriptorLayout({
  title: "80286",
  rows: [
    { leftByte: 7, rightByte: 6, cells: [{ label: "00000000", bits: 8 }, { label: "00000000", bits: 8 }] },
    ...LOWER_ROWS,
  ],
});

export const DESCRIPTOR_LAYOUT_80386: DescriptorLayout = validateDescriptorLayout({
  title: "80386/80486/Pentium/Pentium Pro",
  rows: [
    {
      leftByte: 7,
      rightByte: 6,
      cells: [
        { label: "Base (B31–B24)", bits: 8 },
        { label: "G", bits: 1 },
        { label: "D", bits: 1 },
        { label: "0", bits: 1 },
        { label: "AV", bits: 1 },
        { label: "Limit (L19–L16)", bits: 4 },
      ],
    },
    ...LOWER_ROWS,
  ],
});
