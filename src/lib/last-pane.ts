export const LAST_PANE_KEY = "arch-study.last-pane";

interface PaneStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

/** Returns the saved pane id only if it is still a known pane; otherwise the fallback. */
export function loadLastPane<T extends string>(
  storage: PaneStorage | undefined,
  knownIds: readonly T[],
  fallback: T,
): T {
  try {
    const saved = storage?.getItem(LAST_PANE_KEY);
    return knownIds.find((id) => id === saved) ?? fallback;
  } catch {
    return fallback;
  }
}

export function saveLastPane(storage: PaneStorage | undefined, id: string): void {
  try {
    storage?.setItem(LAST_PANE_KEY, id);
  } catch {
    // Storage may be unavailable (private mode / quota); remembering the pane is best-effort.
  }
}
