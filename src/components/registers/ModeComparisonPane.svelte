<script lang="ts">
  import { tw } from "@lib/ui/tw";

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

<div class="{tw.card} mb-4">
  <div class={tw.cardTitle}>{modeComparison.title}</div>
  <div class={tw.modeRow}>{#each modeComparison.tabs as tab (tab.id)}<button class="{tw.modeBtn} {view === tab.id ? tw.modeBtnOn : ''}" onclick={() => view = tab.id}>{tab.label}</button>{/each}</div>
  <div class={tw.hint}>{modeComparison.hint.prefix} <b>{modeComparison.hint.realLabel}</b> {modeComparison.hint.real} <b>{modeComparison.hint.protectedLabel}</b> {modeComparison.hint.protected}</div>
</div>

{#if view === "diff"}
  <div class={tw.grid2}>{#each modeComparison.cards as card (card.id)}<div class={tw.card}>
    <div class={tw.cardTitle}>{card.title}</div><div class={tw.instr}>{card.subtitle}</div>
    {#each card.rows as row (row[0])}<div class={tw.diffRow}><div class={tw.diffKey}>{row[0]}</div><div class="{tw.diffValue} {row[2] === 'ok' ? 'text-ok-ink' : row[2] === 'bad' ? 'text-bad-ink' : ''}">{row[1]}</div></div>{/each}
    <div class={tw.sep}></div><div class={tw.cardTitle}>{card.mentalTitle}</div><div class={tw.terminal}>{card.mental}</div>
  </div>{/each}</div>
  <div class={tw.card}><div class={tw.cardTitle}>{modeComparison.diffTitle}</div><div class={tw.diffTable}>
    <div class={tw.diffHead}>{#each modeComparison.diffHeaders as header (header)}<div class={tw.diffCell}>{header}</div>{/each}</div>
    {#each modeComparison.diffRows as row (row[0])}<div class={tw.diffLine}><div class="{tw.diffCell} bg-raised font-sans font-semibold text-ink-dim study:bg-transparent study:font-normal">{row[0]}</div><div class="{tw.diffCell} {tw.minus}">{row[1]}</div><div class="{tw.diffCell} {tw.plus}">{row[2]}</div></div>{/each}
  </div></div>
{:else if view === "flow"}
  <div class={tw.grid2}>{#each modeComparison.flows as flow (flow.title)}<div class={tw.card}><div class={tw.cardTitle}>{flow.title}</div><div class={tw.flowStack}>
    {#each flow.nodes as node, index (`${index}-${node}`)}<div class="{tw.flowNode} {flow.tones[index] === 'ok-node' ? tw.flowNodeOk : flow.tones[index] === 'bad-node' ? tw.flowNodeBad : ''}">{node}</div>{#if flow.arrows[index]}<div class={tw.flowArrow}>{flow.arrows[index]}</div>{/if}{/each}
  </div></div>{/each}</div>
  <div class={tw.card}><div class={tw.cardTitle}>{modeComparison.compare.title}</div><div class={tw.row2}>
    <div class={tw.field}><label for="cmpSeg">{modeComparison.compare.segmentLabel}</label><input id="cmpSeg" bind:value={segment} /></div>
    <div class={tw.field}><label for="cmpOff">{modeComparison.compare.offsetLabel}</label><input id="cmpOff" bind:value={offset} /></div>
  </div><div class={tw.btnRow}><button class="{tw.btn} {tw.btnPrimary}" onclick={compare}>{modeComparison.compare.action}</button></div>
  {#if output && "error" in output}<div class={tw.err}>{output.error}</div>{:else if output}<StepList steps={output.steps} />{/if}</div>
{:else}
  <div class={tw.card}><div class={tw.cardTitle}>{modeComparison.exam.title}</div><div class={tw.examBox}><div class={tw.examQ}>{modeComparison.exam.question}</div><div class={tw.examA}><b>{modeComparison.exam.realLabel}</b> {modeComparison.exam.real}<br /><br /><b>{modeComparison.exam.protectedLabel}</b> {modeComparison.exam.protected}</div></div>
  <div class={tw.hint}>{modeComparison.exam.hookPrefix} <b>{modeComparison.exam.hookReal}</b> · <b>{modeComparison.exam.hookProtected}</b></div></div>
{/if}
