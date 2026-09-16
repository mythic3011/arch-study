<script lang="ts">
  import { tw } from "@lib/ui/tw";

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

<div class="{tw.card} mb-4">
  <div class={tw.cardTitle}>{pagingPane.inputTitle}</div>
  <div class={tw.row2}>
    <div class={tw.field}><label for="lin">{pagingPane.linearLabel}</label><input id="lin" placeholder={pagingPane.linearPlaceholder} bind:value={linearAddress} /></div>
    <div class={tw.field}><label for="pdb">{pagingPane.directoryBaseLabel}</label><input id="pdb" placeholder={pagingPane.directoryBasePlaceholder} bind:value={pageDirectoryBase} /></div>
  </div>
  <div class={tw.row2}>
    <div class={tw.field}><label for="pde">{pagingPane.directoryEntryLabel}</label><input id="pde" placeholder={pagingPane.directoryEntryPlaceholder} bind:value={pageDirectoryEntry} /></div>
    <div class={tw.field}><label for="pte">{pagingPane.tableEntryLabel}</label><input id="pte" placeholder={pagingPane.tableEntryPlaceholder} bind:value={pageTableEntry} /></div>
  </div>
  <div class={tw.btnRow}>
    <button class="{tw.btn} {tw.btnPrimary}" onclick={walk}>{pagingPane.submitLabel}</button>
    <button class={tw.btn} onclick={loadExample}>{pagingPane.exampleLabel}</button>
  </div>
  {#if error}<div class={tw.err}>{error}</div>{/if}
</div>
<div class={tw.card}>
  <div class={tw.cardTitle}>{pagingPane.resultTitle}</div>
  {#if output}
    <StepList steps={output.steps} />
    {#each output.bitFields as field, index (index)}
      <div style:margin-top={index === 0 ? "0" : ".5rem"}><BitField {field} /></div>
    {/each}
  {/if}
</div>
<div class={tw.hint}>{pagingPane.hint}</div>
