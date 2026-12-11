<script lang="ts">
  import { tw } from "@lib/ui/tw";

  import { visibleError } from "@domain/x86-descriptors/error-visibility";
  import { X86DescriptorsFacade, type CalculationOutput, type DescriptorGeneration } from "@domain/x86-descriptors/services";
  import { descriptorExamples, descriptorGenerations, descriptorPane, x86DescriptorMessages } from "@lib/registries/x86Descriptors";
  import BitFieldList from "@lib/ui/BitFieldList.svelte";
  import Button from "@lib/ui/Button.svelte";
  import ButtonRow from "@lib/ui/ButtonRow.svelte";
  import Card from "@lib/ui/Card.svelte";
  import ErrorText from "@lib/ui/ErrorText.svelte";
  import PaneHint from "@lib/ui/PaneHint.svelte";
  import PrimaryButton from "@lib/ui/PrimaryButton.svelte";
  import SelectField from "@lib/ui/SelectField.svelte";
  import TextField from "@lib/ui/TextField.svelte";
  import VisualizationPane from "@lib/ui/visualization/VisualizationPane.svelte";

  const facade = new X86DescriptorsFacade();
  let generation = $state<DescriptorGeneration>(descriptorPane.initialGeneration);
  let segmentRegister = $state("");
  let descriptor = $state("");
  let offset = $state("");
  let output = $state<CalculationOutput | null>(null);
  let error = $state("");
  let dirty = $state(false);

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

  function markDirty(): void {
    dirty = true;
  }

  function loadExample(): void {
    const example = descriptorExamples[generation];
    segmentRegister = example.segmentRegister;
    descriptor = example.descriptor;
    offset = example.offset;
    dirty = true;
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
    <TextField id="s286" label={descriptorPane.segmentLabel} placeholder={descriptorPane.segmentPlaceholder} bind:value={segmentRegister} oninput={markDirty} />
    <TextField id="d286" label={descriptorPane.descriptorLabel} placeholder={descriptorPane.descriptorPlaceholder} bind:value={descriptor} oninput={markDirty} />
    <TextField id="o286" label={descriptorPane.offsetLabel} placeholder={descriptorPane.offsetPlaceholder} bind:value={offset} oninput={markDirty} />
  </div>
  <ButtonRow>
    <PrimaryButton label={descriptorPane.submitLabel} onclick={decode} />
    <Button label={descriptorPane.exampleLabel} onclick={loadExample} />
  </ButtonRow>
  <ErrorText error={visibleError(dirty, error, x86DescriptorMessages.descriptorRequired)} />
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
