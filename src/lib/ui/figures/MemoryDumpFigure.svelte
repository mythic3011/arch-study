<script lang="ts">
  import type { MemoryDump } from "@domain/x86-descriptors/memory-dump";
  import { formatHex } from "@domain/shared/numbers";

  interface Props {
    dump: MemoryDump;
    /** Addresses to highlight (entries the walk reads). */
    highlight?: readonly number[];
  }

  let { dump, highlight = [] }: Props = $props();
  const HEAD = "border border-line bg-raised-2 px-3 py-1.5 text-center text-xs font-semibold text-ink-muted";
  const CELL = "border border-line px-3 py-1 text-center font-mono text-sm text-ink";
</script>

<figure class="mb-3" data-figure="memory-dump">
  <div class="overflow-x-auto">
    <table class="border-collapse">
      <thead>
        <tr><th class={HEAD}>Memory address</th><th class={HEAD}>Memory content</th></tr>
      </thead>
      <tbody>
        {#each dump.rows as row, r (r)}
          {#if row.kind === "gap"}
            <tr data-row="gap"><td class={CELL}>…</td><td class={CELL}>…</td></tr>
          {:else}
            <tr class={highlight.includes(row.address) ? "bg-accent-soft" : ""} data-row={formatHex(row.address, 8)}>
              <td class={CELL}>{formatHex(row.address, 8)}</td>
              <td class={CELL}>{row.content === null ? "" : formatHex(row.content, 8)}</td>
            </tr>
          {/if}
        {/each}
      </tbody>
    </table>
  </div>
  <figcaption class="mt-1.5 text-[13px] text-ink-muted">{dump.caption}</figcaption>
</figure>
