<script lang="ts">
  import type { BitFieldContract } from "@lib/contracts/binary";

  interface Props {
    field: BitFieldContract;
  }

  let { field }: Props = $props();

  const rangeClass: Record<string, string> = {
    c0: "border-bit-0-line bg-bit-0 text-bit-0-ink",
    c1: "border-bit-1-line bg-bit-1 text-bit-1-ink",
    c2: "border-bit-2-line bg-bit-2 text-bit-2-ink",
    c3: "border-bit-3-line bg-bit-3 text-bit-3-ink",
  };
  const legendClass: Record<string, string> = {
    c0: "bg-bit-0-line",
    c1: "bg-bit-1-line",
    c2: "bg-bit-2-line",
    c3: "bg-bit-3-line",
  };
</script>

<div class="my-1.5 flex flex-nowrap gap-0.5 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
  {#each field.bits as bit, index (index)}
    {@const range = field.ranges.find((item) => index >= item.start && index < item.end)?.className ?? ""}
    <div
      class="animate-bit-in motion-reduce:animate-none flex size-5 shrink-0 items-center justify-center rounded-[3px] border font-mono text-[10px] {rangeClass[range] ?? 'border-line bg-raised text-ink-dim'}"
      style={`animation-delay: ${Math.min(index, 16) * 14}ms`}
    >
      {bit}
    </div>
  {/each}
</div>
{#if field.legends.length > 0}
  <div class="mt-1 flex flex-wrap gap-2">
    {#each field.legends as legend (legend.className)}
      <div class="flex items-center gap-1 text-[10px] text-ink-muted">
        <div class="size-2.5 rounded-sm {legendClass[legend.className] ?? 'bg-line'}"></div>
        {legend.label}
      </div>
    {/each}
  </div>
{/if}
