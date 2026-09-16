<script lang="ts">
  import { tw } from "@lib/ui/tw";

  import { X86DescriptorsFacade, type CalculationOutput } from "@domain/x86-descriptors/services";
  import { descriptorExample, descriptorPane } from "@lib/registries/x86Descriptors";
  import BitFieldList from "@lib/ui/BitFieldList.svelte";
  import Card from "@lib/ui/Card.svelte";
  import ErrorText from "@lib/ui/ErrorText.svelte";
  import Field from "@lib/ui/Field.svelte";
  import PaneHint from "@lib/ui/PaneHint.svelte";
  import PrimaryButton from "@lib/ui/PrimaryButton.svelte";
  import AnimatedSteps from "@lib/ui/AnimatedSteps.svelte";

  const facade = new X86DescriptorsFacade();
  let segmentRegister = $state("");
  let descriptor = $state("");
  let offset = $state("");
  let output = $state<CalculationOutput | null>(null);
  let error = $state("");

  function decode(): void {
    const result = facade.decodeDescriptor({ segmentRegister, descriptor, offset });
    if ("error" in result) {
      error = result.error;
      output = null;
      return;
    }
    error = "";
    output = result;
  }

  function loadExample(): void {
    segmentRegister = descriptorExample.segmentRegister;
    descriptor = descriptorExample.descriptor;
    offset = descriptorExample.offset;
  }
</script>

<Card title={descriptorPane.inputTitle} class="mb-4">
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

<Card title={descriptorPane.resultTitle}>
  {#if output}
    <AnimatedSteps steps={output.steps} />
    <BitFieldList fields={output.bitFields} captions={{ 1: descriptorPane.accessBitsTitle }} />
  {/if}
</Card>
<PaneHint>{descriptorPane.hint}</PaneHint>
