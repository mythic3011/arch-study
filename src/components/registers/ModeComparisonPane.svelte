<script lang="ts">
  import { tw } from "@lib/ui/tw";

  import { modeComparison, realModeLab, type ModeView } from "@lib/registries/registers";
  import ButtonRow from "@lib/ui/ButtonRow.svelte";
  import Callout from "@lib/ui/Callout.svelte";
  import Card from "@lib/ui/Card.svelte";
  import ErrorText from "@lib/ui/ErrorText.svelte";
  import Grid from "@lib/ui/Grid.svelte";
  import ModeToggle from "@lib/ui/ModeToggle.svelte";
  import PaneHint from "@lib/ui/PaneHint.svelte";
  import PrimaryButton from "@lib/ui/PrimaryButton.svelte";
  import TextField from "@lib/ui/TextField.svelte";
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
  <ModeToggle options={modeComparison.tabs} value={view} onselect={(id) => (view = id as ModeView)} />
  <PaneHint>
    {modeComparison.hint.prefix} <b>{modeComparison.hint.realLabel}</b> {modeComparison.hint.real}
    <b>{modeComparison.hint.protectedLabel}</b> {modeComparison.hint.protected}
  </PaneHint>
</Card>

{#if view === "diff"}
  <Grid cols={3}>
    {#each modeComparison.cards as card (card.id)}
      <Card title={card.title}>
        <Callout variant="code">{card.subtitle}</Callout>
        {#each card.rows as row (row[0])}
          <div class={tw.diffRow}>
            <div class={tw.diffKey}>{row[0]}</div>
            <div class="{tw.diffValue} {row[2] === 'ok' ? 'text-ok-ink' : row[2] === 'bad' ? 'text-bad-ink' : ''}">{row[1]}</div>
          </div>
        {/each}
        <div class={tw.sep}></div>
        <div class={tw.cardTitle}>{card.mentalTitle}</div>
        <Callout variant="terminal">{card.mental}</Callout>
      </Card>
    {/each}
  </Grid>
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
  <Grid cols={3}>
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
  </Grid>
  <Card title={modeComparison.compare.title}>
    <div class={tw.row2}>
      <TextField id="cmpSeg" label={modeComparison.compare.segmentLabel} bind:value={segment} />
      <TextField id="cmpOff" label={modeComparison.compare.offsetLabel} bind:value={offset} />
    </div>
    <ButtonRow>
      <PrimaryButton label={modeComparison.compare.action} onclick={compare} />
    </ButtonRow>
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
  <Grid>
    <Card title={realModeLab.title}>
      <div class={tw.row2}>
        <TextField id="rmSeg" label={realModeLab.segmentLabel} bind:value={segment} />
        <TextField id="rmOff" label={realModeLab.offsetLabel} bind:value={offset} />
      </div>
      <ButtonRow>
        <PrimaryButton label={realModeLab.action} onclick={compare} />
      </ButtonRow>
      <ErrorText error={realOutput && "error" in realOutput ? realOutput.error : ""} />
      <PaneHint>{realModeLab.hint}</PaneHint>
    </Card>
    <VisualizationPane
      title={realModeLab.resultTitle}
      steps={realOutput && !("error" in realOutput) ? realOutput.steps : []}
      open={!!(realOutput && !("error" in realOutput))}
      idleHint="Compute real-mode addressing to visualize steps."
    />
  </Grid>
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
