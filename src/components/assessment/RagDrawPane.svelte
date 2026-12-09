<script lang="ts">
  import { createAnswerTimer, formatElapsed } from "@domain/assessment/answer-timer";
  import { createRagQuestion, gradeDeadlockSet, gradeRagEdges, type RagEdge, type RagGrade, type RagQuestion } from "@domain/assessment/rag-question";
  import { RandomSource } from "@domain/shared/numbers";
  import GraphEdgeBoard from "@components/drawing/GraphEdgeBoard.svelte";
  import { ragDrawCopy as copy } from "@lib/registries/assessment";
  import AssessmentIntro from "@lib/ui/AssessmentIntro.svelte";
  import AssessmentPrompt from "@lib/ui/AssessmentPrompt.svelte";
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
  <ul class="mb-3 list-disc pl-5 font-mono text-xs text-ink-muted">
    {#each question.statements as line (line)}
      <li>{line}</li>
    {/each}
  </ul>

  <GraphEdgeBoard
    processes={question.processes}
    resources={question.resources}
    bind:edges
    disabled={submission !== null}
    missing={submission?.graph.missing ?? []}
    wrong={submission?.graph.extras ?? []}
  />

  <div class="mt-4 mb-2 text-xs text-ink-dim">{copy.deadlocked}</div>
  <div class="flex flex-wrap gap-2">
    {#each question.processes as id (id)}
      <button type="button" class="{tw.btn} {picked.includes(id) ? tw.btnPrimary : ''}" disabled={submission !== null} onclick={() => toggle(id)}>{id}</button>
    {/each}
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
        <div class={tw.metricL}>Edges</div>
        <div class={tw.metricV}>{s.graph.correctCount}/{s.graph.expectedCount}{s.graph.extras.length > 0 ? ` (+${s.graph.extras.length} extra)` : ""}</div>
      </div>
      <div class={tw.metric}>
        <div class={tw.metricL}>Deadlock</div>
        <div class={tw.metricV}>{s.deadlockCorrect ? "✓" : "✗"} {question.deadlocked.length === 0 ? "none" : question.deadlocked.join(", ")}</div>
      </div>
    </div>
    <div class={tw.hint}>Dashed amber = edge you missed; red = edge that is not in the scenario (or points the wrong way).</div>
  {/if}
</div>
