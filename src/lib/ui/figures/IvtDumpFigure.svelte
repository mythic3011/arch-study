<script lang="ts">
  import type { IvtDumpFigure } from "@domain/figures/figure-spec";

  interface Props {
    figure: IvtDumpFigure;
  }

  let { figure }: Props = $props();
  const HEAD = "border border-line bg-raised-2 px-1.5 py-1 text-center text-xs font-semibold text-ink-muted";
  const CELL = "border border-line px-1.5 py-1 text-center font-mono text-xs text-ink";
  const offsets = $derived(Array.from({ length: Math.max(...figure.rows.map((row) => row.bytes.length)) }, (_, i) => `+${i.toString(16).toUpperCase()}`));
</script>

<figure class="mb-3" data-figure="ivt-dump">
  <div class="overflow-x-auto">
    <table class="border-collapse">
      <thead>
        <tr><th class={HEAD}>Address</th>{#each offsets as offset (offset)}<th class={HEAD}>{offset}</th>{/each}</tr>
      </thead>
      <tbody>
        {#each figure.rows as row (row.address)}
          <tr data-row={row.address}><td class="{CELL} font-semibold">{row.address}</td>{#each row.bytes as byte, i (i)}<td class={CELL}>{byte}</td>{/each}</tr>
        {/each}
        {#if figure.continues}
          <tr><td class={CELL} colspan={offsets.length + 1}>…</td></tr>
        {/if}
      </tbody>
    </table>
  </div>
  <figcaption class="mt-1.5 text-[13px] font-semibold text-ink">{figure.caption}</figcaption>
</figure>
