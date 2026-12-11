<script lang="ts">
  import type { FigureSpec } from "@domain/figures/figure-spec";
  import DescriptorLayoutFigure from "./DescriptorLayoutFigure.svelte";
  import EncoderTruthTable from "./EncoderTruthTable.svelte";
  import InterruptCircuitFigure from "./InterruptCircuitFigure.svelte";
  import IvtDumpFigure from "./IvtDumpFigure.svelte";
  import MemoryDumpFigure from "./MemoryDumpFigure.svelte";

  interface Props {
    figure: FigureSpec;
  }

  let { figure }: Props = $props();
</script>

{#if figure.kind === "interrupt-circuit"}
  <InterruptCircuitFigure encoder={figure.encoder} />
{:else if figure.kind === "encoder-table"}
  <EncoderTruthTable {figure} />
{:else if figure.kind === "descriptor-layout"}
  <DescriptorLayoutFigure caption={figure.caption} layouts={figure.layouts} />
{:else if figure.kind === "memory-dump"}
  <MemoryDumpFigure dump={figure.dump} />
{:else}
  <IvtDumpFigure {figure} />
{/if}
