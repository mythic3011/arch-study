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
  import VisualizationPane from "@lib/ui/visualization/VisualizationPane.svelte";
  import Field from "@lib/ui/Field.svelte";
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

  onDestroy(() => clock.destroy());
</script>

<div class="{tw.card} mb-4">
  <div class={tw.cardTitle}>{copy.title}</div>
  <div class={tw.hint}>{copy.intro}</div>
</div>

<div class={tw.card}>
  <div class="mb-3 grid grid-cols-1 gap-2 study:grid-cols-2">
    <Field id="uni-preset" label={copy.presetLabel}>
      <select id="uni-preset" bind:value={presetId} onchange={loadPreset}>
        {#each uniprocessorPresets as preset (preset.id)}
          <option value={preset.id}>{preset.label}</option>
        {/each}
      </select>
    </Field>
    <Field id="uni-alg" label={copy.algorithmLabel}>
      <select id="uni-alg" bind:value={algorithm}>
        {#each uniprocessorAlgorithms as option (option.id)}
          <option value={option.id}>{option.label}</option>
        {/each}
      </select>
    </Field>
    {#if algorithm === "rr"}
      <Field id="uni-q" label={copy.quantumLabel}>
        <input id="uni-q" class="font-mono" type="number" min="1" bind:value={quantum} />
      </Field>
    {/if}
  </div>
  <div class={tw.scrollX}>
    <table class={tw.tableData}>
      <thead>
        <tr>
          <th class={tw.tableHead}>ID</th>
          <th class={tw.tableHead}>Arrival</th>
          <th class={tw.tableHead}>Service</th>
        </tr>
      </thead>
      <tbody>
        {#each processes as process, index (process.id)}
          <tr>
            <td class={tw.tableCell}>{process.id}</td>
            <td class={tw.tableCell}>
              <input
                class="w-20 font-mono"
                type="number"
                min="0"
                value={process.arrival}
                oninput={(event) => {
                  const arrival = Number(event.currentTarget.value) || 0;
                  processes = processes.map((row, i) => (i === index ? { ...row, arrival } : row));
                }}
              />
            </td>
            <td class={tw.tableCell}>
              <input
                class="w-20 font-mono"
                type="number"
                min="1"
                value={process.service}
                oninput={(event) => {
                  const service = Math.max(1, Number(event.currentTarget.value) || 1);
                  processes = processes.map((row, i) => (i === index ? { ...row, service } : row));
                }}
              />
            </td>
          </tr>
        {/each}
      </tbody>
    </table>
  </div>
  <div class={tw.btnRow}>
    <button type="button" class="{tw.btn} {tw.btnPrimary}" onclick={run}>{copy.run}</button>
  </div>
</div>

{#if schedule}
  <div class="mt-4 {tw.grid2}">
    <div class={tw.card}>
      <div class={tw.cardTitle}>{copy.metricsTitle}</div>
      <div class={tw.summaryGrid}>
        <div class={tw.metric}><div class={tw.metricL}>Avg TAT</div><div class={tw.metricV}>{schedule.averageTurnaround.toFixed(2)}</div></div>
        <div class={tw.metric}><div class={tw.metricL}>Avg wait</div><div class={tw.metricV}>{schedule.averageWaiting.toFixed(2)}</div></div>
        <div class={tw.metric}><div class={tw.metricL}>Makespan</div><div class={tw.metricV}>{schedule.makespan}</div></div>
      </div>
      <VisualizationPane
        framed={false}
        title={copy.stepsTitle}
        {steps}
        autoplay={true}
      />
    </div>
    <VisualizationPane title={copy.ganttTitle} steps={[]} open={true}>
      <PlaybackBar {clock} />
      <ScheduleGantt {rows} playhead={clock.playhead} caption={`${algorithm.toUpperCase()}${algorithm === "rr" ? ` q=${quantum}` : ""} · ${schedule.makespan} u`} />
    </VisualizationPane>
  </div>
{/if}
