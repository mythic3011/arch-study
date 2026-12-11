<script lang="ts">
  import { createAnswerTimer, formatElapsed } from "@domain/assessment/answer-timer";
  import { createRagQuestion, gradeDeadlockSet, gradeRagEdges, type RagEdge, type RagGrade, type RagQuestion } from "@domain/assessment/rag-question";
  import { RandomSource } from "@domain/shared/numbers";
  import GraphEdgeBoard from "@components/drawing/GraphEdgeBoard.svelte";
  import { ragDrawCopy as copy } from "@lib/registries/assessment";
  import AssessmentIntro from "@lib/ui/AssessmentIntro.svelte";
  import RagStatements from "@lib/ui/RagStatements.svelte";
  import AssessmentPrompt from "@lib/ui/AssessmentPrompt.svelte";
  import Button from "@lib/ui/Button.svelte";
  import ButtonRow from "@lib/ui/ButtonRow.svelte";
  import Metric from "@lib/ui/Metric.svelte";
  import PaneHint from "@lib/ui/PaneHint.svelte";
  import PrimaryButton from "@lib/ui/PrimaryButton.svelte";
  import { tw } from "@lib/ui/tw";

  const random = new RandomSource();

  interface Submission {
    readonly graph: RagGrade;
    readonly deadlockCorrect: boolean;
    readonly elapsed: string;
  }

  let question = $state<RagQuestion>(createRagQuestion(random));
  let timer = createAnswerTimer(() => performance.now());
  timer.start();
  let edges = $state<RagEdge[]>([]);
  let picked = $state<string[]>([]);
  let submission = $state<Submission | null>(null);

  function generate(): void {
    question = createRagQuestion(random);
    timer = createAnswerTimer(() => performance.now());
    timer.start();
    edges = [];
    picked = [];
    submission = null;
  }

  function toggle(id: string): void {
    picked = picked.includes(id) ? picked.filter((p) => p !== id) : [...picked, id];
  }

  function submit(): void {
    timer.stop();
    submission = {
      graph: gradeRagEdges(question.edges, edges),
      deadlockCorrect: gradeDeadlockSet(question.deadlocked, picked),
      elapsed: formatElapsed(timer.elapsedMs()),
    };
  }
</script>

<AssessmentIntro title={copy.title} intro={copy.intro} />

<div class={tw.card}>
  <AssessmentPrompt prompt={question.prompt} />
  <RagStatements statements={question.statements} />

  <GraphEdgeBoard
    processes={question.processes}
    resources={question.resources}
    bind:edges
    disabled={submission !== null}
    missing={submission?.graph.missing ?? []}
    wrong={submission?.graph.extras ?? []}
  />

  <div class="mt-4 mb-2 text-[13px] text-ink-muted">{copy.deadlocked}</div>
  <div class="flex flex-wrap gap-2">
    {#each question.processes as id (id)}
      <Button variant={picked.includes(id) ? "primary" : "default"} label={id} disabled={submission !== null} onclick={() => toggle(id)} />
    {/each}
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
      <Metric label="Edges" value={`${s.graph.correctCount}/${s.graph.expectedCount}${s.graph.extras.length > 0 ? ` (+${s.graph.extras.length} extra)` : ""}`} />
      <Metric label="Deadlock" value={`${s.deadlockCorrect ? "✓" : "✗"} ${question.deadlocked.length === 0 ? "none" : question.deadlocked.join(", ")}`} />
    </div>
    <PaneHint>Dashed amber = edge you missed; red = edge that is not in the scenario (or points the wrong way).</PaneHint>
  {/if}
</div>
