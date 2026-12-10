<script lang="ts">
  import { tw } from "@lib/ui/tw";
  import Button from "@lib/ui/Button.svelte";
  import type { QueueEditorRow } from "./drawing-types";

  interface Props {
    /** Entities a chip can be picked from (the question's process / thread list). */
    options: readonly string[];
    rows: QueueEditorRow[];
    disabled?: boolean;
  }

  let { options, rows = $bindable(), disabled = false }: Props = $props();

  function addRow(): void {
    rows = [...rows, { t: "", chips: [], nil: false }];
  }
  function removeRow(index: number): void {
    rows = rows.filter((_, i) => i !== index);
  }
  function addChip(index: number, id: string): void {
    rows = rows.map((row, i) => (i === index ? { ...row, chips: [...row.chips, id], nil: false } : row));
  }
  function removeChip(index: number, chip: number): void {
    rows = rows.map((row, i) => (i === index ? { ...row, chips: row.chips.filter((_, c) => c !== chip) } : row));
  }
  function setNil(index: number): void {
    rows = rows.map((row, i) => (i === index ? { ...row, chips: [], nil: true } : row));
  }
  function setT(index: number, value: string): void {
    rows = rows.map((row, i) => (i === index ? { ...row, t: value } : row));
  }
</script>

<div class="flex flex-col gap-2">
  {#each rows as row, index (index)}
    <div class="flex flex-wrap items-center gap-2 font-mono text-sm text-ink">
      <span>T =</span>
      <input
        type="text"
        inputmode="decimal"
        class="w-16 rounded-md border border-line bg-raised px-2 py-1 text-ink"
        value={row.t}
        {disabled}
        aria-label="Time instant"
        oninput={(event) => setT(index, event.currentTarget.value)}
      />
      <span>Q =</span>
      {#if row.nil}
        <span class="{tw.tag} {tw.tagOk}">Nil</span>
      {/if}
      {#each row.chips as chip, chipIndex (chipIndex)}
        <button
          type="button"
          class="{tw.tag} border border-line bg-raised text-ink"
          {disabled}
          aria-label="Remove {chip}"
          onclick={() => removeChip(index, chipIndex)}>{chip} ✕</button
        >
      {/each}
      {#if !disabled}
        {#each options as option (option)}
          <button type="button" class="{tw.tag} border border-dashed border-line text-ink-dim hover:text-ink" onclick={() => addChip(index, option)}>＋{option}</button>
        {/each}
        <button type="button" class="{tw.tag} border border-dashed border-line text-ink-dim hover:text-ink" onclick={() => setNil(index)}>Nil</button>
        <button type="button" class="{tw.tag} text-bad-ink" aria-label="Delete row" onclick={() => removeRow(index)}>delete row</button>
      {/if}
    </div>
  {/each}
  {#if !disabled}
    <div><Button label="[add new]" onclick={addRow} /></div>
  {/if}
</div>
