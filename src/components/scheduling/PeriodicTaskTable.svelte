<script lang="ts">
  import type { PeriodicTask } from "@domain/scheduling/schedulingService";

  interface Props {
    headings: readonly string[];
    tasks: PeriodicTask[];
    min: number;
  }

  let { headings, tasks, min }: Props = $props();
</script>

<div class="mt-3">
  <div class="mb-2 grid grid-cols-4 gap-1.5 text-[13px] text-ink-muted">
    {#each headings as heading (heading)}<div>{heading}</div>{/each}
  </div>
  {#each tasks as _, index ("task-" + index)}
    <div class="mb-1 grid grid-cols-4 gap-1.5">
      <div class="flex items-center text-xs text-ink-muted">T{index + 1}</div>
      <input type="number" min={min} aria-label={`T${index + 1} period`} bind:value={tasks[index].period} />
      <input type="number" min={min} aria-label={`T${index + 1} execution`} bind:value={tasks[index].execution} />
      <input type="number" min={min} aria-label={`T${index + 1} deadline`} bind:value={tasks[index].deadline} />
    </div>
  {/each}
</div>
