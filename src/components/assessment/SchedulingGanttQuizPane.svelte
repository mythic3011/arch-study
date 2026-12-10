<script lang="ts">
  import { tw } from "@lib/ui/tw";
  import ProcessTable from "@lib/ui/ProcessTable.svelte";
  import {
    createSchedulingQuiz,
    gradeSchedulingDrawing,
    type SchedulingQuizQuestion,
  } from "@domain/assessment/scheduling-quiz";
  import { RandomSource } from "@domain/shared/numbers";
  import { schedulingQuizCopy } from "@lib/registries/assessment";
  import AssessmentGradeBanner from "@lib/ui/AssessmentGradeBanner.svelte";
  import AssessmentIntro from "@lib/ui/AssessmentIntro.svelte";
  import AssessmentPrompt from "@lib/ui/AssessmentPrompt.svelte";
  import Button from "@lib/ui/Button.svelte";
  import ButtonRow from "@lib/ui/ButtonRow.svelte";
  import PrimaryButton from "@lib/ui/PrimaryButton.svelte";
  import type { McGrade } from "@lib/ui/mc";

  const copy = schedulingQuizCopy;
  const random = new RandomSource();
  let question = $state<SchedulingQuizQuestion>(
    createSchedulingQuiz(random),
  );
  let brush = $state(0);
  let cells = $state<(number | null)[]>([]);
  let grade = $state<McGrade>("idle");
  let mismatches = $state<readonly number[]>([]);

  function resetCells(length: number): (number | null)[] {
    return Array.from({ length }, () => null);
  }

  function generate(): void {
    question = createSchedulingQuiz(random);
    brush = 0;
    cells = resetCells(question.expected.length);
    grade = "idle";
    mismatches = [];
  }

  function paint(index: number): void {
    cells = cells.map((value, i) => {
      if (i !== index) return value;
      return brush < 0 ? null : brush;
    });
    grade = "idle";
  }

  function clear(): void {
    cells = resetCells(question.expected.length);
    grade = "idle";
    mismatches = [];
  }

  function check(): void {
    const result = gradeSchedulingDrawing(question, cells);
    grade = result.correct ? "ok" : "bad";
    mismatches = result.mismatches;
  }

  function expectedSummary(): string {
    return question.expected
      .map((owner, t) => {
        const id =
          owner === null ? "-" : question.processes[owner]?.id;
        return `${t}:${id}`;
      })
      .join(" ");
  }

  function cellClass(index: number, cell: number | null): string {
    const bad = mismatches.includes(index) ? tw.ganttCellBad : "";
    const on = cell !== null ? tw.ganttCellOn : "";
    return `${tw.ganttCell} ${bad} ${on}`;
  }

  $effect(() => {
    if (cells.length !== question.expected.length) {
      cells = resetCells(question.expected.length);
    }
  });
</script>

<AssessmentIntro title={copy.title} intro={copy.intro} />

<div class={tw.card}>
  <AssessmentPrompt prompt={question.prompt} />
  <div class="mb-1 text-[13px] text-ink-muted">{question.presetLabel}</div>
  <ProcessTable processes={question.processes} />

  <div class="mb-2 text-[13px] text-ink-muted">{copy.palette}</div>
  <div class="mb-3 flex flex-wrap gap-2">
    {#each question.processes as process, index (process.id)}
      <Button variant={brush === index ? "primary" : "default"} label={process.id} onclick={() => (brush = index)} />
    {/each}
    <Button label="Erase" onclick={() => (brush = -1)} />
  </div>

  <div class="mb-2 flex gap-1 overflow-x-auto pb-1">
    {#each cells as cell, index (`t-${index}`)}
      <button
        type="button"
        class={cellClass(index, cell)}
        onclick={() => paint(index)}
      >
        <span class="text-[11px] text-ink-muted">{index}</span>
        <span class="font-semibold">
          {cell === null ? "·" : question.processes[cell]?.id}
        </span>
      </button>
    {/each}
  </div>

  <ButtonRow>
    <PrimaryButton label={copy.generate} onclick={generate} />
    <Button label={copy.check} onclick={check} />
    <Button label={copy.clear} onclick={clear} />
  </ButtonRow>

  {#if grade !== "idle"}
    <AssessmentGradeBanner
      class="mt-3"
      {grade}
      expected={grade === "bad" ? expectedSummary() : undefined}
    />
  {/if}
</div>
