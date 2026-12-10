<script lang="ts">
  import { tw } from "@lib/ui/tw";

  import { nibbleBitField } from "@domain/measurement/bit-field";
  import { MeasurementService } from "@domain/measurement/services";
  import { numberBases } from "@lib/registries/measurement";
  import BitField from "@lib/ui/BitField.svelte";
  import Button from "@lib/ui/Button.svelte";
  import ButtonRow from "@lib/ui/ButtonRow.svelte";
  import Card from "@lib/ui/Card.svelte";
  import Grid from "@lib/ui/Grid.svelte";
  import SelectField from "@lib/ui/SelectField.svelte";
  import TextField from "@lib/ui/TextField.svelte";
  import KvRow from "@lib/ui/KvRow.svelte";
  import VisualizationPane from "@lib/ui/visualization/VisualizationPane.svelte";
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

<Grid>
  <Card title="Input">
    <div class={tw.row2}>
      <TextField id="base-value" label="Value" {error} placeholder="FF" bind:value oninput={convert} />
      <SelectField id="base-radix" label="Base" bind:value={base} options={numberBases} />
    </div>
    <ButtonRow><Button variant="primary" label="Convert" onclick={convert} /></ButtonRow>
  </Card>

  <Card title="All representations">
    {#if output && !("error" in output)}
      <div class="flex flex-col gap-1.5">
        {#each output.representations as representation (representation.label)}
          <KvRow label={representation.label} value={representation.value} />
        {/each}
      </div>
    {/if}
  </Card>
</Grid>

<VisualizationPane
  title="Visualization"
  steps={output && !("error" in output) ? output.steps : []}
  open={!!(output && !("error" in output))}
  idleHint="Convert a value to visualize bases and bits."
>
  {#if bitField}
    <div class="mt-2">
      <div class="mb-1 text-[11px] text-ink-dim">Bit visual — nibble groups</div>
      <BitField field={bitField} />
    </div>
  {/if}
</VisualizationPane>
