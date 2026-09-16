const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

export function scrollToPageTop(): void {
  const behavior: ScrollBehavior = window.matchMedia(REDUCED_MOTION_QUERY).matches
    ? "auto"
    : "smooth";

  window.scrollTo({ top: 0, behavior });
}
