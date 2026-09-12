<script lang="ts">
  import { X86DescriptorsFacade, type CalculationOutput } from "@domain/x86-descriptors/services";
  import { pagingExample, pagingPane } from "@lib/registries/x86Descriptors";
  import BitField from "@lib/ui/BitField.svelte";
  import StepList from "@lib/ui/StepList.svelte";

  const facade = new X86DescriptorsFacade();
  let linearAddress = $state("");
  let pageDirectoryBase = $state("");
  let pageDirectoryEntry = $state("");
  let pageTableEntry = $state("");
  let output = $state<CalculationOutput | null>(null);
  let error = $state("");

  function walk(): void {
    const result = facade.walkPages({ linearAddress, pageDirectoryBase, pageDirectoryEntry, pageTableEntry });
    if ("error" in result) {
      error = result.error;
      output = null;
      return;
    }
    error = "";
    output = result;
  }

  function loadExample(): void {
    linearAddress = pagingExample.linearAddress;
    pageDirectoryBase = pagingExample.pageDirectoryBase;
    pageDirectoryEntry = pagingExample.pageDirectoryEntry;
    pageTableEntry = pagingExample.pageTableEntry;
  }
</script>

<div class="card" style="margin-bottom:1rem">
  <div class="card-title">{pagingPane.inputTitle}</div>
  <div class="row2">
    <div class="field"><label for="lin">{pagingPane.linearLabel}</label><input id="lin" placeholder={pagingPane.linearPlaceholder} bind:value={linearAddress} /></div>
    <div class="field"><label for="pdb">{pagingPane.directoryBaseLabel}</label><input id="pdb" placeholder={pagingPane.directoryBasePlaceholder} bind:value={pageDirectoryBase} /></div>
  </div>
  <div class="row2">
    <div class="field"><label for="pde">{pagingPane.directoryEntryLabel}</label><input id="pde" placeholder={pagingPane.directoryEntryPlaceholder} bind:value={pageDirectoryEntry} /></div>
    <div class="field"><label for="pte">{pagingPane.tableEntryLabel}</label><input id="pte" placeholder={pagingPane.tableEntryPlaceholder} bind:value={pageTableEntry} /></div>
  </div>
  <div class="btn-row">
    <button class="btn primary" onclick={walk}>{pagingPane.submitLabel}</button>
    <button class="btn" onclick={loadExample}>{pagingPane.exampleLabel}</button>
  </div>
  {#if error}<div class="err">{error}</div>{/if}
</div>
<div class="card">
  <div class="card-title">{pagingPane.resultTitle}</div>
  {#if output}
    <StepList steps={output.steps} />
    {#each output.bitFields as field, index (index)}
      <div style:margin-top={index === 0 ? "0" : ".5rem"}><BitField {field} /></div>
    {/each}
  {/if}
</div>
<div class="hint" style="margin-top:.75rem">{pagingPane.hint}</div>
