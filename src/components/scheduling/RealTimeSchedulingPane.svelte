<script lang="ts">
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

<div class="card" style="margin-bottom:1rem">
  <div class="card-title">{realTimeRegistry.text.periodicTasks}</div>
  <div class="field">
    <label for="rtN">{realTimeRegistry.text.taskCount}</label>
    <input id="rtN" type="number" min={realTimeRegistry.limits.taskMin} max={realTimeRegistry.limits.taskMax} bind:value={taskCount} onchange={rebuildTasks} />
  </div>
  <div class="task-table">
    <div class="task-row task-header">
      {#each realTimeRegistry.headings as heading (heading)}<div>{heading}</div>{/each}
    </div>
    {#each tasks as _, index ("task-" + index)}
      <div class="task-row">
        <div class="task-label">T{index + 1}</div>
        <input type="number" min={realTimeRegistry.limits.valueMin} aria-label={`T${index + 1} period`} bind:value={tasks[index].period} />
        <input type="number" min={realTimeRegistry.limits.valueMin} aria-label={`T${index + 1} execution`} bind:value={tasks[index].execution} />
        <input type="number" min={realTimeRegistry.limits.valueMin} aria-label={`T${index + 1} deadline`} bind:value={tasks[index].deadline} />
      </div>
    {/each}
  </div>
  <div class="btn-row">
    <button class="btn primary" onclick={calculate}>{realTimeRegistry.text.check}</button>
    <button class="btn" onclick={loadExample}>{realTimeRegistry.text.loadExample}</button>
  </div>
  <div class="err"></div>
</div>

<div class="card">
  <div class="card-title">{realTimeRegistry.text.result}</div>
  <StepList {steps} />
</div>

<style>
  .task-table { margin-top:.75rem; }
  .task-row { display:grid; grid-template-columns:repeat(4, 1fr); gap:6px; margin-bottom:4px; }
  .task-header { font-size:11px; color:var(--text3); margin-bottom:.5rem; }
  .task-label { font-size:12px; color:var(--text2); display:flex; align-items:center; }
</style>
