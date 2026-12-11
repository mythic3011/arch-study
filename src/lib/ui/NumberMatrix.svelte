<script lang="ts">
  interface Props {
    title?: string;
    firstHeader?: string;
    rowPrefix: string;
    columnPrefix: string;
    values: number[][];
  }

  let { title = "", firstHeader = "", rowPrefix, columnPrefix, values }: Props = $props();
  const columns = $derived(values[0]?.length ?? 0);
  const template = $derived(`repeat(${Math.min(columns + 1, 7)}, 1fr)`);
</script>

<div>
  {#if title}<div class="mb-1 text-[13px] text-ink-muted">{title}</div>{/if}
  <div class="mb-1 grid gap-1.5 text-[13px] text-ink-muted" style:grid-template-columns={template}>
    <div>{firstHeader}</div>
    {#each { length: columns } as _, column ("col-" + column)}
      <div class="text-center">{columnPrefix}{column + 1}</div>
    {/each}
  </div>
  {#each values as _, row ("row-" + row)}
    <div class="mb-1 grid gap-1.5" style:grid-template-columns={template}>
      <div class="flex items-center text-xs text-ink-muted">{rowPrefix}{row + 1}</div>
      {#each { length: columns } as _, column (`${row}-${column}`)}
        <input
          type="number"
          min="0"
          class="text-center"
          aria-label={`${rowPrefix}${row + 1} ${columnPrefix}${column + 1}`}
          bind:value={values[row][column]}
        />
      {/each}
    </div>
  {/each}
</div>
