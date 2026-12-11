<script lang="ts">
  import { z } from "zod";
  import Button from "@lib/ui/Button.svelte";
  import ButtonRow from "@lib/ui/ButtonRow.svelte";
  import Card from "@lib/ui/Card.svelte";

  import {
    RealTimeCapacityStrategy,
    SchedulingCalculator,
    type PeriodicTask,
  } from "@domain/scheduling/schedulingService";
  import { simulateRealTime } from "@domain/scheduling/realtime-simulator";
  import { buildEdfSchedule, realTimeTimeline } from "@domain/scheduling/timelines";
  import { formatRealTimeSteps, realTimeRegistry } from "@lib/registries/scheduling";
  import VisualizationPane from "@lib/ui/visualization/VisualizationPane.svelte";
  import NumberField from "@lib/ui/NumberField.svelte";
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
    schedule = buildEdfSchedule(parsed.value);
    const rms = simulateRealTime(parsed.value, "rm", schedule.horizon);
    const firstMiss = rms.misses[0];
    steps = formatRealTimeSteps(result.value, firstMiss === undefined ? null : { task: firstMiss.task, deadline: firstMiss.deadline });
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

<Card title={realTimeRegistry.text.periodicTasks} class="mb-4">
  <NumberField id="rtN" label={realTimeRegistry.text.taskCount} {error} min={realTimeRegistry.limits.taskMin} max={realTimeRegistry.limits.taskMax} bind:value={taskCount} onchange={rebuildTasks} />
  <PeriodicTaskTable headings={realTimeRegistry.headings} {tasks} min={realTimeRegistry.limits.valueMin} />
  <ButtonRow>
    <Button variant="primary" label={realTimeRegistry.text.check} onclick={calculate} />
    <Button label={realTimeRegistry.text.loadExample} onclick={loadExample} />
  </ButtonRow>
</Card>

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
