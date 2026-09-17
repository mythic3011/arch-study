<script lang="ts">
  import { tw } from "@lib/ui/tw";

  import { X86DescriptorsFacade, type CalculationOutput, type DescriptorGeneration } from "@domain/x86-descriptors/services";
  import { descriptorExamples, descriptorGenerations, descriptorPane } from "@lib/registries/x86Descriptors";
  import BitFieldList from "@lib/ui/BitFieldList.svelte";
  import Card from "@lib/ui/Card.svelte";
  import ErrorText from "@lib/ui/ErrorText.svelte";
  import Field from "@lib/ui/Field.svelte";
  import PaneHint from "@lib/ui/PaneHint.svelte";
  import PrimaryButton from "@lib/ui/PrimaryButton.svelte";
  import SelectField from "@lib/ui/SelectField.svelte";
  import VisualizationPane from "@lib/ui/visualization/VisualizationPane.svelte";

  const facade = new X86DescriptorsFacade();
  let generation = $state<DescriptorGeneration>(descriptorPane.initialGeneration);
  let segmentRegister = $state("");
  let descriptor = $state("");
  let offset = $state("");
  let output = $state<CalculationOutput | null>(null);
  let error = $state("");

  function decode(): void {
    const result = facade.decodeDescriptor({ segmentRegister, descriptor, offset, generation });
    if ("error" in result) {
      error = result.error;
      output = null;
      return;
    }
    error = "";
    output = result;
  }

  function loadExample(): void {
    const example = descriptorExamples[generation];
    segmentRegister = example.segmentRegister;
    descriptor = example.descriptor;
    offset = example.offset;
  }

  const captions = $derived<Readonly<Record<number, string>>>(
    generation === "386"
      ? { 1: descriptorPane.flagsBitsTitle, 2: descriptorPane.accessBitsTitle }
      : { 1: descriptorPane.accessBitsTitle },
  );
</script>

<Card title={descriptorPane.inputTitle} class="mb-4">
  <SelectField id="descGen" label={descriptorPane.generationLabel} bind:value={generation} options={descriptorGenerations} />
  <div class={tw.row3}>
    <Field id="s286" label={descriptorPane.segmentLabel}>
      <input id="s286" placeholder={descriptorPane.segmentPlaceholder} bind:value={segmentRegister} />
    </Field>
    <Field id="d286" label={descriptorPane.descriptorLabel}>
      <input id="d286" placeholder={descriptorPane.descriptorPlaceholder} bind:value={descriptor} />
    </Field>
    <Field id="o286" label={descriptorPane.offsetLabel}>
      <input id="o286" placeholder={descriptorPane.offsetPlaceholder} bind:value={offset} />
    </Field>
  </div>
  <div class={tw.btnRow}>
    <PrimaryButton label={descriptorPane.submitLabel} onclick={decode} />
    <button type="button" class={tw.btn} onclick={loadExample}>{descriptorPane.exampleLabel}</button>
  </div>
  <ErrorText {error} />
</Card>

<VisualizationPane
  title={descriptorPane.resultTitle}
  steps={output?.steps ?? []}
  open={output !== null}
  autoplay={true}
  idleHint="Decode a descriptor to visualize fields."
>
  {#if output}
    <BitFieldList fields={output.bitFields} {captions} />
  {/if}
</VisualizationPane>
<PaneHint>{descriptorPane.hints[generation]}</PaneHint>
