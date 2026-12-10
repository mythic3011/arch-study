<script lang="ts" generics="K extends string">
  import { untrack } from "svelte";

  import { createAnswerTimer, formatElapsed } from "@domain/assessment/answer-timer";
  import { gradeCalc, type CalcGrade, type CalcQuestion } from "@domain/assessment/calc-question";
  import { RandomSource } from "@domain/shared/numbers";
  import AssessmentIntro from "@lib/ui/AssessmentIntro.svelte";
  import Button from "@lib/ui/Button.svelte";
  import ButtonRow from "@lib/ui/ButtonRow.svelte";
  import CalcQuestionView from "@lib/ui/CalcQuestionView.svelte";
  import Metric from "@lib/ui/Metric.svelte";
  import ModeToggle from "@lib/ui/ModeToggle.svelte";
  import PrimaryButton from "@lib/ui/PrimaryButton.svelte";
  import { tw } from "@lib/ui/tw";

  interface Kind {
    readonly id: K;
    readonly label: string;
    readonly create: (random: RandomSource) => CalcQuestion;
  }

  interface Copy {
    readonly title: string;
    readonly intro: string;
    readonly generate: string;
    readonly submit: string;
  }

  interface Props {
    kinds: readonly Kind[];
    groups?: Readonly<Record<string, string>>;
    copy: Copy;
  }

  let { kinds, groups = {}, copy }: Props = $props();

  const random = new RandomSource();

  interface Submission {
    readonly grade: CalcGrade;
    readonly elapsed: string;
  }

  function start(id: K): CalcQuestion {
    const kind = kinds.find((k) => k.id === id);
    if (kind === undefined) throw new Error(`Unknown question kind ${id}`);
    return kind.create(random);
  }

  /** Kinds are fixed for the pane lifetime; the first one is only the starting selection. */
  const firstId = untrack(() => kinds[0]!.id);
  let kindId = $state<K>(firstId);
  let question = $state<CalcQuestion>(untrack(() => start(firstId)));
  let timer = createAnswerTimer(() => performance.now());
  timer.start();
  let answers = $state<Record<string, string>>({});
  let submission = $state<Submission | null>(null);

  function generate(): void {
    question = start(kindId);
    timer = createAnswerTimer(() => performance.now());
    timer.start();
    answers = {};
    submission = null;
  }

  const kindOptions = $derived(kinds.map((k) => ({ id: k.id, label: k.label, group: groups[k.id] })));

  function choose(id: string): void {
    kindId = id as K;
    generate();
  }

  function submit(): void {
    timer.stop();
    submission = { grade: gradeCalc(question, answers), elapsed: formatElapsed(timer.elapsedMs()) };
  }
</script>

<AssessmentIntro title={copy.title} intro={copy.intro} />

<div class={tw.card}>
  <ModeToggle label="Question type" options={kindOptions} value={kindId} onselect={choose} />

  <CalcQuestionView {question} bind:answers grade={submission?.grade ?? null} />

  <ButtonRow>
    {#if submission === null}
      <PrimaryButton label={copy.submit} onclick={submit} />
    {/if}
    <Button label={copy.generate} onclick={generate} />
  </ButtonRow>

  {#if submission !== null}
    <div class={tw.summaryGrid}>
      <Metric label="Time taken" value={submission.elapsed} />
      <Metric label="Fields" value={`${submission.grade.correctCount}/${submission.grade.total}`} />
    </div>
  {/if}
</div>
