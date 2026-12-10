<script lang="ts">
  import type { Snippet } from "svelte";
  import { tw } from "@lib/ui/tw";

  interface Props {
    headers: readonly string[];
    /** Keep a minimum width so wide tables scroll instead of squashing. */
    wide?: boolean;
    /** Prose rows (first column is the bold key). Use instead of `rows` for text tables. */
    data?: readonly (readonly string[])[];
    /** `<tr>` rows; use tw.tableRow / tw.tableCell for consistent sizing. */
    rows?: Snippet;
  }

  let { headers, wide = false, data, rows }: Props = $props();
</script>

<div class={tw.tableShell}>
  <table class="{tw.tableData} {wide ? 'min-w-[620px]' : ''}">
    <thead>
      <tr>
        {#each headers as header (header)}
          <th class={tw.tableHead}>{header}</th>
        {/each}
      </tr>
    </thead>
    <tbody>
      {#if data}
        {#each data as row (row[0])}
          <tr>
            {#each row as cell, i (i)}
              <td class={i === 0 ? tw.tableProseKey : tw.tableProse}>{cell}</td>
            {/each}
          </tr>
        {/each}
      {/if}
      {@render rows?.()}
    </tbody>
  </table>
</div>
