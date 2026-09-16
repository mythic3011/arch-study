<script lang="ts">
  import { tw } from "@lib/ui/tw";

  import { nibbleBitField } from "@domain/measurement/bit-field";
  import { MeasurementService } from "@domain/measurement/services";
  import { numberBases } from "@lib/registries/measurement";
  import BitField from "@lib/ui/BitField.svelte";
  import Field from "@lib/ui/Field.svelte";
  import KvRow from "@lib/ui/KvRow.svelte";
  import StepList from "@lib/ui/StepList.svelte";
  import { digitsForBase, parseWith, radix } from "@lib/validation";

  const service = new MeasurementService();

  let value = $state("FF");
  let base = $state("16");
  let output = $state<ReturnType<MeasurementService["convertNumber"]> | null>(null);
  let error = $state("");

  function convert(): void {
    const parsedBase = parseWith(radix, base);
    if (!parsedBase.ok) {
      error = parsedBase.error;
      output = null;
      return;
    }
    const parsedDigits = parseWith(digitsForBase(parsedBase.value), value);
    if (!parsedDigits.ok) {
      error = parsedDigits.error;
      output = null;
      return;
    }
    const result = service.convertNumber(parsedDigits.value, parsedBase.value);
    if ("error" in result) {
      error = result.error;
      output = null;
      return;
    }
    error = "";
    output = result;
  }

  $effect(() => {
    void value;
    void base;
    convert();
  });

  const bitField = $derived(output && !("error" in output) ? nibbleBitField(output) : null);
</script>

<div class={tw.grid2}>
  <div class={tw.card}>
    <div class={tw.cardTitle}>Input</div>
    <div class={tw.row2}>
      <Field id="base-value" label="Value" {error}>
        <input id="base-value" placeholder="FF" bind:value oninput={convert} />
      </Field>
      <Field id="base-radix" label="Base">
        <select id="base-radix" bind:value={base} onchange={convert}>
          {#each numberBases as option (option.id)}
            <option value={option.id}>{option.label}</option>
          {/each}
        </select>
      </Field>
    </div>
    <div class={tw.btnRow}><button class="{tw.btn} {tw.btnPrimary}" onclick={convert}>Convert</button></div>
  </div>

  <div class={tw.card}>
    <div class={tw.cardTitle}>All representations</div>
    {#if output && !("error" in output)}
      <div class="flex flex-col gap-1.5">
        {#each output.representations as representation (representation.label)}
          <KvRow label={representation.label} value={representation.value} />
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
