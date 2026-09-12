<script lang="ts">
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

<div class="card" style="margin-bottom:1rem">
  <div class="card-title">{descriptorPane.inputTitle}</div>
  <div class="row3">
    <div class="field"><label for="s286">{descriptorPane.segmentLabel}</label><input id="s286" placeholder={descriptorPane.segmentPlaceholder} bind:value={segmentRegister} /></div>
    <div class="field"><label for="d286">{descriptorPane.descriptorLabel}</label><input id="d286" placeholder={descriptorPane.descriptorPlaceholder} bind:value={descriptor} /></div>
    <div class="field"><label for="o286">{descriptorPane.offsetLabel}</label><input id="o286" placeholder={descriptorPane.offsetPlaceholder} bind:value={offset} /></div>
  </div>
  <div class="btn-row">
    <button class="btn primary" onclick={decode}>{descriptorPane.submitLabel}</button>
    <button class="btn" onclick={loadExample}>{descriptorPane.exampleLabel}</button>
  </div>
  {#if error}<div class="err">{error}</div>{/if}
</div>
<div class="card">
  <div class="card-title">{descriptorPane.resultTitle}</div>
  {#if output}
    <StepList steps={output.steps} />
    {#each output.bitFields as field, index (index)}
      <div style="margin-top:.5rem">
        {#if index === 1}<div style="font-size:11px;color:var(--text3);margin-bottom:4px">{descriptorPane.accessBitsTitle}</div>{/if}
        <BitField {field} />
      </div>
    {/each}
  {/if}
</div>
<div class="hint" style="margin-top:.75rem">{descriptorPane.hint}</div>
