<script lang="ts">
  import { tw } from "@lib/ui/tw";

  import {
    RealTimeCapacityStrategy,
    SchedulingCalculator,
    type PeriodicTask,
  } from "@domain/scheduling/schedulingService";
  import { formatRealTimeSteps, realTimeRegistry } from "@lib/registries/scheduling";
  import StepList from "@lib/ui/StepList.svelte";

  const calculator = new SchedulingCalculator(new RealTimeCapacityStrategy());
  let taskCount = $state<number>(realTimeRegistry.defaults.taskCount);
  let tasks = $state<PeriodicTask[]>(makeTasks(realTimeRegistry.defaults.taskCount));
  let steps = $state<ReturnType<typeof formatRealTimeSteps>>([]);

  function makeTasks(count: number): PeriodicTask[] {
    return Array.from({ length: count }, (_, index) => ({
      ...(realTimeRegistry.example[index] ?? realTimeRegistry.defaults.task),
    }));
  }

  function rebuildTasks(): void {
    taskCount = Number(taskCount) || Number(realTimeRegistry.defaults.taskCount);
    tasks = makeTasks(taskCount);
    steps = [];
  }

  function loadExample(): void {
    taskCount = realTimeRegistry.example.length;
    tasks = realTimeRegistry.example.map((task) => ({ ...task }));
    steps = [];
  }

  function calculate(): void {
    const normalized = tasks.map((task) => ({
      period: Number(task.period) || realTimeRegistry.limits.valueMin,
      execution: Number(task.execution) || realTimeRegistry.limits.valueMin,
      deadline: Number(task.deadline) || realTimeRegistry.limits.valueMin,
    }));
    const result = calculator.execute(normalized);
    if (result.ok) steps = formatRealTimeSteps(result.value);
  }
</script>

<div class="{tw.card} mb-4">
  <div class={tw.cardTitle}>{realTimeRegistry.text.periodicTasks}</div>
  <div class={tw.field}>
    <label for="rtN">{realTimeRegistry.text.taskCount}</label>
    <input id="rtN" type="number" min={realTimeRegistry.limits.taskMin} max={realTimeRegistry.limits.taskMax} bind:value={taskCount} onchange={rebuildTasks} />
  </div>
  <div class="mt-3">
    <div class="mb-2 grid grid-cols-4 gap-1.5 text-[11px] text-ink-dim">
      {#each realTimeRegistry.headings as heading (heading)}<div>{heading}</div>{/each}
    </div>
    {#each tasks as _, index ("task-" + index)}
      <div class="mb-1 grid grid-cols-4 gap-1.5">
        <div class="flex items-center text-xs text-ink-muted">T{index + 1}</div>
        <input type="number" min={realTimeRegistry.limits.valueMin} aria-label={`T${index + 1} period`} bind:value={tasks[index].period} />
        <input type="number" min={realTimeRegistry.limits.valueMin} aria-label={`T${index + 1} execution`} bind:value={tasks[index].execution} />
        <input type="number" min={realTimeRegistry.limits.valueMin} aria-label={`T${index + 1} deadline`} bind:value={tasks[index].deadline} />
      </div>
    {/each}
  </div>
  <div class={tw.btnRow}>
    <button class="{tw.btn} {tw.btnPrimary}" onclick={calculate}>{realTimeRegistry.text.check}</button>
    <button class={tw.btn} onclick={loadExample}>{realTimeRegistry.text.loadExample}</button>
  </div>
  <div class={tw.err}></div>
</div>

<div class={tw.card}>
  <div class={tw.cardTitle}>{realTimeRegistry.text.result}</div>
  <StepList {steps} />
</div>

