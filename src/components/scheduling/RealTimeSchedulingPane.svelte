<script lang="ts">
  import { z } from "zod";
  import { tw } from "@lib/ui/tw";

  import {
    RealTimeCapacityStrategy,
    SchedulingCalculator,
    type PeriodicTask,
  } from "@domain/scheduling/schedulingService";
  import { buildEdfSchedule, realTimeTimeline } from "@domain/scheduling/timelines";
  import { formatRealTimeSteps, realTimeRegistry } from "@lib/registries/scheduling";
  import VisualizationPane from "@lib/ui/visualization/VisualizationPane.svelte";
  import Field from "@lib/ui/Field.svelte";
  import PlaybackBar from "@lib/ui/visualization/PlaybackBar.svelte";
  import ScheduleGantt from "@lib/ui/visualization/ScheduleGantt.svelte";
  import { PlaybackClock } from "@lib/ui/playback.svelte";
  import { intInRange, parseWith, periodicTask } from "@lib/validation";
  import PeriodicTaskTable from "./PeriodicTaskTable.svelte";
  import { onDestroy } from "svelte";

  const calculator = new SchedulingCalculator(new RealTimeCapacityStrategy());
  const taskCountSchema = intInRange(realTimeRegistry.limits.taskMin, realTimeRegistry.limits.taskMax);
  const taskListSchema = z.array(periodicTask).min(1);
  const clock = new PlaybackClock();
  let taskCount = $state<number>(realTimeRegistry.defaults.taskCount);
  let tasks = $state<PeriodicTask[]>(makeTasks(realTimeRegistry.defaults.taskCount));
  let steps = $state<ReturnType<typeof formatRealTimeSteps>>([]);
  let error = $state("");
  let schedule = $state<ReturnType<typeof buildEdfSchedule> | null>(null);

  function makeTasks(count: number): PeriodicTask[] {
    return Array.from({ length: count }, (_, index) => ({
      ...(realTimeRegistry.example[index] ?? realTimeRegistry.defaults.task),
    }));
  }

  function rebuildTasks(): void {
    const parsed = parseWith(taskCountSchema, taskCount);
    if (!parsed.ok) {
      error = parsed.error;
      return;
    }
    error = "";
    taskCount = parsed.value;
    tasks = makeTasks(taskCount);
    steps = [];
    schedule = null;
    clock.stop();
  }

  function loadExample(): void {
    taskCount = realTimeRegistry.example.length;
    tasks = realTimeRegistry.example.map((task) => ({ ...task }));
    error = "";
    steps = [];
    schedule = null;
    clock.stop();
  }

  function calculate(): void {
    const parsed = parseWith(taskListSchema, tasks);
    if (!parsed.ok) {
      error = parsed.error;
      steps = [];
      schedule = null;
      return;
    }
    error = "";
    const result = calculator.execute(parsed.value);
    if (!result.ok) return;
    steps = formatRealTimeSteps(result.value);
    schedule = buildEdfSchedule(parsed.value);
    clock.configure(schedule.horizon);
  }

  const rows = $derived(schedule ? realTimeTimeline(schedule, tasks.length) : []);
  const caption = $derived(
    schedule
      ? schedule.capped
        ? `First ${schedule.horizon} of hyperperiod ${schedule.hyperperiod}`
        : `Hyperperiod ${schedule.hyperperiod}`
      : "",
  );
  onDestroy(() => clock.destroy());
</script>

<div class="{tw.card} mb-4">
  <div class={tw.cardTitle}>{realTimeRegistry.text.periodicTasks}</div>
  <Field id="rtN" label={realTimeRegistry.text.taskCount} {error}>
    <input id="rtN" type="number" min={realTimeRegistry.limits.taskMin} max={realTimeRegistry.limits.taskMax} bind:value={taskCount} onchange={rebuildTasks} />
  </Field>
  <PeriodicTaskTable headings={realTimeRegistry.headings} {tasks} min={realTimeRegistry.limits.valueMin} />
  <div class={tw.btnRow}>
    <button class="{tw.btn} {tw.btnPrimary}" onclick={calculate}>{realTimeRegistry.text.check}</button>
    <button class={tw.btn} onclick={loadExample}>{realTimeRegistry.text.loadExample}</button>
  </div>
</div>

<VisualizationPane
  title={realTimeRegistry.text.result}
  {steps}
  autoplay={true}
/>

{#if schedule}
  <VisualizationPane class="mt-4" title={realTimeRegistry.text.animation} steps={[]} open={true}>
    <PlaybackBar {clock} />
    <ScheduleGantt {rows} playhead={clock.playhead} {caption} />
    {#if schedule.missed.length > 0}
      <div class="mt-2 font-mono text-xs text-bad-ink">
        {realTimeRegistry.text.missed}:
        {schedule.missed.map((miss) => `T${miss.taskIndex + 1}@${miss.time}`).join(", ")}
      </div>
    {/if}
  </VisualizationPane>
{/if}
