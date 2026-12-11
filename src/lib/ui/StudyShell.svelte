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

  /** Desktop rail / mobile drawer visibility. */
  let navOpen = $state(true);
  let mainEl = $state<HTMLElement | null>(null);
  let isMobile = $state(false);

  function readCollapsedPreference(): boolean {
    try {
      return localStorage.getItem(studyShell.navStorageKey) === "1";
    } catch {
      return false;
    }
  }

  function writeCollapsedPreference(collapsed: boolean): void {
    try {
      localStorage.setItem(studyShell.navStorageKey, collapsed ? "1" : "0");
    } catch {
      /* ignore quota / private mode */
    }
  }

  function syncViewport(): void {
    isMobile = window.matchMedia("(max-width: 51.24rem)").matches;
    if (isMobile) {
      navOpen = false;
    } else {
      navOpen = !readCollapsedPreference();
    }
  }

  function toggleNav(): void {
    navOpen = !navOpen;
    if (!isMobile) writeCollapsedPreference(!navOpen);
  }

  function closeNav(): void {
    navOpen = false;
    if (!isMobile) writeCollapsedPreference(true);
  }

  function selectPane(id: PaneId): void {
    onSelect(id);
    if (isMobile) navOpen = false;
    queueMicrotask(() => scrollToTop(mainEl ?? window));
  }

  function onKeydown(event: KeyboardEvent): void {
    if (event.key === "Escape" && navOpen) closeNav();
  }

  $effect(() => {
    syncViewport();
    const mq = window.matchMedia("(max-width: 51.24rem)");
    const onChange = () => syncViewport();
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  });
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
    {#if navOpen && isMobile}
      <button
        type="button"
        class="absolute inset-0 z-30 bg-canvas/70 backdrop-blur-[2px] study:hidden"
        aria-label={studyShell.menuCloseLabel}
        onclick={closeNav}
      ></button>
    {/if}

    <aside
      id="study-topic-nav"
      class="z-40 flex shrink-0 flex-col border-line bg-surface/95 backdrop-blur-xl transition-[width,transform,opacity,border-color] duration-200 ease-study motion-reduce:transition-none
        {isMobile
          ? `absolute inset-y-0 left-0 w-[min(18.5rem,88vw)] border-r border-r-line shadow-float ${navOpen ? 'translate-x-0' : 'pointer-events-none -translate-x-full opacity-0'}`
          : `relative overflow-hidden border-r border-r-line bg-surface/80 ${navOpen ? 'w-[17.5rem]' : 'w-0 border-r-0 opacity-0'}`}"
      aria-hidden={!navOpen ? true : undefined}
    >
      <div class="flex shrink-0 items-center justify-between border-b border-line px-4 py-3">
        <span class="text-[13px] font-semibold text-ink-muted">{studyShell.navigationLabel}</span>
        <button
          type="button"
          class="panel-lit inline-flex size-9 items-center justify-center rounded-md border text-ink hover:border-accent/50"
          aria-label={studyShell.collapseNavLabel}
          onclick={closeNav}
        >‹</button>
      </div>
      <div class="min-h-0 min-w-[17.5rem] flex-1">
        <PaneNavigation {panes} {activePane} onSelect={selectPane} />
      </div>
    </aside>

    <main bind:this={mainEl} class="relative min-h-0 min-w-0 flex-1 overflow-y-auto overscroll-contain">
      <div class="mx-auto w-full max-w-[1180px] px-5 py-5 max-study:px-3 max-study:py-3 narrow:px-2.5">
        <div class="mb-5 hidden items-end justify-between gap-3 border-b border-line/60 pb-3 study:flex">
          {#if !navOpen}
            <button
              type="button"
              class="panel-lit inline-flex size-9 shrink-0 items-center justify-center rounded-md border text-ink hover:border-accent/50"
              aria-label={studyShell.expandNavLabel}
              aria-expanded={navOpen}
              aria-controls="study-topic-nav"
              onclick={toggleNav}
            >☰</button>
          {/if}
          <div class="min-w-0 flex-1">
            <p class="mb-1 text-[13px] font-semibold text-ink-muted">{studyShell.groupLabel}</p>
            <h2 class="truncate text-lg font-semibold tracking-tight text-ink">{activeLabel}</h2>
          </div>
          {#if activeGroupLabel}
            <span class="shrink-0 rounded-full border border-tertiary/40 bg-tertiary-soft px-2.5 py-1 text-xs text-tertiary">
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
