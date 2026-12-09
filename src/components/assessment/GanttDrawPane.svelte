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
  import PrimaryButton from "@lib/ui/PrimaryButton.svelte";
  import { tw } from "@lib/ui/tw";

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
        {#each question.processes as p (p.id)}
          <tr>
            <td class={tw.tableCell}>{p.id}</td>
            <td class={tw.tableCell}>{p.arrival}</td>
            <td class={tw.tableCell}>{p.service}</td>
          </tr>
        {/each}
      </tbody>
    </table>
  </div>

  <div class="mb-3 flex flex-wrap gap-2">
    <button type="button" class="{tw.btn} {tool === 'run' ? tw.btnPrimary : ''}" onclick={() => (tool = "run")}>Run</button>
    <button type="button" class="{tw.btn} {tool === 'erase' ? tw.btnPrimary : ''}" onclick={() => (tool = "erase")}>Erase</button>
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

  <div class={tw.btnRow}>
    {#if submission === null}
      <PrimaryButton label={copy.submit} onclick={submit} />
    {/if}
    <button type="button" class={tw.btn} onclick={generate}>{copy.generate}</button>
  </div>

  {#if submission !== null}
    {@const s = submission}
    <div class={tw.summaryGrid}>
      <div class={tw.metric}>
        <div class={tw.metricL}>Time taken</div>
        <div class={tw.metricV}>{s.elapsed}</div>
      </div>
      <div class={tw.metric}>
        <div class={tw.metricL}>Boxes</div>
        <div class={tw.metricV}>{s.drawing.correctCount}/{s.drawing.expectedCount}{s.drawing.extras.length > 0 ? ` (+${s.drawing.extras.length} extra)` : ""}</div>
      </div>
      <div class={tw.metric}>
        <div class={tw.metricL}>Averages</div>
        <div class={tw.metricV}>{Number(s.averages.turnaroundCorrect) + Number(s.averages.waitingCorrect)}/2</div>
      </div>
    </div>
    <div class="mt-3 font-mono text-xs text-ink-muted">
      Answer: turnaround {question.schedule.averageTurnaround.toFixed(2)}, waiting {question.schedule.averageWaiting.toFixed(2)}
    </div>
    <div class={tw.hint}>Dashed amber = box you missed; red outline = box that is not in the answer.</div>
  {/if}
</div>
