/**
 * Integer tick arithmetic for the state-transition simulator.
 *
 * Course tables use time values such as 0.01, 0.3 or 4.6 units. Adding those as
 * binary floats drifts (0.1 + 0.2 !== 0.3), so every time value is converted to
 * an integer number of ticks once, at the boundary, and all simulation runs on
 * integers. One unit is {@link TICKS_PER_UNIT} ticks, i.e. a resolution of 0.01.
 */
export const TICKS_PER_UNIT = 100;

/** Tolerance used only to absorb decimal-literal representation error (e.g. 4.6 * 100). */
const REPRESENTATION_EPSILON = 1e-6;

/**
 * Converts a time value in units to integer ticks.
 * Throws when the value is not finite or is finer than the tick resolution, so
 * an unsupported input fails loudly instead of being silently rounded.
 */
export function toTicks(units: number): number {
  if (!Number.isFinite(units)) throw new RangeError(`Time value must be finite, got ${units}`);
  if (!isTickAligned(units)) {
    throw new RangeError(`Time value ${units} is finer than the 1/${TICKS_PER_UNIT} unit tick resolution`);
  }
  const rounded = Math.round(units * TICKS_PER_UNIT);
  return rounded === 0 ? 0 : rounded;
}

/** True when `units` is finite and lies on the tick grid, i.e. {@link toTicks} accepts it. */
export function isTickAligned(units: number): boolean {
  if (!Number.isFinite(units)) return false;
  const scaled = units * TICKS_PER_UNIT;
  return Math.abs(scaled - Math.round(scaled)) <= REPRESENTATION_EPSILON;
}

/** Converts integer ticks back to units (exact for every value produced by {@link toTicks}). */
export function fromTicks(ticks: number): number {
  if (!Number.isInteger(ticks)) throw new RangeError(`Tick value must be an integer, got ${ticks}`);
  return ticks / TICKS_PER_UNIT;
}

/** Formats ticks the way the official solutions print times: "4", "5.3", "0.01". */
export function formatTicks(ticks: number): string {
  return String(fromTicks(ticks));
}
