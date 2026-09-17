<script lang="ts">
  import { studyShell } from "@lib/registries/studyShell";

  interface Props {
    activeLabel: string;
    activeGroupLabel: string;
    navOpen: boolean;
    onToggleNav: () => void;
  }

  let { activeLabel, activeGroupLabel, navOpen, onToggleNav }: Props = $props();
</script>

<header class="flex shrink-0 items-center gap-3 border-b border-line bg-surface/90 px-4 py-2.5 shadow-[inset_0_-1px_0_color-mix(in_srgb,var(--color-accent)_25%,transparent),0_8px_28px_rgba(2,8,18,0.35)] backdrop-blur-xl max-study:px-3">
  <button
    type="button"
    class="panel-lit inline-flex size-10 shrink-0 items-center justify-center rounded-lg border text-ink transition hover:border-accent/50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
    aria-label={navOpen ? studyShell.collapseNavLabel : studyShell.expandNavLabel}
    aria-expanded={navOpen}
    aria-controls="study-topic-nav"
    onclick={onToggleNav}
  >
    <span class="text-lg leading-none" aria-hidden="true">{navOpen ? "‹" : "☰"}</span>
  </button>

  <div class="min-w-0 flex-1">
    <div class="flex flex-wrap items-center gap-2">
      <h1 class="truncate text-[15px] font-semibold tracking-tight text-ink">{studyShell.title}</h1>
      <span class="hidden rounded-full border border-secondary/40 bg-secondary-soft px-2 py-0.5 text-[10px] font-medium text-secondary narrow:inline-flex">
        {studyShell.subtitle}
      </span>
    </div>
    <div class="mt-0.5 flex min-w-0 items-center gap-2 text-[12px] text-ink-dim">
      <span class="truncate font-medium text-ink study:hidden">{activeLabel}</span>
      {#if activeGroupLabel}
        <span class="shrink-0 rounded-full border border-tertiary/40 bg-tertiary-soft px-2 py-0.5 text-[10px] uppercase tracking-[0.08em] text-tertiary study:hidden">
          {activeGroupLabel}
        </span>
      {/if}
    </div>
  </div>

  <div class="panel-lit-cyan hidden min-w-0 max-w-sm items-center gap-2 rounded-xl border border-l-2 border-l-accent px-3 py-1.5 study:flex">
    <span class="shrink-0 text-[10px] font-semibold uppercase tracking-[0.08em] text-ink-dim">
      {studyShell.currentTopicLabel}
    </span>
    <span class="truncate text-[13px] font-medium text-ink">{activeLabel}</span>
  </div>
</header>
