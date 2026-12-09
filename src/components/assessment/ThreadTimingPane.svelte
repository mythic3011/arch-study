<script lang="ts">
  import { createAnswerTimer, formatElapsed } from "@domain/assessment/answer-timer";
  import { gradeQueueRecords, type StudentQueueRow } from "@domain/assessment/queue-record-grader";
  import { createThreadTimingQuestion, type ThreadTimingQuestion } from "@domain/assessment/thread-timing-question";
  import { gradeTimingDrawing, type TimingDrawingGrade } from "@domain/assessment/timing-drawing";
  import { formatQueueLine, type StateSegment, type TaskSpec } from "@domain/scheduling/state-simulator";
  import { RandomSource } from "@domain/shared/numbers";
  import QueueRecordEditor from "@components/drawing/QueueRecordEditor.svelte";
  import TimelineBoard from "@components/drawing/TimelineBoard.svelte";
  import type { BoardTool, QueueEditorRow } from "@components/drawing/drawing-types";
  import { processTimingCopy, threadTimingCopy as copy } from "@lib/registries/assessment";
  import AssessmentIntro from "@lib/ui/AssessmentIntro.svelte";
  import AssessmentPrompt from "@lib/ui/AssessmentPrompt.svelte";
  import PrimaryButton from "@lib/ui/PrimaryButton.svelte";
  import { tw } from "@lib/ui/tw";

  const random = new RandomSource();
  const blankRow = (): QueueEditorRow => ({ t: "", chips: [], nil: false });

  interface PartSubmission {
    readonly drawing: TimingDrawingGrade;
    readonly queue: ReturnType<typeof gradeQueueRecords>;
  }

  let question = $state<ThreadTimingQuestion>(createThreadTimingQuestion(random));
  let timer = createAnswerTimer(() => performance.now());
  timer.start();
  let tool = $state<BoardTool>("run");
  let segments = $state<StateSegment[][]>([[], []]);
  let rows = $state<QueueEditorRow[][]>([[blankRow()], [blankRow()]]);
  let submissions = $state<readonly PartSubmission[] | null>(null);
  let elapsed = $state("");

  const rowIds = $derived(question.tasks.map((task) => task.id));
  const toolKeys = ["run", "syscall", "event", "erase"] as const;

  function generate(): void {
    question = createThreadTimingQuestion(random);
    timer = createAnswerTimer(() => performance.now());
    timer.start();
    segments = [[], []];
    rows = [[blankRow()], [blankRow()]];
    submissions = null;
    tool = "run";
  }

  function toStudentRows(editor: readonly QueueEditorRow[]): StudentQueueRow[] {
    return editor.map((row) => ({
      t: row.t.trim() === "" ? null : Number(row.t),
      queue: row.nil ? [] : row.chips.length > 0 ? row.chips : null,
    }));
  }

  function submit(): void {
    timer.stop();
    elapsed = formatElapsed(timer.elapsedMs());
    submissions = question.parts.map((part, i) => ({
      drawing: gradeTimingDrawing(part.result.segments, segments[i] ?? []),
      queue: gradeQueueRecords(part.expectedQueue, toStudentRows(rows[i] ?? []), { requiredTs: part.requiredTs }),
    }));
  }

  function requestText(task: TaskSpec): string {
    const r = task.request;
    if (r === undefined) return "-";
    if (r.kind === "syscall") return `syscall after ${r.atUnit}`;
    return `event after ${r.atUnit}: wait until ${r.waitFor} has run ${r.untilUnits}`;
  }
</script>

<AssessmentIntro title={copy.title} intro={copy.intro} />

<div class={tw.card}>
  <AssessmentPrompt prompt={question.prompt} />
  <div class="{tw.scrollX} mb-3">
    <table class={tw.tableData}>
      <thead>
        <tr>
          <th class={tw.tableHead}>Thread</th>
          <th class={tw.tableHead}>Arrival</th>
          <th class={tw.tableHead}>Service</th>
          <th class={tw.tableHead}>Request</th>
        </tr>
      </thead>
      <tbody>
        {#each question.tasks as task (task.id)}
          <tr>
            <td class={tw.tableCell}>{task.id}</td>
            <td class={tw.tableCell}>{task.arrival}</td>
            <td class={tw.tableCell}>{task.service}</td>
            <td class={tw.tableCell}>{requestText(task)}</td>
          </tr>
        {/each}
      </tbody>
    </table>
  </div>

  <div class="mb-3 flex flex-wrap gap-2">
    {#each toolKeys as key (key)}
      <button type="button" class="{tw.btn} {tool === key ? tw.btnPrimary : ''}" onclick={() => (tool = key)}>{processTimingCopy.tools[key]}</button>
    {/each}
  </div>

  {#each question.parts as part, i (part.level)}
    {@const sub = submissions?.[i]}
    <div class={tw.sep}></div>
    <div class="mb-2 text-sm font-semibold text-ink">{part.label}</div>
    <TimelineBoard
      rows={rowIds}
      maxTime={part.maxTime + 1}
      {tool}
      bind:segments={segments[i]}
      disabled={submissions !== null}
      missing={sub === undefined ? [] : sub.drawing.results.filter((r) => r.status === "missing").map((r) => r.segment)}
      wrong={sub?.drawing.extras ?? []}
    />
    <div class="mt-3 mb-2 text-xs text-ink-dim">{processTimingCopy.queueHeading}</div>
    <QueueRecordEditor options={rowIds} bind:rows={rows[i]} disabled={submissions !== null} />
    {#if sub !== undefined}
      <div class={tw.summaryGrid}>
        <div class={tw.metric}>
          <div class={tw.metricL}>Boxes</div>
          <div class={tw.metricV}>{sub.drawing.correctCount}/{sub.drawing.expectedCount}{sub.drawing.extras.length > 0 ? ` (+${sub.drawing.extras.length} extra)` : ""}</div>
        </div>
        <div class={tw.metric}>
          <div class={tw.metricL}>Queue records</div>
          <div class={tw.metricV}>{sub.queue.correctCount}/{sub.queue.expectedCount}</div>
        </div>
      </div>
      <div class="mt-3 flex flex-col gap-1 font-mono text-xs">
        {#each sub.queue.results as result (result.t)}
          <div class={result.status === "correct" ? "text-ok-ink" : "text-bad-ink"}>
            T = {result.t}: {result.status === "correct" ? "✓" : result.status} — answer: {result.expected.length === 0 ? "Nil" : result.expected.join(", ")}
          </div>
        {/each}
        {#if sub.queue.extras.length > 0}
          <div class="text-warn-ink">{sub.queue.extras.length} extra / invalid row(s) ignored.</div>
        {/if}
      </div>
      <details class="mt-3 text-xs text-ink-dim">
        <summary>Official-style queue lines</summary>
        <pre class={tw.terminal}>{part.result.snapshots.map(formatQueueLine).join("\n")}</pre>
      </details>
    {/if}
  {/each}

  <div class={tw.btnRow}>
    {#if submissions === null}
      <PrimaryButton label={copy.submit} onclick={submit} />
    {/if}
    <button type="button" class={tw.btn} onclick={generate}>{copy.generate}</button>
  </div>
  {#if submissions !== null}
    <div class="{tw.metric} mt-3">
      <div class={tw.metricL}>Time taken</div>
      <div class={tw.metricV}>{elapsed}</div>
    </div>
    <div class={tw.hint}>Dashed amber = box you missed; red outline = box that is not in the answer.</div>
  {/if}
</div>
