<script lang="ts">
  import { tw } from "@lib/ui/tw";

  import { MeasurementService } from "@domain/measurement/services";
  import { measurementHints, storageUnits, type StorageUnit } from "@lib/registries/measurement";
  import Field from "@lib/ui/Field.svelte";
  import KvRow from "@lib/ui/KvRow.svelte";
  import StepList from "@lib/ui/StepList.svelte";
  import { parseWith, storageValue } from "@lib/validation";

  const service = new MeasurementService();

  let value = $state("1");
  let unit = $state<StorageUnit>("byte");
  let output = $state<ReturnType<MeasurementService["convertUnits"]>>(null);
  let error = $state("");

  function recalculate(): void {
    const parsed = parseWith(storageValue, value);
    if (!parsed.ok) {
      error = parsed.error;
      output = null;
      return;
    }
    error = "";
    output = service.convertUnits(parsed.value, unit);
  }

  $effect(() => {
    void value;
    void unit;
    recalculate();
  });
</script>

<div class={tw.grid2}>
  <div class={tw.card}>
    <div class={tw.cardTitle}>Data size conversion</div>
    <div class={tw.row2}>
      <Field id="unit-value" label="Value" {error}>
        <input id="unit-value" type="number" min="0" placeholder="1" bind:value oninput={recalculate} />
      </Field>
      <Field id="unit-from" label="From unit">
        <select id="unit-from" bind:value={unit} onchange={recalculate}>
          {#each storageUnits as option (option.id)}
            <option value={option.id}>{option.label}</option>
          {/each}
        </select>
      </Field>
    </div>
    <div class={tw.hint}>{measurementHints.conversion}</div>
  </div>

  <div class={tw.card}>
    <div class={tw.cardTitle}>Results</div>
    {#if output}
      <div class="flex flex-col gap-1.5">
        {#each output.results as result (result.unit)}
          <KvRow label={result.unit} value={result.display} tone={result.exact ? "ok" : "ink"} />
        {/each}
      </div>
    {/if}
  </div>
</div>

<div class={tw.card}>
  <div class={tw.cardTitle}>Step-by-step working</div>
  {#if output}<StepList steps={output.steps} />{/if}
</div>
