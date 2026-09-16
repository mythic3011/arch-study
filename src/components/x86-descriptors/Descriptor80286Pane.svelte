<script lang="ts">
  import { tw } from "@lib/ui/tw";

  import { X86DescriptorsFacade, type CalculationOutput } from "@domain/x86-descriptors/services";
  import { descriptorExample, descriptorPane } from "@lib/registries/x86Descriptors";
  import BitField from "@lib/ui/BitField.svelte";
  import StepList from "@lib/ui/StepList.svelte";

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

<div class="{tw.card} mb-4">
  <div class={tw.cardTitle}>{descriptorPane.inputTitle}</div>
  <div class={tw.row3}>
    <div class={tw.field}><label for="s286">{descriptorPane.segmentLabel}</label><input id="s286" placeholder={descriptorPane.segmentPlaceholder} bind:value={segmentRegister} /></div>
    <div class={tw.field}><label for="d286">{descriptorPane.descriptorLabel}</label><input id="d286" placeholder={descriptorPane.descriptorPlaceholder} bind:value={descriptor} /></div>
    <div class={tw.field}><label for="o286">{descriptorPane.offsetLabel}</label><input id="o286" placeholder={descriptorPane.offsetPlaceholder} bind:value={offset} /></div>
  </div>
  <div class={tw.btnRow}>
    <button class="{tw.btn} {tw.btnPrimary}" onclick={decode}>{descriptorPane.submitLabel}</button>
    <button class={tw.btn} onclick={loadExample}>{descriptorPane.exampleLabel}</button>
  </div>
  {#if error}<div class={tw.err}>{error}</div>{/if}
</div>
<div class={tw.card}>
  <div class={tw.cardTitle}>{descriptorPane.resultTitle}</div>
  {#if output}
    <StepList steps={output.steps} />
    {#each output.bitFields as field, index (index)}
      <div class="mt-2">
        {#if index === 1}<div class="mb-1 text-[11px] text-ink-dim">{descriptorPane.accessBitsTitle}</div>{/if}
        <BitField {field} />
      </div>
    {/each}
  {/if}
</div>
<div class={tw.hint}>{descriptorPane.hint}</div>
