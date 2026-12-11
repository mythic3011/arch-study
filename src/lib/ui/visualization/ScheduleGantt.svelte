<script lang="ts">
  import type { TimelineRow } from "@lib/contracts/presentation";
  import { tw } from "@lib/ui/tw";

  interface Props {
    rows: readonly TimelineRow[];
    playhead: number;
    caption?: string;
  }

  let { rows, playhead, caption }: Props = $props();
  const length = $derived(rows[0]?.cells.length ?? 0);

  const toneClass: Record<string, string> = {
    bit0: "border-bit-0-line bg-bit-0 text-bit-0-ink",
    bit1: "border-bit-1-line bg-bit-1 text-bit-1-ink",
    bit2: "border-bit-2-line bg-bit-2 text-bit-2-ink",
    bit3: "border-bit-3-line bg-bit-3 text-bit-3-ink",
    bit4: "border-bit-4-line bg-bit-4 text-bit-4-ink",
    idle: "border-line bg-raised text-ink-dim",
  };
</script>

{#if length > 0}
  {#if caption}<div class="mb-2 text-[13px] text-ink-muted">{caption}</div>{/if}
  <div class={tw.scrollX}>
    <div class="inline-grid gap-px pb-1" style={`grid-template-columns: 2.4rem repeat(${length}, minmax(1.25rem, 1fr));`}>
      <div></div>
      {#each { length } as _, tick (`tick-${tick}`)}
        <div class="text-center font-mono text-[9px] {tick === playhead ? 'font-semibold text-accent' : 'text-ink-dim'}">{tick}</div>
      {/each}
      {#each rows as row (row.label)}
        <div class="flex items-center font-mono text-[10px] text-ink-muted">{row.label}</div>
        {#each row.cells as cell, tick (`${row.label}-${tick}`)}
          {@const tone = row.tones?.[tick]}
          <div
            class="flex h-7 min-w-[1.25rem] items-center justify-center rounded-[3px] border font-mono text-[9px] font-semibold {cell ? (toneClass[tone ?? ''] ?? 'border-line bg-raised-2 text-ink') : 'border-line/70 bg-canvas text-ink-dim'} {tick === playhead ? 'gantt-now' : ''}"
          >{cell ?? ""}</div>
        {/each}
      {/each}
    </div>
  </div>
{/if}
