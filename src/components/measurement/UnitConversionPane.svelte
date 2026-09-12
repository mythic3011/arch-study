<script lang="ts">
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

<div class="grid2">
  <div class="card">
    <div class="card-title">Data size conversion</div>
    <div class="row2">
      <div class="field">
        <label for="unit-value">Value</label>
        <input id="unit-value" type="number" min="0" placeholder="1" bind:value oninput={recalculate} />
      </div>
      <div class="field">
        <label for="unit-from">From unit</label>
        <select id="unit-from" bind:value={unit} onchange={recalculate}>
          {#each storageUnits as option (option.id)}
            <option value={option.id}>{option.label}</option>
          {/each}
        </select>
      </div>
    </div>
    <div class="hint">{measurementHints.conversion}</div>
  </div>

  <div class="card">
    <div class="card-title">Results</div>
    {#if output}
      <div style="display:flex;flex-direction:column;gap:6px">
        {#each output.results as result (result.unit)}
          <div style="display:flex;justify-content:space-between;padding:4px 8px;background:var(--bg3);border-radius:4px;border:1px solid var(--border)">
            <span style="color:var(--text3);font-size:12px">{result.unit}</span>
            <span style="font-family:var(--mono);font-size:13px;font-weight:600;color:{result.exact ? 'var(--green-t)' : 'var(--text)'}">{result.display}</span>
          </div>
        {/each}
      </div>
    {/if}
  </div>
</div>

<div class="card" style="margin-top:1rem">
  <div class="card-title">Step-by-step working</div>
  {#if output}<StepList steps={output.steps} />{/if}
</div>
