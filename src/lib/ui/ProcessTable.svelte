<script lang="ts">
  import DataTable from "@lib/ui/DataTable.svelte";
  import { tw } from "@lib/ui/tw";

  interface Row {
    readonly id: string;
    readonly arrival: number;
    readonly service: number;
  }

  interface Props {
    processes: readonly Row[];
    /** Lab mode: arrival/service become number inputs; quiz mode is read-only. */
    onchange?: (index: number, patch: { arrival?: number; service?: number }) => void;
  }

  let { processes, onchange }: Props = $props();
</script>

<DataTable headers={["Process", "Arrival", "Service"]}>
  {#snippet rows()}
    {#each processes as process, index (process.id)}
      <tr class={tw.tableRow}>
        <td class={tw.tableProseKey}>{process.id}</td>
        {#each [["arrival", 0], ["service", 1]] as const as [key, min] (key)}
          <td class={tw.tableCell}>
            {#if onchange}
              <input
                class="w-20"
                type="number"
                {min}
                aria-label="{process.id} {key}"
                value={process[key]}
                oninput={(event) => {
                  const raw = Number(event.currentTarget.value) || 0;
                  onchange(index, { [key]: Math.max(min, raw) });
                }}
              />
            {:else}
              {process[key]}
            {/if}
          </td>
        {/each}
      </tr>
    {/each}
  {/snippet}
</DataTable>
