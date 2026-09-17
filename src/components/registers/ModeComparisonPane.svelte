<script lang="ts">
  import { tw } from "@lib/ui/tw";

  import { modeComparison, realModeLab, type ModeView } from "@lib/registries/registers";
  import Card from "@lib/ui/Card.svelte";
  import ErrorText from "@lib/ui/ErrorText.svelte";
  import Field from "@lib/ui/Field.svelte";
  import PaneHint from "@lib/ui/PaneHint.svelte";
  import PrimaryButton from "@lib/ui/PrimaryButton.svelte";
  import VisualizationPane from "@lib/ui/visualization/VisualizationPane.svelte";
  import { createRegistersMediator } from "./createRegistersMediator";

  const mediator = createRegistersMediator();
  let view = $state<ModeView>(modeComparison.initialView);
  let segment = $state(modeComparison.compare.initialSegment);
  let offset = $state(modeComparison.compare.initialOffset);
  let output = $state<ReturnType<typeof mediator.compareModes> | null>(null);
  let realOutput = $state<ReturnType<typeof mediator.calculateRealMode> | null>(null);

  function compare(): void {
    output = mediator.compareModes(segment, offset);
    realOutput = mediator.calculateRealMode(segment, offset);
  }

  $effect(() => {
    compare();
  });
</script>

<Card title={modeComparison.title} class="mb-4">
  <div class={tw.modeRow}>
    {#each modeComparison.tabs as tab (tab.id)}
      <button class="{tw.modeBtn} {view === tab.id ? tw.modeBtnOn : ''}" onclick={() => (view = tab.id)}>{tab.label}</button>
    {/each}
  </div>
  <PaneHint>
    {modeComparison.hint.prefix} <b>{modeComparison.hint.realLabel}</b> {modeComparison.hint.real}
    <b>{modeComparison.hint.protectedLabel}</b> {modeComparison.hint.protected}
  </PaneHint>
</Card>

{#if view === "diff"}
  <div class={tw.grid3}>
    {#each modeComparison.cards as card (card.id)}
      <Card title={card.title}>
        <div class={tw.instr}>{card.subtitle}</div>
        {#each card.rows as row (row[0])}
          <div class={tw.diffRow}>
            <div class={tw.diffKey}>{row[0]}</div>
            <div class="{tw.diffValue} {row[2] === 'ok' ? 'text-ok-ink' : row[2] === 'bad' ? 'text-bad-ink' : ''}">{row[1]}</div>
          </div>
        {/each}
        <div class={tw.sep}></div>
        <div class={tw.cardTitle}>{card.mentalTitle}</div>
        <div class={tw.terminal}>{card.mental}</div>
      </Card>
    {/each}
  </div>
  <Card title={modeComparison.diffTitle}>
    <div class={tw.diffTable}>
      <div class={tw.diffHead}>
        {#each modeComparison.diffHeaders as header (header)}<div class={tw.diffCell}>{header}</div>{/each}
      </div>
      {#each modeComparison.diffRows as row (row[0])}
        <div class={tw.diffLine}>
          <div class="{tw.diffCell} bg-raised font-sans font-semibold text-ink-dim study:bg-transparent study:font-normal">{row[0]}</div>
          <div class="{tw.diffCell} {tw.minus}">{row[1]}</div>
          <div class={tw.diffCell}>{row[2]}</div>
          <div class="{tw.diffCell} {tw.plus}">{row[3]}</div>
        </div>
      {/each}
    </div>
  </Card>
{:else if view === "flow"}
  <div class={tw.grid3}>
    {#each modeComparison.flows as flow (flow.title)}
      <Card title={flow.title}>
        <div class={tw.flowStack}>
          {#each flow.nodes as node, index (`${index}-${node}`)}
            <div class="{tw.flowNode} {flow.tones[index] === 'ok-node' ? tw.flowNodeOk : flow.tones[index] === 'bad-node' ? tw.flowNodeBad : ''}">{node}</div>
            {#if flow.arrows[index]}<div class={tw.flowArrow}>{flow.arrows[index]}</div>{/if}
          {/each}
        </div>
      </Card>
    {/each}
  </div>
  <Card title={modeComparison.compare.title}>
    <div class={tw.row2}>
      <Field id="cmpSeg" label={modeComparison.compare.segmentLabel}>
        <input id="cmpSeg" bind:value={segment} />
      </Field>
      <Field id="cmpOff" label={modeComparison.compare.offsetLabel}>
        <input id="cmpOff" bind:value={offset} />
      </Field>
    </div>
    <div class={tw.btnRow}>
      <PrimaryButton label={modeComparison.compare.action} onclick={compare} />
    </div>
    <ErrorText error={output && "error" in output ? output.error : ""} />
    {#if output && !("error" in output)}
      <VisualizationPane
        title="Visualization"
        steps={output.steps}
        idleHint="Compare modes to visualize the address math."
      />
    {/if}
  </Card>
{:else if view === "real"}
  <div class={tw.grid2}>
    <Card title={realModeLab.title}>
      <div class={tw.row2}>
        <Field id="rmSeg" label={realModeLab.segmentLabel}>
          <input id="rmSeg" bind:value={segment} />
        </Field>
        <Field id="rmOff" label={realModeLab.offsetLabel}>
          <input id="rmOff" bind:value={offset} />
        </Field>
      </div>
      <div class={tw.btnRow}>
        <PrimaryButton label={realModeLab.action} onclick={compare} />
      </div>
      <ErrorText error={realOutput && "error" in realOutput ? realOutput.error : ""} />
      <PaneHint>{realModeLab.hint}</PaneHint>
    </Card>
    <VisualizationPane
      title={realModeLab.resultTitle}
      steps={realOutput && !("error" in realOutput) ? realOutput.steps : []}
      open={!!(realOutput && !("error" in realOutput))}
      idleHint="Compute real-mode addressing to visualize steps."
    />
  </div>
{:else}
  <Card title={modeComparison.exam.title}>
    <div class={tw.examBox}>
      <div class={tw.examQ}>{modeComparison.exam.question}</div>
      <div class={tw.examA}>
        <b>{modeComparison.exam.realLabel}</b> {modeComparison.exam.real}<br /><br />
        <b>{modeComparison.exam.protectedLabel}</b> {modeComparison.exam.protected}<br /><br />
        <b>{modeComparison.exam.extraLabel}</b> {modeComparison.exam.extra}
      </div>
    </div>
    <PaneHint>
      {modeComparison.exam.hookPrefix} <b>{modeComparison.exam.hookReal}</b> · <b>{modeComparison.exam.hookProtected}</b> · <b>{modeComparison.exam.hookExtra}</b>
    </PaneHint>
  </Card>
{/if}
