<script lang="ts">
  import { tw } from "@lib/ui/tw";

  import { X86DescriptorsFacade, type CalculationOutput } from "@domain/x86-descriptors/services";
  import { pagingExample, pagingPane } from "@lib/registries/x86Descriptors";
  import BitFieldList from "@lib/ui/BitFieldList.svelte";
  import Card from "@lib/ui/Card.svelte";
  import ErrorText from "@lib/ui/ErrorText.svelte";
  import Field from "@lib/ui/Field.svelte";
  import PaneHint from "@lib/ui/PaneHint.svelte";
  import PrimaryButton from "@lib/ui/PrimaryButton.svelte";
  import VisualizationPane from "@lib/ui/visualization/VisualizationPane.svelte";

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

<Card title={pagingPane.inputTitle} class="mb-4">
  <div class={tw.row2}>
    <Field id="lin" label={pagingPane.linearLabel}>
      <input id="lin" placeholder={pagingPane.linearPlaceholder} bind:value={linearAddress} />
    </Field>
    <Field id="pdb" label={pagingPane.directoryBaseLabel}>
      <input id="pdb" placeholder={pagingPane.directoryBasePlaceholder} bind:value={pageDirectoryBase} />
    </Field>
  </div>
  <div class={tw.row2}>
    <Field id="pde" label={pagingPane.directoryEntryLabel}>
      <input id="pde" placeholder={pagingPane.directoryEntryPlaceholder} bind:value={pageDirectoryEntry} />
    </Field>
    <Field id="pte" label={pagingPane.tableEntryLabel}>
      <input id="pte" placeholder={pagingPane.tableEntryPlaceholder} bind:value={pageTableEntry} />
    </Field>
  </div>
  <div class={tw.btnRow}>
    <PrimaryButton label={pagingPane.submitLabel} onclick={walk} />
    <button type="button" class={tw.btn} onclick={loadExample}>{pagingPane.exampleLabel}</button>
  </div>
  <ErrorText {error} />
</Card>

<VisualizationPane
  title={pagingPane.resultTitle}
  steps={output?.steps ?? []}
  open={output !== null}
  autoplay={true}
  idleHint="Decode an address to visualize paging."
>
  {#if output}
    <BitFieldList fields={output.bitFields} />
  {/if}
</VisualizationPane>
<PaneHint>{pagingPane.hint}</PaneHint>
