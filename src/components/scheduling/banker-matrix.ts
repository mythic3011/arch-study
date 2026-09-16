export function makeMatrix(rows: number, columns: number, rowDefaults: readonly number[]): number[][] {
  return Array.from({ length: rows }, (_, row) =>
    Array.from({ length: columns }, () => rowDefaults[row] ?? rowDefaults[rowDefaults.length - 1] ?? 0),
  );
}

export function cloneMatrix(matrix: readonly (readonly number[])[]): number[][] {
  return matrix.map((row) => [...row]);
}
