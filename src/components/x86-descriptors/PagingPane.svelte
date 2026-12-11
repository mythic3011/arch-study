<script lang="ts">
  import { tw } from "@lib/ui/tw";

  import { PAPER_PAGING_DIRECTORY_BASE, PAPER_PAGING_DUMP, PAPER_PAGING_LINEAR, walkPagingDump } from "@domain/x86-descriptors/memory-dump";
  import { X86DescriptorsFacade, type CalculationOutput } from "@domain/x86-descriptors/services";
  import { pagingExample, pagingPane } from "@lib/registries/x86Descriptors";
  import BitFieldList from "@lib/ui/BitFieldList.svelte";
  import Button from "@lib/ui/Button.svelte";
  import ButtonRow from "@lib/ui/ButtonRow.svelte";
  import Card from "@lib/ui/Card.svelte";
  import ErrorText from "@lib/ui/ErrorText.svelte";
  import MemoryDumpFigure from "@lib/ui/figures/MemoryDumpFigure.svelte";
  import PaneHint from "@lib/ui/PaneHint.svelte";
  import PrimaryButton from "@lib/ui/PrimaryButton.svelte";
  import TextField from "@lib/ui/TextField.svelte";
  import VisualizationPane from "@lib/ui/visualization/VisualizationPane.svelte";

  const facade = new X86DescriptorsFacade();
  const paperWalk = walkPagingDump(PAPER_PAGING_DUMP, PAPER_PAGING_DIRECTORY_BASE, PAPER_PAGING_LINEAR);
  const paperHighlight = [paperWalk.directoryEntryAddress, paperWalk.pageEntryAddress];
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
  <MemoryDumpFigure dump={PAPER_PAGING_DUMP} highlight={paperHighlight} />
  <div class={tw.row2}>
    <TextField id="lin" label={pagingPane.linearLabel} placeholder={pagingPane.linearPlaceholder} bind:value={linearAddress} />
    <TextField id="pdb" label={pagingPane.directoryBaseLabel} placeholder={pagingPane.directoryBasePlaceholder} bind:value={pageDirectoryBase} />
  </div>
  <div class={tw.row2}>
    <TextField id="pde" label={pagingPane.directoryEntryLabel} placeholder={pagingPane.directoryEntryPlaceholder} bind:value={pageDirectoryEntry} />
    <TextField id="pte" label={pagingPane.tableEntryLabel} placeholder={pagingPane.tableEntryPlaceholder} bind:value={pageTableEntry} />
  </div>
  <ButtonRow>
    <PrimaryButton label={pagingPane.submitLabel} onclick={walk} />
    <Button label={pagingPane.exampleLabel} onclick={loadExample} />
  </ButtonRow>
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
