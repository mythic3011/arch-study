<script lang="ts">
  import type { BitFieldContract } from "@lib/contracts/binary";

  interface Props {
    field: BitFieldContract;
  }

  let { field }: Props = $props();
</script>

<div class="bits motion-bits">
  {#each field.bits as bit, index (index)}
    <div
      class="bit motion-bit {field.ranges.find((range) => index >= range.start && index < range.end)?.className ?? ""}"
      style={`--motion-delay: ${Math.min(index, 16) * 14}ms`}
    >
      {bit}
    </div>
  {/each}
</div>
{#if field.legends.length > 0}
  <div class="legend motion-legend">
    {#each field.legends as legend (legend.className)}
      <div class="leg"><div class="leg-dot {legend.className}"></div>{legend.label}</div>
    {/each}
  </div>
{/if}
