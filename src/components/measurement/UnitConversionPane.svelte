<script lang="ts">
  import { tw } from "@lib/ui/tw";

  import { storageUnits, measurementHints, type StorageUnit } from "@lib/registries/measurement";
  import { MeasurementService } from "@domain/measurement/services";
  import StepList from "@lib/ui/StepList.svelte";

  const service = new MeasurementService();

  let value = $state("1");
  let unit = $state<StorageUnit>("byte");
  let output = $state<ReturnType<MeasurementService["convertUnits"]>>(null);

  function recalculate(): void {
    output = service.convertUnits(Number.parseFloat(value), unit);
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
      <div class={tw.field}>
        <label for="unit-value">Value</label>
        <input id="unit-value" type="number" min="0" placeholder="1" bind:value oninput={recalculate} />
      </div>
      <div class={tw.field}>
        <label for="unit-from">From unit</label>
        <select id="unit-from" bind:value={unit} onchange={recalculate}>
          {#each storageUnits as option (option.id)}
            <option value={option.id}>{option.label}</option>
          {/each}
        </select>
      </div>
    </div>
    <div class={tw.hint}>{measurementHints.conversion}</div>
  </div>

  <div class={tw.card}>
    <div class={tw.cardTitle}>Results</div>
    {#if output}
      <div class="flex flex-col gap-1.5">
        {#each output.results as result (result.unit)}
          <div class="flex justify-between rounded border border-line bg-raised px-2 py-1">
            <span class="text-xs text-ink-dim">{result.unit}</span>
            <span class="font-mono text-[13px] font-semibold {result.exact ? 'text-ok-ink' : 'text-ink'}">{result.display}</span>
          </div>
        {/each}
      </div>
    {/if}
  </div>
</div>

<div class={tw.card}>
  <div class={tw.cardTitle}>Step-by-step working</div>
  {#if output}<StepList steps={output.steps} />{/if}
</div>
