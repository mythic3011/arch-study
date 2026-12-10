<script lang="ts">
  import { createAnswerTimer, formatElapsed } from "@domain/assessment/answer-timer";
  import {
    createGanttDrawingQuestion,
    gradeAverages,
    type AverageGrade,
    type GanttDrawingQuestion,
  } from "@domain/assessment/gantt-drawing-question";
  import { gradeTimingDrawing, type TimingDrawingGrade } from "@domain/assessment/timing-drawing";
  import type { StateSegment } from "@domain/scheduling/state-simulator";
  import { RandomSource } from "@domain/shared/numbers";
  import TimelineBoard from "@components/drawing/TimelineBoard.svelte";
  import type { BoardTool } from "@components/drawing/drawing-types";
  import { ganttDrawCopy as copy } from "@lib/registries/assessment";
  import AssessmentIntro from "@lib/ui/AssessmentIntro.svelte";
  import AssessmentPrompt from "@lib/ui/AssessmentPrompt.svelte";
  import Button from "@lib/ui/Button.svelte";
  import ButtonRow from "@lib/ui/ButtonRow.svelte";
  import Callout from "@lib/ui/Callout.svelte";
  import Metric from "@lib/ui/Metric.svelte";
  import PrimaryButton from "@lib/ui/PrimaryButton.svelte";
  import { tw } from "@lib/ui/tw";
  import DataTable from "@lib/ui/DataTable.svelte";

  const random = new RandomSource();

  interface Submission {
    readonly drawing: TimingDrawingGrade;
    readonly averages: AverageGrade;
    readonly elapsed: string;
  }

  let question = $state<GanttDrawingQuestion>(createGanttDrawingQuestion(random));
  let timer = createAnswerTimer(() => performance.now());
  timer.start();
  let tool = $state<BoardTool>("run");
  let segments = $state<StateSegment[]>([]);
  let turnaround = $state("");
  let waiting = $state("");
  let submission = $state<Submission | null>(null);

  const rowIds = $derived(question.processes.map((p) => p.id));

  function generate(): void {
    question = createGanttDrawingQuestion(random);
    timer = createAnswerTimer(() => performance.now());
    timer.start();
    segments = [];
    turnaround = "";
    waiting = "";
    submission = null;
    tool = "run";
  }

  const num = (text: string): number | null => (text.trim() === "" ? null : Number(text));

  function submit(): void {
    timer.stop();
    submission = {
      drawing: gradeTimingDrawing(question.expected, segments),
      averages: gradeAverages(question, { turnaround: num(turnaround), waiting: num(waiting) }),
      elapsed: formatElapsed(timer.elapsedMs()),
    };
  }
</script>

<AssessmentIntro title={copy.title} intro={copy.intro} />

<div class={tw.card}>
  <AssessmentPrompt prompt={question.prompt} />
  <DataTable headers={["Process", "Arrival", "Service"]}>
    {#snippet rows()}
      {#each question.processes as p (p.id)}
        <tr class={tw.tableRow}>
          <td class={tw.tableCell}>{p.id}</td>
          <td class={tw.tableCell}>{p.arrival}</td>
          <td class={tw.tableCell}>{p.service}</td>
        </tr>
      {/each}
    {/snippet}
  </DataTable>

  <div class="mb-3 flex flex-wrap gap-2">
    <Button variant={tool === "run" ? "primary" : "default"} label="Run" onclick={() => (tool = "run")} />
    <Button variant={tool === "erase" ? "primary" : "default"} label="Erase" onclick={() => (tool = "erase")} />
  </div>

  <TimelineBoard
    rows={rowIds}
    maxTime={question.maxTime + 1}
    {tool}
    bind:segments
    disabled={submission !== null}
    missing={submission === null ? [] : submission.drawing.results.filter((r) => r.status === "missing").map((r) => r.segment)}
    wrong={submission?.drawing.extras ?? []}
  />

  <div class="mt-4 flex flex-wrap items-center gap-3 font-mono text-sm text-ink">
    <label class="flex items-center gap-2">
      {copy.avgTurnaround}
      <input class="w-20 rounded-md border border-line bg-raised px-2 py-1" inputmode="decimal" bind:value={turnaround} disabled={submission !== null} />
    </label>
    <label class="flex items-center gap-2">
      {copy.avgWaiting}
      <input class="w-20 rounded-md border border-line bg-raised px-2 py-1" inputmode="decimal" bind:value={waiting} disabled={submission !== null} />
    </label>
  </div>

  <ButtonRow>
    {#if submission === null}
      <PrimaryButton label={copy.submit} onclick={submit} />
    {/if}
    <Button label={copy.generate} onclick={generate} />
  </ButtonRow>

  {#if submission !== null}
    {@const s = submission}
    <div class={tw.summaryGrid}>
      <Metric label="Time taken" value={s.elapsed} />
      <Metric label="Boxes" value={`${s.drawing.correctCount}/${s.drawing.expectedCount}${s.drawing.extras.length > 0 ? ` (+${s.drawing.extras.length} extra)` : ""}`} />
      <Metric label="Averages" value={`${Number(s.averages.turnaroundCorrect) + Number(s.averages.waitingCorrect)}/2`} />
    </div>
    <div class="mt-3 font-mono text-xs text-ink-muted">
      Answer: turnaround {question.schedule.averageTurnaround.toFixed(2)}, waiting {question.schedule.averageWaiting.toFixed(2)}
    </div>
    <Callout>Dashed amber = box you missed; red outline = box that is not in the answer.</Callout>
  {/if}
</div>
