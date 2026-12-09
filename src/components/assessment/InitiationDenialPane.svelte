<script lang="ts">
  import { createAnswerTimer, formatElapsed } from "@domain/assessment/answer-timer";
  import {
    createInitiationDenialQuestion,
    gradeInitiationDenialAnswer,
    type InitiationDenialGrade,
    type InitiationDenialQuestion,
  } from "@domain/assessment/initiation-denial-question";
  import { RandomSource } from "@domain/shared/numbers";
  import { initiationDenialCopy as copy } from "@lib/registries/assessment";
  import AssessmentIntro from "@lib/ui/AssessmentIntro.svelte";
  import AssessmentPrompt from "@lib/ui/AssessmentPrompt.svelte";
  import PrimaryButton from "@lib/ui/PrimaryButton.svelte";
  import { tw } from "@lib/ui/tw";

  const random = new RandomSource();
  const INPUT = "w-12 rounded border border-line bg-raised px-1 py-0.5 text-center font-mono text-xs text-ink";

  interface Submission {
    readonly grade: InitiationDenialGrade;
    readonly elapsed: string;
  }

  const first = createInitiationDenialQuestion(random);
  let question = $state<InitiationDenialQuestion>(first);
  let timer = createAnswerTimer(() => performance.now());
  timer.start();
  let totalClaim = $state<(number | null)[]>(first.resources.map(() => null));
  let remaining = $state<(number | null)[]>(first.resources.map(() => null));
  let admitted = $state<number[]>([]);
  let submission = $state<Submission | null>(null);

  function generate(): void {
    question = createInitiationDenialQuestion(random);
    timer = createAnswerTimer(() => performance.now());
    timer.start();
    totalClaim = question.resources.map(() => null);
    remaining = question.resources.map(() => null);
    admitted = [];
    submission = null;
  }

  function toggle(index: number): void {
    admitted = admitted.includes(index) ? admitted.filter((i) => i !== index) : [...admitted, index];
  }

  function submit(): void {
    timer.stop();
    submission = {
      grade: gradeInitiationDenialAnswer(question, { totalClaim, admitted, remaining }),
      elapsed: formatElapsed(timer.elapsedMs()),
    };
  }

  const mark = (ok: boolean | undefined): string => (ok === undefined ? "" : ok ? "border-green-500" : "border-red-500");
</script>

<AssessmentIntro title={copy.title} intro={copy.intro} />

<div class={tw.card}>
  <AssessmentPrompt prompt={question.prompt} />

  <div class="text-xs text-ink-muted">Total resources: {question.resourceNames.map((n, j) => `${n}=${question.resources[j]}`).join(", ")}</div>
  <div class="mt-2 flex flex-wrap gap-2">
    {#each question.processes as id, i (id)}
      <button type="button" class="{tw.btn} {admitted.includes(i) ? tw.btnPrimary : ''}" disabled={submission !== null} onclick={() => toggle(i)}>
        {id} ({question.claims[i]?.join(", ")})
      </button>
    {/each}
  </div>
  <div class="mt-1 text-xs text-ink-dim">{copy.admit}</div>

  <div class="mt-3 flex flex-wrap items-center gap-2 text-xs text-ink-muted">
    <span>Sum of all claims:</span>
    {#each question.resourceNames as name, j (name)}
      <label class="flex items-center gap-1">{name}
        <input type="number" min="0" class="{INPUT} {mark(submission?.grade.totalClaimCorrect)}" disabled={submission !== null} bind:value={totalClaim[j]} aria-label="Total claim {name}" />
      </label>
    {/each}
  </div>
  <div class="mt-2 flex flex-wrap items-center gap-2 text-xs text-ink-muted">
    <span>Left over after admitting:</span>
    {#each question.resourceNames as name, j (name)}
      <label class="flex items-center gap-1">{name}
        <input type="number" class="{INPUT} {mark(submission?.grade.remainingCorrect)}" disabled={submission !== null} bind:value={remaining[j]} aria-label="Remaining {name}" />
      </label>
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
        <div class={tw.metricL}>Claim sum</div>
        <div class={tw.metricV}>{s.grade.totalClaimCorrect ? "✓" : "✗"} ({question.totalClaim.join(", ")})</div>
      </div>
      <div class={tw.metric}>
        <div class={tw.metricL}>Admitted set</div>
        <div class={tw.metricV}>
          {s.grade.maximal ? "✓" : s.grade.admissible ? "✗ not maximal" : "✗ exceeds resources"}
          · valid: {question.maximalSets.map((set) => set.map((i) => question.processes[i]).join("+")).join(" | ")}
        </div>
      </div>
      <div class={tw.metric}>
        <div class={tw.metricL}>Left over</div>
        <div class={tw.metricV}>{s.grade.remainingCorrect ? "✓" : "✗"} ({s.grade.admissible ? s.grade.expectedRemaining.join(", ") : "n/a"})</div>
      </div>
    </div>
  {/if}
</div>
