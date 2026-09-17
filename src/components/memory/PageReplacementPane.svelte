<script lang="ts">
  import { tw } from "@lib/ui/tw";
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
  import Field from "@lib/ui/Field.svelte";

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
</script>

<div class="{tw.card} mb-4">
  <div class={tw.cardTitle}>{copy.title}</div>
  <div class={tw.hint}>{copy.intro}</div>
</div>

<div class={tw.card}>
  <div class="mb-3 grid grid-cols-1 gap-2 study:grid-cols-2">
    <Field id="pr-preset" label={copy.presetLabel}>
      <select id="pr-preset" bind:value={presetId} onchange={loadPreset}>
        {#each pageReplacementPresets as preset (preset.id)}
          <option value={preset.id}>{preset.label}</option>
        {/each}
      </select>
    </Field>
    <Field id="pr-policy" label={copy.policyLabel}>
      <select id="pr-policy" bind:value={policy}>
        {#each pageReplacementPolicies as option (option.id)}
          <option value={option.id}>{option.label}</option>
        {/each}
      </select>
    </Field>
    <Field id="pr-frames" label={copy.framesLabel}>
      <input id="pr-frames" class="font-mono" type="number" min="1" bind:value={frames} />
    </Field>
    <Field id="pr-refs" label={copy.refsLabel}>
      <input id="pr-refs" class="font-mono" bind:value={refsText} />
    </Field>
  </div>
  <div class={tw.btnRow}>
    <button type="button" class="{tw.btn} {tw.btnPrimary}" onclick={run}>{copy.run}</button>
  </div>
</div>

{#if result}
  <div class="mt-4 {tw.grid2}">
    <div class={tw.card}>
      <div class={tw.cardTitle}>{copy.summaryTitle}</div>
      <div class={tw.summaryGrid}>
        <div class={tw.metric}><div class={tw.metricL}>Faults</div><div class={tw.metricV}>{result.faults}</div></div>
        <div class={tw.metric}><div class={tw.metricL}>Hits</div><div class={tw.metricV}>{result.hits}</div></div>
        <div class={tw.metric}><div class={tw.metricL}>Refs</div><div class={tw.metricV}>{result.reference.length}</div></div>
      </div>
      <div class="mt-3 overflow-x-auto">
        <table class={tw.tableData}>
          <thead>
            <tr>
              <th class={tw.tableHead}>t</th>
              <th class={tw.tableHead}>Page</th>
              <th class={tw.tableHead}>Result</th>
              <th class={tw.tableHead}>Frames</th>
            </tr>
          </thead>
          <tbody>
            {#each result.steps as step (step.time)}
              <tr>
                <td class={tw.tableCell}>{step.time}</td>
                <td class={tw.tableCell}>{step.page}</td>
                <td class={tw.tableCell}>{step.hit ? "HIT" : "FAULT"}</td>
                <td class="{tw.tableCell} font-mono">
                  [{step.frames.map((f) => (f === null ? "-" : String(f))).join(" ")}]
                </td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
    </div>
    <VisualizationPane
      title="Visualization"
      {steps}
      autoplay={true}
      idleHint="Simulate to visualize replacements."
    />
  </div>
{/if}
