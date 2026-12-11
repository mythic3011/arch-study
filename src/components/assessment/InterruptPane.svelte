<script lang="ts">
  import { createAnswerTimer, formatElapsed } from "@domain/assessment/answer-timer";
  import {
    createInterruptQuestion,
    expectedDisplay,
    gradeInterruptAnswer,
    interruptFields,
    type InterruptGrade,
    type InterruptQuestion,
  } from "@domain/assessment/interrupt-question";
  import { RandomSource } from "@domain/shared/numbers";
  import { interruptCopy as copy } from "@lib/registries/assessment";
  import AssessmentIntro from "@lib/ui/AssessmentIntro.svelte";
  import AssessmentPrompt from "@lib/ui/AssessmentPrompt.svelte";
  import Button from "@lib/ui/Button.svelte";
  import ButtonRow from "@lib/ui/ButtonRow.svelte";
  import Callout from "@lib/ui/Callout.svelte";
  import FigureView from "@lib/ui/figures/FigureView.svelte";
  import Metric from "@lib/ui/Metric.svelte";
  import PrimaryButton from "@lib/ui/PrimaryButton.svelte";
  import { tw } from "@lib/ui/tw";

  const random = new RandomSource();
  const INPUT = "w-28 rounded border border-line bg-raised px-2 py-1 font-mono text-xs text-ink";
  const blank = (q: InterruptQuestion): Record<string, string> => Object.fromEntries(interruptFields(q.encoder).map((f) => [f.key, ""]));

  interface Submission {
    readonly grade: InterruptGrade;
    readonly elapsed: string;
  }

  const first = createInterruptQuestion(random);
  let question = $state<InterruptQuestion>(first);
  let timer = createAnswerTimer(() => performance.now());
  timer.start();
  let answer = $state<Record<string, string>>(blank(first));
  const fields = $derived(interruptFields(question.encoder));
  let submission = $state<Submission | null>(null);

  function generate(): void {
    question = createInterruptQuestion(random);
    timer = createAnswerTimer(() => performance.now());
    timer.start();
    answer = blank(question);
    submission = null;
  }

  function submit(): void {
    timer.stop();
    submission = { grade: gradeInterruptAnswer(question, answer), elapsed: formatElapsed(timer.elapsedMs()) };
  }
</script>

<AssessmentIntro title={copy.title} intro={copy.intro} />

<div class={tw.card}>
  <AssessmentPrompt prompt={question.prompt} />

  {#each question.figures as figure, i (i)}
    <FigureView {figure} />
  {/each}
  <Callout>{copy.assumptions}</Callout>

  <div class="mt-4 grid gap-2 sm:grid-cols-2">
    {#each fields as f (f.key)}
      <label class="flex items-center justify-between gap-2 text-xs text-ink-muted">
        {f.label}
        <input
          class="{INPUT} {submission === null ? '' : submission.grade.fields[f.key] ? 'border-green-500' : 'border-red-500'}"
          disabled={submission !== null}
          bind:value={answer[f.key]}
          aria-label={f.label}
        />
      </label>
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
      <Metric label="Fields" value={`${s.grade.correctCount}/${s.grade.total}`} />
      <Metric label="Answer" value={fields.map((f) => expectedDisplay(question, f.key)).join(" · ")} />
    </div>
  {/if}
</div>
