<script lang="ts">
  import { tw } from "@lib/ui/tw";

  import { numberBases } from "@lib/registries/measurement";
  import { MeasurementService } from "@domain/measurement/services";
  import StepList from "@lib/ui/StepList.svelte";
  import BitField from "@lib/ui/BitField.svelte";
  import type { BitFieldContract } from "@lib/contracts/binary";

  const service = new MeasurementService();

  let value = $state("FF");
  let base = $state("16");
  let output = $state<ReturnType<MeasurementService["convertNumber"]> | null>(null);
  let error = $state("");

  function convert(): void {
    const result = service.convertNumber(value, Number.parseInt(base, 10));
    if ("error" in result) {
      error = result.error;
      output = null;
    } else {
      error = "";
      output = result;
    }
  }

  $effect(() => {
    void value;
    void base;
    convert();
  });

  const bitField = $derived<BitFieldContract | null>(buildBitField(output));

  function buildBitField(result: typeof output): BitFieldContract | null {
    if (!result || "error" in result) return null;
    let position = 0;
    const ranges = result.nibbles.map((nibble) => {
      const range = { start: position, end: position + nibble.length, className: position / 4 % 2 === 0 ? "c0" : "c1" };
      position += nibble.length;
      return range;
    });
    return {
      bits: result.bits,
      ranges,
      legends: [
        { className: "c0", label: "nibble (even)" },
        { className: "c1", label: "nibble (odd)" },
      ],
    };
  }
</script>

<div class={tw.grid2}>
  <div class={tw.card}>
    <div class={tw.cardTitle}>Input</div>
    <div class={tw.row2}>
      <div class={tw.field}>
        <label for="base-value">Value</label>
        <input id="base-value" placeholder="FF" bind:value oninput={convert} />
      </div>
      <div class={tw.field}>
        <label for="base-radix">Base</label>
        <select id="base-radix" bind:value={base} onchange={convert}>
          {#each numberBases as option (option.id)}
            <option value={option.id}>{option.label}</option>
          {/each}
        </select>
      </div>
    </div>
    <div class={tw.btnRow}><button class="{tw.btn} {tw.btnPrimary}" onclick={convert}>Convert</button></div>
    {#if error}<div class={tw.err}>{error}</div>{/if}
  </div>

  <div class={tw.card}>
    <div class={tw.cardTitle}>All representations</div>
    {#if output && !("error" in output)}
      <div class="flex flex-col gap-1.5">
        {#each output.representations as representation (representation.label)}
          <div class="flex justify-between rounded border border-line bg-raised px-2 py-1">
            <span class="text-xs text-ink-dim">{representation.label}</span>
            <span class="font-mono text-[13px] font-semibold text-ink">{representation.value}</span>
          </div>
        {/each}
      </div>
    {/if}
  </div>
</div>

<div class={tw.card}>
  <div class={tw.cardTitle}>Step-by-step + bit visual</div>
  {#if output && !("error" in output)}
    <StepList steps={output.steps} />
    {#if bitField}
      <div class="mt-2">
        <div class="mb-1 text-[11px] text-ink-dim">Bit visual — nibble groups</div>
        <BitField field={bitField} />
      </div>
    {/if}
  {/if}
</div>
