<script lang="ts">
  import type { Snippet } from "svelte";

  import type { PaneDefinition, PaneId } from "@lib/registries/panes";
  import { studyShell } from "@lib/registries/studyShell";
  import { scrollToTop } from "./motion";
  import BackToTopButton from "./BackToTopButton.svelte";
  import PaneNavigation from "./PaneNavigation.svelte";
  import StudyHeader from "./StudyHeader.svelte";

  interface Props {
    panes: readonly PaneDefinition[];
    activePane: PaneId;
    activeLabel: string;
    activeGroupLabel: string;
    onSelect: (id: PaneId) => void;
    children?: Snippet;
  }

  let { panes, activePane, activeLabel, activeGroupLabel, onSelect, children }: Props = $props();

  let navOpen = $state(false);
  let mainEl = $state<HTMLElement | null>(null);

  function toggleNav(): void {
    navOpen = !navOpen;
  }

  function closeNav(): void {
    navOpen = false;
  }

  function selectPane(id: PaneId): void {
    onSelect(id);
    closeNav();
    queueMicrotask(() => scrollToTop(mainEl ?? window));
  }

  function onKeydown(event: KeyboardEvent): void {
    if (event.key === "Escape" && navOpen) closeNav();
  }
</script>

<svelte:window onkeydown={onKeydown} />

<div class="flex h-dvh flex-col overflow-hidden bg-canvas">
  <StudyHeader
    {activeLabel}
    {activeGroupLabel}
    {navOpen}
    onToggleNav={toggleNav}
  />

  <div class="relative flex min-h-0 flex-1">
    {#if navOpen}
      <button
        type="button"
        class="absolute inset-0 z-30 bg-canvas/70 backdrop-blur-[2px] study:hidden"
        aria-label={studyShell.menuCloseLabel}
        onclick={closeNav}
      ></button>
    {/if}

    <aside
      id="study-topic-nav"
      class="absolute inset-y-0 left-0 z-40 flex w-[min(18.5rem,88vw)] shrink-0 flex-col border-r border-line border-r-accent/25 bg-surface/95 shadow-shell backdrop-blur-xl transition-transform duration-200 ease-study motion-reduce:transition-none study:static study:z-auto study:w-[17.5rem] study:translate-x-0 study:bg-surface/80 {navOpen ? 'translate-x-0' : '-translate-x-full study:translate-x-0'}"
      aria-hidden={!navOpen ? true : undefined}
    >
      <div class="flex items-center justify-between border-b border-line px-4 py-3 study:hidden">
        <span class="text-[11px] font-semibold uppercase tracking-[0.1em] text-ink-dim">{studyShell.navigationLabel}</span>
        <button
          type="button"
          class="inline-flex size-9 items-center justify-center rounded-md border border-line bg-raised text-ink"
          aria-label={studyShell.menuCloseLabel}
          onclick={closeNav}
        >✕</button>
      </div>
      <PaneNavigation {panes} {activePane} onSelect={selectPane} />
    </aside>

    <main bind:this={mainEl} class="relative min-h-0 min-w-0 flex-1 overflow-y-auto overscroll-contain">
      <div class="mx-auto w-full max-w-[1180px] px-5 py-5 max-study:px-3 max-study:py-3 narrow:px-2.5">
        <div class="mb-5 hidden items-end justify-between gap-3 border-b border-line/60 pb-3 study:flex">
          <div class="min-w-0">
            <p class="mb-1 text-[10px] font-semibold uppercase tracking-[0.1em] text-ink-dim">{studyShell.groupLabel}</p>
            <h2 class="truncate text-lg font-semibold tracking-tight text-ink">{activeLabel}</h2>
          </div>
          {#if activeGroupLabel}
            <span class="shrink-0 rounded-full border border-tertiary/40 bg-tertiary-soft px-2.5 py-1 text-[11px] uppercase tracking-[0.08em] text-tertiary">
              {activeGroupLabel}
            </span>
          {/if}
        </div>

        {@render children?.()}
      </div>

      <BackToTopButton scrollRoot={mainEl} />
    </main>
  </div>
</div>
