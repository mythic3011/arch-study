<script lang="ts">
  import { tw } from "@lib/ui/tw";
  import {
    createSchedulingQuiz,
    gradeSchedulingDrawing,
    type SchedulingQuizQuestion,
  } from "@domain/assessment/scheduling-quiz";
  import { RandomSource } from "@domain/shared/numbers";
  import { schedulingQuizCopy } from "@lib/registries/assessment";

  const copy = schedulingQuizCopy;
  const random = new RandomSource();
  let question = $state<SchedulingQuizQuestion>(createSchedulingQuiz(random));
  let brush = $state(0);
  let cells = $state<(number | null)[]>([]);
  let result = $state<"idle" | "ok" | "bad">("idle");
  let mismatches = $state<readonly number[]>([]);

  function generate(): void {
    question = createSchedulingQuiz(random);
    brush = 0;
    cells = Array.from({ length: question.expected.length }, () => null);
    result = "idle";
    mismatches = [];
  }

  function paint(index: number): void {
    if (brush < 0) {
      cells = cells.map((value, i) => (i === index ? null : value));
    } else {
      cells = cells.map((value, i) => (i === index ? brush : value));
    }
    result = "idle";
  }

  function clear(): void {
    cells = Array.from({ length: question.expected.length }, () => null);
    result = "idle";
    mismatches = [];
  }

  function check(): void {
    const grade = gradeSchedulingDrawing(question, cells);
    result = grade.correct ? "ok" : "bad";
    mismatches = grade.mismatches;
  }

  $effect(() => {
    if (cells.length !== question.expected.length) {
      cells = Array.from({ length: question.expected.length }, () => null);
    }
  });
</script>

<div class="{tw.card} mb-4">
  <div class={tw.cardTitle}>{copy.title}</div>
  <div class={tw.hint}>{copy.intro}</div>
</div>

<div class={tw.card}>
  <div class={tw.instr}>{question.prompt}</div>
  <div class="mb-1 text-xs text-ink-dim">{question.presetLabel}</div>
  <div class="{tw.scrollX} mb-3">
    <table class={tw.tableData}>
      <thead>
        <tr>
          <th class={tw.tableHead}>Process</th>
          <th class={tw.tableHead}>Arrival</th>
          <th class={tw.tableHead}>Service</th>
        </tr>
      </thead>
      <tbody>
        {#each question.processes as process (process.id)}
          <tr>
            <td class={tw.tableCell}>{process.id}</td>
            <td class={tw.tableCell}>{process.arrival}</td>
            <td class={tw.tableCell}>{process.service}</td>
          </tr>
        {/each}
      </tbody>
    </table>
  </div>

  <div class="mb-2 text-xs text-ink-dim">{copy.palette}</div>
  <div class="mb-3 flex flex-wrap gap-2">
    {#each question.processes as process, index (process.id)}
      <button
        type="button"
        class="{tw.btn} {brush === index ? tw.btnPrimary : ''}"
        onclick={() => (brush = index)}>{process.id}</button
      >
    {/each}
    <button type="button" class={tw.btn} onclick={() => (brush = -1)}>Erase</button>
  </div>

  <div class="mb-2 flex gap-1 overflow-x-auto pb-1">
    {#each cells as cell, index (`t-${index}`)}
      <button
        type="button"
        class="flex h-14 w-10 shrink-0 flex-col items-center justify-center rounded border font-mono text-[10px] {mismatches.includes(index) ? 'border-bad bg-bad/20' : 'border-line bg-raised'} {cell !== null ? 'text-ink' : 'text-ink-dim'}"
        onclick={() => paint(index)}
      >
        <span class="text-[9px] text-ink-dim">{index}</span>
        <span class="font-semibold">{cell === null ? "·" : question.processes[cell]?.id}</span>
      </button>
    {/each}
  </div>

  <div class={tw.btnRow}>
    <button type="button" class="{tw.btn} {tw.btnPrimary}" onclick={generate}>{copy.generate}</button>
    <button type="button" class={tw.btn} onclick={check}>{copy.check}</button>
    <button type="button" class={tw.btn} onclick={clear}>{copy.clear}</button>
  </div>

  {#if result !== "idle"}
    <div class="{tw.mcBanner} {result === 'ok' ? tw.mcOk : tw.mcBad}">
      {result === "ok" ? "Timeline matches the algorithm." : `Mismatch at t = ${mismatches.join(", ")}`}
    </div>
    {#if result === "bad"}
      <div class="mt-2 text-xs text-ink-dim">
        Expected:
        {question.expected.map((owner, t) => `${t}:${owner === null ? "-" : question.processes[owner]?.id}`).join(" ")}
      </div>
    {/if}
  {/if}
</div>
