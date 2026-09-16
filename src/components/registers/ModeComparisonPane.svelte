<script lang="ts">
  import { RegistersMediator, RegistersRepository } from "@domain/registers/services";
  import { modeComparison, registersDomainCatalog, type ModeView } from "@lib/registries/registers";
  import StepList from "@lib/ui/StepList.svelte";

  const mediator = new RegistersMediator(new RegistersRepository(registersDomainCatalog));
  let view = $state<ModeView>(modeComparison.initialView);
  let segment = $state(modeComparison.compare.initialSegment); let offset = $state(modeComparison.compare.initialOffset);
  let output = $state<ReturnType<RegistersMediator["compareModes"]> | null>(null);
  function compare(): void { output = mediator.compareModes(segment, offset); }
  $effect(() => { compare(); });
</script>

<div class="card" style="margin-bottom:1rem">
  <div class="card-title">{modeComparison.title}</div>
  <div class="mode-row" style="margin-bottom:.75rem">{#each modeComparison.tabs as tab (tab.id)}<button class:on={view === tab.id} class="mode-btn" onclick={() => view = tab.id}>{tab.label}</button>{/each}</div>
  <div class="hint">{modeComparison.hint.prefix} <b>{modeComparison.hint.realLabel}</b> {modeComparison.hint.real} <b>{modeComparison.hint.protectedLabel}</b> {modeComparison.hint.protected}</div>
</div>

{#if view === "diff"}
  <div class="grid2">{#each modeComparison.cards as card (card.id)}<div class="card mode-compare-card {card.id}-card">
    <div class="card-title">{card.title}</div><div class="instr-display">{card.subtitle}</div>
    {#each card.rows as row (row[0])}<div class="diff-row"><div class="diff-key">{row[0]}</div><div class="diff-value {row[2]}">{row[1]}</div></div>{/each}
    <div class="sep"></div><div class="card-title">{card.mentalTitle}</div><div class="terminal-box">{card.mental}</div>
  </div>{/each}</div>
  <div class="card" style="margin-top:1rem"><div class="card-title">{modeComparison.diffTitle}</div><div class="diff-table">
    <div class="diff-head">{#each modeComparison.diffHeaders as header (header)}<div>{header}</div>{/each}</div>
    {#each modeComparison.diffRows as row (row[0])}<div class="diff-line"><div>{row[0]}</div><div class="minus">{row[1]}</div><div class="plus">{row[2]}</div></div>{/each}
  </div></div>
{:else if view === "flow"}
  <div class="grid2">{#each modeComparison.flows as flow (flow.title)}<div class="card"><div class="card-title">{flow.title}</div><div class="flow-stack">
    {#each flow.nodes as node, index (`${index}-${node}`)}<div class="flow-node {flow.tones[index]}">{node}</div>{#if flow.arrows[index]}<div class="flow-arrow">{flow.arrows[index]}</div>{/if}{/each}
  </div></div>{/each}</div>
  <div class="card" style="margin-top:1rem"><div class="card-title">{modeComparison.compare.title}</div><div class="row2">
    <div class="field"><label for="cmpSeg">{modeComparison.compare.segmentLabel}</label><input id="cmpSeg" bind:value={segment} /></div>
    <div class="field"><label for="cmpOff">{modeComparison.compare.offsetLabel}</label><input id="cmpOff" bind:value={offset} /></div>
  </div><div class="btn-row"><button class="btn primary" onclick={compare}>{modeComparison.compare.action}</button></div>
  {#if output && "error" in output}<div class="err">{output.error}</div>{:else if output}<StepList steps={output.steps} />{/if}</div>
{:else}
  <div class="card"><div class="card-title">{modeComparison.exam.title}</div><div class="exam-box"><div class="exam-q">{modeComparison.exam.question}</div><div class="exam-a"><b>{modeComparison.exam.realLabel}</b> {modeComparison.exam.real}<br /><br /><b>{modeComparison.exam.protectedLabel}</b> {modeComparison.exam.protected}</div></div>
  <div class="hint" style="margin-top:.75rem">{modeComparison.exam.hookPrefix} <b>{modeComparison.exam.hookReal}</b> · <b>{modeComparison.exam.hookProtected}</b></div></div>
{/if}
