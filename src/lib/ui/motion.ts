export const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

export function prefersReducedMotion(): boolean {
  return typeof matchMedia === "function" && matchMedia(REDUCED_MOTION_QUERY).matches;
}

export function scrollToTop(target: HTMLElement | Window = window): void {
  const behavior: ScrollBehavior = prefersReducedMotion() ? "auto" : "smooth";
  target.scrollTo({ top: 0, behavior });
}

/** @deprecated Prefer scrollToTop with the active scroll container. */
export function scrollToPageTop(): void {
  scrollToTop(window);
}
