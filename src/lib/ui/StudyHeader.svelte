<script lang="ts">
  import { studyShell } from "@lib/registries/studyShell";

  interface Props {
    activeLabel: string;
  }

  let { activeLabel }: Props = $props();
</script>

<header class="flex flex-wrap items-center gap-3 border-b border-line bg-surface/85 px-5 py-3 shadow-shell backdrop-blur-xl max-study:gap-2 max-study:px-3.5 max-study:py-2.5">
  <div class="flex min-w-0 flex-1 flex-wrap items-center gap-3">
    <h1 class="text-base font-semibold tracking-tight text-ink max-study:text-[17px]">{studyShell.title}</h1>
    <span class="rounded-full border border-accent/40 bg-accent-soft px-2.5 py-0.5 text-[11px] font-medium text-accent">
      {studyShell.subtitle}
    </span>
  </div>
  <div class="flex min-w-0 items-center gap-2 rounded-xl border border-line bg-raised/90 px-3 py-1.5 shadow-shell max-study:w-full">
    <span class="shrink-0 text-[10px] font-semibold uppercase tracking-[0.08em] text-ink-dim">
      {studyShell.currentTopicLabel}
    </span>
    <span class="truncate text-[13px] font-medium text-ink">{activeLabel}</span>
  </div>
</header>
