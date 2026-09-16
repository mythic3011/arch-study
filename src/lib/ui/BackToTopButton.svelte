<script lang="ts">
  import { studyShell } from "@lib/registries/studyShell";
  import { scrollToPageTop } from "./motion";

  let showBackToTop = $state(false);

  function updateVisibility(): void {
    showBackToTop = window.scrollY > studyShell.backToTopThresholdPx;
  }

  $effect(() => {
    window.addEventListener("scroll", updateVisibility, { passive: true });
    updateVisibility();
    return () => window.removeEventListener("scroll", updateVisibility);
  });
</script>

<button
  type="button"
  class="fixed right-3.5 bottom-[calc(14px+env(safe-area-inset-bottom))] z-50 hidden size-11 items-center justify-center rounded-full border border-line-strong bg-raised/95 shadow-chip backdrop-blur-md text-lg text-ink shadow-[0_6px_24px_rgba(0,0,0,0.28)] transition duration-[240ms] ease-study max-study:flex motion-reduce:transition-none {showBackToTop ? 'pointer-events-auto visible translate-y-0 scale-100 opacity-100' : 'pointer-events-none invisible translate-y-2.5 scale-95 opacity-0'}"
  aria-label={studyShell.backToTopLabel}
  title={studyShell.backToTopLabel}
  onclick={scrollToPageTop}
>
  ↑
</button>
