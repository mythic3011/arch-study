<script lang="ts">
  import { createAnswerTimer, formatElapsed } from "@domain/assessment/answer-timer";
  import { createProcessTimingQuestion, expectedQueueLines, type ProcessTimingQuestion } from "@domain/assessment/process-timing-question";
  import { gradeQueueRecords, type StudentQueueRow } from "@domain/assessment/queue-record-grader";
  import { gradeTimingDrawing, type TimingDrawingGrade } from "@domain/assessment/timing-drawing";
  import type { StateSegment } from "@domain/scheduling/state-simulator";
  import { RandomSource } from "@domain/shared/numbers";
  import QueueRecordEditor from "@components/drawing/QueueRecordEditor.svelte";
  import TimelineBoard from "@components/drawing/TimelineBoard.svelte";
  import type { BoardTool, QueueEditorRow } from "@components/drawing/drawing-types";
  import { processTimingCopy as copy } from "@lib/registries/assessment";
  import AssessmentIntro from "@lib/ui/AssessmentIntro.svelte";
  import AssessmentPrompt from "@lib/ui/AssessmentPrompt.svelte";
  import Button from "@lib/ui/Button.svelte";
  import ButtonRow from "@lib/ui/ButtonRow.svelte";
  import DataTable from "@lib/ui/DataTable.svelte";
  import Metric from "@lib/ui/Metric.svelte";
  import PaneHint from "@lib/ui/PaneHint.svelte";
  import PrimaryButton from "@lib/ui/PrimaryButton.svelte";
  import { tw } from "@lib/ui/tw";

  const random = new RandomSource();

  interface Submission {
    readonly drawing: TimingDrawingGrade;
    readonly queue: ReturnType<typeof gradeQueueRecords>;
    readonly elapsed: string;
  }

  let question = $state<ProcessTimingQuestion>(createProcessTimingQuestion(random));
  let timer = createAnswerTimer(() => performance.now());
  timer.start();
  let tool = $state<BoardTool>("run");
  let segments = $state<StateSegment[]>([]);
  let rows = $state<QueueEditorRow[]>([{ t: "", chips: [], nil: false }]);
  let submission = $state<Submission | null>(null);

  const rowIds = $derived(question.tasks.map((task) => task.id));

  function generate(): void {
    question = createProcessTimingQuestion(random);
    timer = createAnswerTimer(() => performance.now());
    timer.start();
    segments = [];
    rows = [{ t: "", chips: [], nil: false }];
    submission = null;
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
    submission = {
      drawing: gradeTimingDrawing(question.result.segments, segments),
      queue: gradeQueueRecords(question.expectedQueue, toStudentRows(rows), { requiredTs: question.requiredTs }),
      elapsed: formatElapsed(timer.elapsedMs()),
    };
  }

  const missing = $derived(submission === null ? [] : submission.drawing.results.filter((r) => r.status === "missing").map((r) => r.segment));
  const toolKeys = ["run", "syscall", "event", "erase"] as const;
</script>

<AssessmentIntro title={copy.title} intro={copy.intro} />

<div class={tw.card}>
  <AssessmentPrompt prompt={question.prompt} />
  <div class="mb-3">
    <DataTable headers={["Process", "Arrival", "Service", "Priority", "System call"]}>
      {#snippet rows()}
        {#each question.tasks as task (task.id)}
          <tr class={tw.tableRow}>
            <td class={tw.tableCell}>{task.id}</td>
            <td class={tw.tableCell}>{task.arrival}</td>
            <td class={tw.tableCell}>{task.service}</td>
            <td class={tw.tableCell}>{task.priority ?? "-"}</td>
            <td class={tw.tableCell}>{task.request === undefined ? "-" : `after ${task.request.atUnit} unit(s)`}</td>
          </tr>
        {/each}
      {/snippet}
    </DataTable>
  </div>

  <div class="mb-2 text-[13px] text-ink-muted">{copy.drawHeading}</div>
  <div class="mb-3 flex flex-wrap gap-2">
    {#each toolKeys as key (key)}
      <Button variant={tool === key ? "primary" : "default"} label={copy.tools[key]} onclick={() => (tool = key)} />
    {/each}
  </div>

  <TimelineBoard
    rows={rowIds}
    maxTime={question.maxTime + 1}
    {tool}
    bind:segments
    disabled={submission !== null}
    {missing}
    wrong={submission?.drawing.extras ?? []}
  />

  <div class="mt-4 mb-2 text-[13px] text-ink-muted">{copy.queueHeading}</div>
  <QueueRecordEditor options={rowIds} bind:rows disabled={submission !== null} />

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
      <Metric label="Queue records" value={`${s.queue.correctCount}/${s.queue.expectedCount}`} />
    </div>
    <PaneHint>
      Dashed amber = box you missed; red outline = box that is not in the answer.
    </PaneHint>
    <div class="mt-3 flex flex-col gap-1 font-mono text-xs text-ink-muted">
      {#each s.queue.results as result (result.t)}
        <div class={result.status === "correct" ? "text-ok-ink" : "text-bad-ink"}>
          T = {result.t}: {result.status === "correct" ? "✓" : result.status} — answer: {result.expected.length === 0 ? "Nil" : result.expected.join(", ")}
        </div>
      {/each}
      {#if s.queue.extras.length > 0}
        <div class="text-warn-ink">{s.queue.extras.length} extra / invalid row(s) ignored.</div>
      {/if}
    </div>
    <details class="mt-3 text-[13px] text-ink-muted">
      <summary>Official-style queue lines</summary>
      <pre class={tw.terminal}>{expectedQueueLines(question).join("\n")}</pre>
    </details>
  {/if}
</div>
