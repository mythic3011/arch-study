<script lang="ts">
  import { tw } from "@lib/ui/tw";

  interface Option {
    id: string;
    label: string;
    group?: string;
  }

  interface Props {
    options: readonly Option[];
    value: string;
    onselect: (id: string) => void;
  }

  interface Props2 extends Props {
    /** Above this many options, render a dropdown instead of a chip row. */
    maxChips?: number;
    label?: string;
  }

  let { options, value, onselect, maxChips = 8, label = "Topic" }: Props2 = $props();

  const groups = $derived.by(() => {
    const map = new Map<string, Option[]>();
    for (const option of options) {
      const key = option.group ?? "";
      const list = map.get(key);
      if (list) list.push(option);
      else map.set(key, [option]);
    }
    return [...map].map(([name, items]) => ({ name, items }));
  });
</script>

{#if options.length > maxChips}
  <div class="mb-3 max-w-md">
    <label for="mode-select">{label}</label>
    <select id="mode-select" {value} onchange={(event) => onselect(event.currentTarget.value)}>
      {#each groups as g (g.name)}
        {#if g.name}
          <optgroup label={g.name}>
            {#each g.items as option (option.id)}<option value={option.id}>{option.label}</option>{/each}
          </optgroup>
        {:else}
          {#each g.items as option (option.id)}<option value={option.id}>{option.label}</option>{/each}
        {/if}
      {/each}
    </select>
  </div>
{:else}
<div class={tw.modeRow}>
  {#each options as option (option.id)}
    <button
      type="button"
      class="{tw.modeBtn} {value === option.id ? tw.modeBtnOn : tw.modeBtnOff}"
      aria-pressed={value === option.id}
      onclick={() => onselect(option.id)}
    >{option.label}</button>
  {/each}
</div>
{/if}
