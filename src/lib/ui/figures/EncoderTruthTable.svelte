<script lang="ts">
  import type { EncoderTableFigure } from "@domain/figures/figure-spec";

  interface Props {
    figure: EncoderTableFigure;
    /** Row index to highlight (the row the encoder matched). */
    activeRow?: number | null;
  }

  let { figure, activeRow = null }: Props = $props();
  const HEAD = "border border-line bg-raised-2 px-2.5 py-1.5 text-center text-xs font-semibold text-ink-muted";
  const CELL = "border border-line px-2.5 py-1.5 text-center font-mono text-sm text-ink";
</script>

<figure class="mb-3" data-figure="encoder-table">
  <div class="overflow-x-auto">
    <table class="border-collapse">
      <thead>
        <tr>
          {#if figure.hasCase}<th class={HEAD} rowspan="2">Case</th>{/if}
          <th class={HEAD} colspan={figure.devices.length}>{figure.inputHeading}</th>
          <th class={HEAD} colspan={figure.outputs.length + 1}>Output</th>
        </tr>
        <tr>
          {#each figure.devices as device (device)}<th class={HEAD}>{device}</th>{/each}
          {#each figure.outputs as output (output)}<th class={HEAD}>{output}</th>{/each}
          <th class={HEAD}>V</th>
        </tr>
      </thead>
      <tbody>
        {#each figure.rows as row, r (r)}
          <tr class={activeRow === r ? "bg-accent-soft" : ""} data-row={r}>
            {#if figure.hasCase}<td class={CELL}>{row.label ?? ""}</td>{/if}
            {#if row.inputs === "Others"}
              <td class={CELL} colspan={figure.devices.length}>Others</td>
            {:else}
              {#each row.inputs as cell, c (c)}<td class={CELL}>{cell}</td>{/each}
            {/if}
            {#each row.outputs as cell, c (c)}<td class={CELL}>{cell}</td>{/each}
            <td class={CELL}>{row.valid}</td>
          </tr>
        {/each}
      </tbody>
    </table>
  </div>
  <figcaption class="mt-1.5 text-[13px] font-semibold text-ink">{figure.caption}</figcaption>
</figure>
