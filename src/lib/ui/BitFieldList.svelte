<script lang="ts">
  import type { BitFieldContract } from "@lib/contracts/binary";
  import BitField from "@lib/ui/BitField.svelte";

  interface Props {
    fields: readonly BitFieldContract[];
    /** Optional caption above a given field index. */
    captions?: Readonly<Record<number, string>>;
  }

  let { fields, captions = {} }: Props = $props();
</script>

{#each fields as field, index (index)}
  <div class="mt-2">
    {#if captions[index]}
      <div class="mb-1 text-[13px] text-ink-muted">{captions[index]}</div>
    {/if}
    <BitField {field} />
  </div>
{/each}
