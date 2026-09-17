<script lang="ts">
  import { studyShell } from "@lib/registries/studyShell";
  import { scrollToTop } from "./motion";

  interface Props {
    scrollRoot?: HTMLElement | null;
  }

  let { scrollRoot = null }: Props = $props();
  let showBackToTop = $state(false);

  function readScrollTop(): number {
    return scrollRoot ? scrollRoot.scrollTop : window.scrollY;
  }

  function updateVisibility(): void {
    showBackToTop = readScrollTop() > studyShell.backToTopThresholdPx;
  }

  function goTop(): void {
    scrollToTop(scrollRoot ?? window);
  }

  $effect(() => {
    const target: HTMLElement | Window = scrollRoot ?? window;
    const opts: AddEventListenerOptions = { passive: true };
    target.addEventListener("scroll", updateVisibility, opts);
    updateVisibility();
    return () => target.removeEventListener("scroll", updateVisibility, opts);
  });
</script>

<button
  type="button"
  class="fixed right-3.5 bottom-[calc(14px+env(safe-area-inset-bottom))] z-50 flex size-11 items-center justify-center rounded-full border border-line-strong bg-raised/95 text-lg text-ink shadow-[0_6px_24px_rgba(0,0,0,0.28)] shadow-chip backdrop-blur-md transition duration-[240ms] ease-study motion-reduce:transition-none {showBackToTop ? 'pointer-events-auto visible translate-y-0 scale-100 opacity-100' : 'pointer-events-none invisible translate-y-2.5 scale-95 opacity-0'}"
  aria-label={studyShell.backToTopLabel}
  title={studyShell.backToTopLabel}
  onclick={goTop}
>
  ↑
</button>
