<script lang="ts">
  import { tw } from "@lib/ui/tw";
  import DataTable from "@lib/ui/DataTable.svelte";

  import { MeasurementService } from "@domain/measurement/services";
  import { measurementHints, storageUnits, type StorageUnit } from "@lib/registries/measurement";
  import Field from "@lib/ui/Field.svelte";
  import PageHeader from "@lib/ui/PageHeader.svelte";
  import PaneHint from "@lib/ui/PaneHint.svelte";
  import PageWorkspace from "@lib/ui/PageWorkspace.svelte";
  import SelectField from "@lib/ui/SelectField.svelte";
  import StepStage from "@lib/ui/visualization/StepStage.svelte";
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

<PageHeader
  title="Unit conversion"
  subtitle="Convert a data size between bytes, KB, MB, GB and bits."
>
  {#snippet rules()}{measurementHints.conversion}{/snippet}
</PageHeader>

<PageWorkspace>
  {#snippet rail()}
    <div class={tw.railTitle}>Input</div>
    <Field id="unit-value" label="Value" {error}>
      <input id="unit-value" type="number" min="0" placeholder="1" bind:value oninput={recalculate} />
    </Field>
    <SelectField id="unit-from" label="From unit" bind:value={unit} options={storageUnits} />
  {/snippet}

  {#snippet primary()}
    <div class={tw.railTitle}>Results</div>
    {#if output}
      {@const results = output.results}
      <DataTable headers={["Unit", "Value"]}>
        {#snippet rows()}
          {#each results as result (result.unit)}
            <tr class={tw.tableRow}>
              <td class={tw.tableCell}>{result.unit}</td>
              <td class="{tw.tableCell} {result.exact ? tw.toneOk : ''}">{result.display}</td>
            </tr>
          {/each}
        {/snippet}
      </DataTable>
    {:else}
      <PaneHint>Enter a value to see the conversions.</PaneHint>
    {/if}
  {/snippet}
</PageWorkspace>

<StepStage steps={output?.steps ?? []} idleHint="Convert to visualize the working." />
