<script lang="ts">
  import type { BitFieldContract } from "../contracts/binary";

  interface Props {
    field: BitFieldContract;
  }

  let { field }: Props = $props();
</script>

<div class="bits">
  {#each field.bits as bit, index (index)}
    <div class="bit {field.ranges.find((range) => index >= range.start && index < range.end)?.className ?? ""}">
      {bit}
    </div>
  {/each}
</div>
{#if field.legends.length > 0}
  <div class="legend">
    {#each field.legends as legend (legend.className)}
      <div class="leg"><div class="leg-dot {legend.className}"></div>{legend.label}</div>
    {/each}
  </div>
{/if}
