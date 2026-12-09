<script lang="ts">
  import { createAnswerTimer, formatElapsed } from "@domain/assessment/answer-timer";
  import { createRealTimeDrawingQuestion, type RealTimeDrawingQuestion } from "@domain/assessment/realtime-drawing-question";
  import { gradeTimingDrawing, type TimingDrawingGrade } from "@domain/assessment/timing-drawing";
  import type { StateSegment } from "@domain/scheduling/state-simulator";
  import { RandomSource } from "@domain/shared/numbers";
  import TimelineBoard from "@components/drawing/TimelineBoard.svelte";
  import type { BoardTool } from "@components/drawing/drawing-types";
  import { realTimeDrawCopy as copy } from "@lib/registries/assessment";
  import AssessmentIntro from "@lib/ui/AssessmentIntro.svelte";
  import AssessmentPrompt from "@lib/ui/AssessmentPrompt.svelte";
  import PrimaryButton from "@lib/ui/PrimaryButton.svelte";
  import { tw } from "@lib/ui/tw";

  const random = new RandomSource();
  const POLICY_LABEL = { rm: "Rate monotonic (RM)", edf: "Earliest deadline first (EDF)", fp: "Fixed priority" } as const;

  interface Submission {
    readonly drawing: TimingDrawingGrade;
    readonly metCorrect: boolean;
    readonly elapsed: string;
  }

  let question = $state<RealTimeDrawingQuestion>(createRealTimeDrawingQuestion(random));
  const hasShortDeadline = $derived(question.tasks.some((t) => (t.deadline ?? t.period) !== t.period));
  let timer = createAnswerTimer(() => performance.now());
  timer.start();
  let tool = $state<BoardTool>("run");
  let segments = $state<StateSegment[]>([]);
  let answer = $state<"yes" | "no" | null>(null);
  let submission = $state<Submission | null>(null);

  function generate(): void {
    question = createRealTimeDrawingQuestion(random);
    timer = createAnswerTimer(() => performance.now());
    timer.start();
    segments = [];
    answer = null;
    submission = null;
    tool = "run";
  }

  function submit(): void {
    timer.stop();
    submission = {
      drawing: gradeTimingDrawing(question.schedule.segments, segments),
      metCorrect: answer === (question.allDeadlinesMet ? "yes" : "no"),
      elapsed: formatElapsed(timer.elapsedMs()),
    };
  }
</script>

<AssessmentIntro title={copy.title} intro={copy.intro} />

<div class={tw.card}>
  <div class="mb-2 text-sm font-semibold text-ink">{POLICY_LABEL[question.policy]}</div>
  <AssessmentPrompt prompt={question.prompt} />
  <div class="{tw.scrollX} mb-3">
    <table class={tw.tableData}>
      <thead>
        <tr>
          <th class={tw.tableHead}>Task</th>
          <th class={tw.tableHead}>Period (T)</th>
          {#if hasShortDeadline}<th class={tw.tableHead}>Deadline (D)</th>{/if}
          <th class={tw.tableHead}>Execution</th>
          {#if question.policy === "fp"}<th class={tw.tableHead}>Priority</th>{/if}
        </tr>
      </thead>
      <tbody>
        {#each question.tasks as task, i (i)}
          <tr>
            <td class={tw.tableCell}>{question.schedule.rows[i]}</td>
            <td class={tw.tableCell}>{task.period}</td>
            {#if hasShortDeadline}<td class={tw.tableCell}>{task.deadline ?? task.period}</td>{/if}
            <td class={tw.tableCell}>{task.execution}</td>
            {#if question.policy === "fp"}<td class={tw.tableCell}>{task.priority}</td>{/if}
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
    rows={question.schedule.rows}
    maxTime={question.horizon}
    {tool}
    bind:segments
    disabled={submission !== null}
    missing={submission === null ? [] : submission.drawing.results.filter((r) => r.status === "missing").map((r) => r.segment)}
    wrong={submission?.drawing.extras ?? []}
  />

  <div class="mt-4 flex flex-wrap items-center gap-2 text-sm text-ink">
    <span>{copy.allMet}</span>
    <button type="button" class="{tw.btn} {answer === 'yes' ? tw.btnPrimary : ''}" disabled={submission !== null} onclick={() => (answer = "yes")}>Yes</button>
    <button type="button" class="{tw.btn} {answer === 'no' ? tw.btnPrimary : ''}" disabled={submission !== null} onclick={() => (answer = "no")}>No</button>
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
        <div class={tw.metricL}>Deadlines met?</div>
        <div class={tw.metricV}>{s.metCorrect ? "✓" : "✗"} {question.allDeadlinesMet ? "yes" : "no"}</div>
      </div>
    </div>
    {#if question.schedule.misses.length > 0}
      <div class="mt-3 font-mono text-xs text-bad-ink">
        Misses: {question.schedule.misses.map((m) => `${question.schedule.rows[m.task]} at t=${m.deadline}`).join(", ")}
      </div>
    {/if}
    <div class={tw.hint}>Dashed amber = box you missed; red outline = box that is not in the answer.</div>
  {/if}
</div>
