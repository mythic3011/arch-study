<script lang="ts">
  import type { DescriptorLayout } from "@domain/x86-descriptors/descriptor-layout";

  interface Props {
    caption: string;
    layouts: readonly DescriptorLayout[];
  }

  let { caption, layouts }: Props = $props();
  const BYTE = "px-2 py-1.5 text-center font-mono text-xs text-ink-muted";
  const CELL = "border border-line-strong bg-raised px-2 py-1.5 text-center font-mono text-xs text-ink";
</script>

<figure class="mb-3" data-figure="descriptor-layout">
  <div class="flex flex-wrap gap-6">
    {#each layouts as layout (layout.title)}
      <div class="overflow-x-auto" data-layout={layout.title}>
        <div class="mb-1 text-xs font-semibold text-ink">{layout.title}</div>
        <table class="table-fixed border-collapse">
          <colgroup>
            <col class="w-8" />
            {#each Array.from({ length: 16 }, (_, i) => i) as i (i)}<col class="w-5" />{/each}
            <col class="w-8" />
          </colgroup>
          <tbody>
            {#each layout.rows as row (row.leftByte)}
              <tr>
                <td class={BYTE}>{row.leftByte}</td>
                {#each row.cells as cell, c (c)}<td class={CELL} colspan={cell.bits}>{cell.label}</td>{/each}
                <td class={BYTE}>{row.rightByte}</td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
    {/each}
  </div>
  <figcaption class="mt-1.5 text-[13px] font-semibold text-ink">{caption}</figcaption>
</figure>
