<script lang="ts">
  import { z } from "zod";
  import { tw } from "@lib/ui/tw";

  import {
    RealTimeCapacityStrategy,
    SchedulingCalculator,
    type PeriodicTask,
  } from "@domain/scheduling/schedulingService";
  import { formatRealTimeSteps, realTimeRegistry } from "@lib/registries/scheduling";
  import Field from "@lib/ui/Field.svelte";
  import StepList from "@lib/ui/StepList.svelte";
  import { intInRange, parseWith, periodicTask } from "@lib/validation";
  import PeriodicTaskTable from "./PeriodicTaskTable.svelte";

  const calculator = new SchedulingCalculator(new RealTimeCapacityStrategy());
  const taskCountSchema = intInRange(realTimeRegistry.limits.taskMin, realTimeRegistry.limits.taskMax);
  const taskListSchema = z.array(periodicTask).min(1);
  let taskCount = $state<number>(realTimeRegistry.defaults.taskCount);
  let tasks = $state<PeriodicTask[]>(makeTasks(realTimeRegistry.defaults.taskCount));
  let steps = $state<ReturnType<typeof formatRealTimeSteps>>([]);
  let error = $state("");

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
  }

  function loadExample(): void {
    taskCount = realTimeRegistry.example.length;
    tasks = realTimeRegistry.example.map((task) => ({ ...task }));
    error = "";
    steps = [];
  }

  function calculate(): void {
    const parsed = parseWith(taskListSchema, tasks);
    if (!parsed.ok) {
      error = parsed.error;
      steps = [];
      return;
    }
    error = "";
    const result = calculator.execute(parsed.value);
    if (result.ok) steps = formatRealTimeSteps(result.value);
  }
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

<div class={tw.card}>
  <div class={tw.cardTitle}>{realTimeRegistry.text.result}</div>
  <StepList {steps} />
</div>
