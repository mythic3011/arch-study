<script lang="ts">
  import { tw } from "@lib/ui/tw";
  import ButtonRow from "@lib/ui/ButtonRow.svelte";
  import Button from "@lib/ui/Button.svelte";
  import Card from "@lib/ui/Card.svelte";
  import DataTable from "@lib/ui/DataTable.svelte";
  import Grid from "@lib/ui/Grid.svelte";
  import Metric from "@lib/ui/Metric.svelte";
  import PaneHint from "@lib/ui/PaneHint.svelte";
  import {
    formatReplacementSteps,
    simulatePageReplacement,
    type ReplacementPolicy,
    type ReplacementResult,
  } from "@domain/memory/page-replacement";
  import type { StepContract } from "@lib/contracts/presentation";
  import {
    pageReplacementCopy,
    pageReplacementPolicies,
    pageReplacementPresets,
  } from "@lib/registries/memory";
  import VisualizationPane from "@lib/ui/visualization/VisualizationPane.svelte";
  import NumberField from "@lib/ui/NumberField.svelte";
  import SelectField from "@lib/ui/SelectField.svelte";
  import TextField from "@lib/ui/TextField.svelte";

  const copy = pageReplacementCopy;
  let presetId = $state(pageReplacementPresets[0]!.id);
  let policy = $state<ReplacementPolicy>("fifo");
  let frames = $state(3);
  let refsText = $state(pageReplacementPresets[0]!.reference);
  let result = $state<ReplacementResult | null>(null);
  let steps = $state<readonly StepContract[]>([]);

  function loadPreset(): void {
    const preset = pageReplacementPresets.find((item) => item.id === presetId) ?? pageReplacementPresets[0]!;
    frames = preset.frames;
    refsText = preset.reference;
    result = null;
    steps = [];
  }

  function parseRefs(text: string): number[] {
    return text
      .trim()
      .split(/[\s,]+/)
      .filter(Boolean)
      .map((token) => Number(token))
      .filter((n) => Number.isFinite(n));
  }

  function run(): void {
    const reference = parseRefs(refsText);
    if (reference.length === 0) return;
    const next = simulatePageReplacement(reference, Math.max(1, frames), policy);
    result = next;
    steps = formatReplacementSteps(next);
  }

  function onPolicyChange(): void {
    if (result) run();
  }
</script>

<Card title={copy.title} class="mb-4">
  <PaneHint>{copy.intro}</PaneHint>
</Card>

<div class={tw.card}>
  <div class="mb-3 grid grid-cols-1 gap-2 study:grid-cols-2">
    <SelectField id="pr-preset" label={copy.presetLabel} bind:value={presetId} options={pageReplacementPresets} onchange={loadPreset} />
    <SelectField id="pr-policy" label={copy.policyLabel} bind:value={policy} options={pageReplacementPolicies} onchange={onPolicyChange} />
    <NumberField id="pr-frames" label={copy.framesLabel} mono min="1" bind:value={frames} />
    <TextField id="pr-refs" label={copy.refsLabel} mono bind:value={refsText} />
  </div>
  <ButtonRow>
    <Button variant="primary" label={copy.run} onclick={run} />
  </ButtonRow>
</div>

{#if result}
  {@const steps_ = result.steps}
  <Grid class="mt-4">
    <Card title={copy.summaryTitle}>
      <div class={tw.summaryGrid}>
        <Metric label="Faults" value={result.faults} />
        <Metric label="Hits" value={result.hits} />
        <Metric label="Refs" value={result.reference.length} />
      </div>
      <div class="mt-3">
        <DataTable headers={["t", "Page", "Result", "Frames"]} wide>
          {#snippet rows()}
            {#each steps_ as step (step.time)}
              <tr class={tw.tableRow}>
                <td class={tw.tableCell}>{step.time}</td>
                <td class={tw.tableCell}>{step.page}</td>
                <td class={tw.tableCell}>{step.hit ? "HIT" : "FAULT"}</td>
                <td class={tw.tableCell}>
                  [{step.frames.map((f) => (f === null ? "-" : String(f))).join(" ")}]
                </td>
              </tr>
            {/each}
          {/snippet}
        </DataTable>
      </div>
    </Card>
    <VisualizationPane
      title="Visualization"
      {steps}
      autoplay={true}
      idleHint="Simulate to visualize replacements."
    />
  </Grid>
{/if}
