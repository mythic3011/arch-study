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

<button id="mobileTopBtn" class:show={showBackToTop} aria-label={studyShell.backToTopLabel} title={studyShell.backToTopLabel}
  onclick={scrollToPageTop}>↑</button>
