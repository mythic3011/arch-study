<script lang="ts">
  import { onDestroy } from "svelte";
  import { tw } from "@lib/ui/tw";
  import {
    formatUniSteps,
    scheduleUniprocessor,
    uniprocessorTimeline,
    type UniAlgorithm,
    type UniProcess,
    type UniSchedule,
  } from "@domain/scheduling/uniprocessor";
  import type { StepContract, TimelineRow } from "@lib/contracts/presentation";
  import { uniprocessorAlgorithms, uniprocessorCopy, uniprocessorPresets } from "@lib/registries/scheduling";
  import Button from "@lib/ui/Button.svelte";
  import ButtonRow from "@lib/ui/ButtonRow.svelte";
  import Card from "@lib/ui/Card.svelte";
  import ProcessTable from "@lib/ui/ProcessTable.svelte";
  import Grid from "@lib/ui/Grid.svelte";
  import Metric from "@lib/ui/Metric.svelte";
  import PaneHint from "@lib/ui/PaneHint.svelte";
  import VisualizationPane from "@lib/ui/visualization/VisualizationPane.svelte";
  import NumberField from "@lib/ui/NumberField.svelte";
  import SelectField from "@lib/ui/SelectField.svelte";
  import PlaybackBar from "@lib/ui/visualization/PlaybackBar.svelte";
  import ScheduleGantt from "@lib/ui/visualization/ScheduleGantt.svelte";
  import { PlaybackClock } from "@lib/ui/playback.svelte";

  const copy = uniprocessorCopy;
  const clock = new PlaybackClock();
  let presetId = $state(uniprocessorPresets[0]!.id);
  let algorithm = $state<UniAlgorithm>("fcfs");
  let quantum = $state(2);
  let processes = $state<UniProcess[]>(uniprocessorPresets[0]!.processes.map((p) => ({ ...p })));
  let schedule = $state<UniSchedule | null>(null);
  let steps = $state<readonly StepContract[]>([]);
  let rows = $state<readonly TimelineRow[]>([]);

  function loadPreset(): void {
    const preset = uniprocessorPresets.find((item) => item.id === presetId) ?? uniprocessorPresets[0]!;
    processes = preset.processes.map((process) => ({ ...process }));
    schedule = null;
    steps = [];
    rows = [];
    clock.stop();
  }

  function run(): void {
    const next = scheduleUniprocessor(processes, algorithm, quantum);
    schedule = next;
    steps = formatUniSteps(next);
    rows = uniprocessorTimeline(next);
    clock.configure(next.makespan);
  }

  function onAlgorithmChange(): void {
    if (schedule) run();
  }

  onDestroy(() => clock.destroy());
</script>

<Card title={copy.title} class="mb-4">
  <PaneHint>{copy.intro}</PaneHint>
</Card>

<Card title={copy.setupTitle}>
  <div class="mb-3 grid grid-cols-1 gap-2 study:grid-cols-2">
    <SelectField id="uni-preset" label={copy.presetLabel} bind:value={presetId} options={uniprocessorPresets} onchange={loadPreset} />
    <SelectField id="uni-alg" label={copy.algorithmLabel} bind:value={algorithm} options={uniprocessorAlgorithms} onchange={onAlgorithmChange} />
    {#if algorithm === "rr"}
      <NumberField id="uni-q" label={copy.quantumLabel} mono min="1" bind:value={quantum} />
    {/if}
  </div>
  <ProcessTable
    {processes}
    onchange={(index, patch) => {
      processes = processes.map((row, i) => (i === index ? { ...row, ...patch } : row));
    }}
  />
  <ButtonRow>
    <Button variant="primary" label={copy.run} onclick={run} />
  </ButtonRow>
</Card>

{#if schedule}
  <Grid class="mt-4">
    <Card title={copy.metricsTitle}>
      <div class={tw.summaryGrid}>
        <Metric label="Avg TAT" value={schedule.averageTurnaround.toFixed(2)} />
        <Metric label="Avg wait" value={schedule.averageWaiting.toFixed(2)} />
        <Metric label="Makespan" value={schedule.makespan} />
      </div>
      <VisualizationPane
        framed={false}
        title={copy.stepsTitle}
        {steps}
        autoplay={true}
      />
    </Card>
    <VisualizationPane title={copy.ganttTitle} steps={[]} open={true}>
      <PlaybackBar {clock} />
      <ScheduleGantt {rows} playhead={clock.playhead} caption={`${algorithm.toUpperCase()}${algorithm === "rr" ? ` q=${quantum}` : ""} · ${schedule.makespan} u`} />
    </VisualizationPane>
  </Grid>
{/if}
