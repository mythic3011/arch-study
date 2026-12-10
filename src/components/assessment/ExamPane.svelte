<script lang="ts">
  import { gradeCalc, type CalcGrade, type CalcQuestion } from "@domain/assessment/calc-question";
  import { TEST2_KINDS } from "@domain/assessment/test2-questions";
  import { RandomSource } from "@domain/shared/numbers";
  import { examCopy as copy, test1Kinds } from "@lib/registries/assessment";
  import AssessmentIntro from "@lib/ui/AssessmentIntro.svelte";
  import ButtonRow from "@lib/ui/ButtonRow.svelte";
  import Button from "@lib/ui/Button.svelte";
  import CalcQuestionView from "@lib/ui/CalcQuestionView.svelte";
  import Card from "@lib/ui/Card.svelte";
  import Metric from "@lib/ui/Metric.svelte";
  import ModeToggle from "@lib/ui/ModeToggle.svelte";
  import PrimaryButton from "@lib/ui/PrimaryButton.svelte";
  import { tw } from "@lib/ui/tw";

  type ScopeId = (typeof copy.scopes)[number]["id"];
  interface Kind {
    readonly id: string;
    readonly label: string;
    readonly create: (random: RandomSource) => CalcQuestion;
  }
  interface PaperItem {
    readonly label: string;
    readonly question: CalcQuestion;
    answers: Record<string, string>;
  }

  const random = new RandomSource();

  let scope = $state<ScopeId>("both");
  let count = $state<number>(copy.counts[1]);
  let paper = $state<PaperItem[] | null>(null);
  let grades = $state<CalcGrade[] | null>(null);
  let remainingSeconds = $state(0);

  function kindsFor(id: ScopeId): readonly Kind[] {
    const pool: readonly Kind[] = id === "test1" ? test1Kinds : id === "test2" ? TEST2_KINDS : [...test1Kinds, ...TEST2_KINDS];
    const seen = new Set<string>();
    return pool.filter((k) => (seen.has(k.id) ? false : (seen.add(k.id), true)));
  }

  /** Fisher-Yates shuffle of a copy, drawing from the injected random source. */
  function shuffled<T>(items: readonly T[]): T[] {
    const out = [...items];
    for (let i = out.length - 1; i > 0; i -= 1) {
      const j = random.int(0, i);
      [out[i], out[j]] = [out[j] as T, out[i] as T];
    }
    return out;
  }

  function start(): void {
    const pool = kindsFor(scope);
    // Every kind once before any repeats, so the paper covers as many topics as possible.
    const order: Kind[] = [];
    while (order.length < count) order.push(...shuffled(pool));
    paper = order.slice(0, count).map((k) => ({ label: k.label, question: k.create(random), answers: {} }));
    grades = null;
    remainingSeconds = count * copy.minutesPerQuestion * 60;
  }

  function submit(): void {
    if (paper === null || grades !== null) return;
    grades = paper.map((item) => gradeCalc(item.question, item.answers));
  }

  $effect(() => {
    if (paper === null || grades !== null) return;
    const handle = setInterval(() => {
      remainingSeconds -= 1;
      if (remainingSeconds <= 0) {
        remainingSeconds = 0;
        submit();
      }
    }, 1000);
    return () => clearInterval(handle);
  });

  const clock = (seconds: number): string =>
    `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;

  const totals = $derived(
    grades === null
      ? null
      : { correct: grades.reduce((s, g) => s + g.correctCount, 0), total: grades.reduce((s, g) => s + g.total, 0) },
  );
</script>

<AssessmentIntro title={copy.title} intro={copy.intro} />

{#if paper === null}
  <Card title="Set up the paper">
    <ModeToggle label="Papers from" options={copy.scopes} value={scope} onselect={(id) => (scope = id as ScopeId)} />
    <ModeToggle
      label="Questions"
      options={copy.counts.map((n) => ({ id: String(n), label: `${n} questions` }))}
      value={String(count)}
      onselect={(id) => (count = Number(id))}
    />
    <p class="mb-3 text-xs text-ink-muted">Time allowed: {count * copy.minutesPerQuestion} minutes.</p>
    <ButtonRow>
      <PrimaryButton label={copy.start} onclick={start} />
    </ButtonRow>
  </Card>
{:else}
  <div class="sticky top-0 z-20 mb-3 flex items-center justify-between gap-3 rounded-lg border border-line bg-surface/95 px-4 py-2 shadow-bar backdrop-blur">
    {#if totals === null}
      <span class="font-mono text-sm font-semibold {remainingSeconds <= 60 ? 'text-bad-ink' : 'text-ink'}" role="timer" aria-live="off">{clock(remainingSeconds)}</span>
      <PrimaryButton label={copy.submit} onclick={submit} />
    {:else}
      <span class="text-sm font-semibold text-ink">Score {totals.correct}/{totals.total}</span>
      <Button label={copy.again} onclick={() => (paper = null)} />
    {/if}
  </div>

  {#each paper as item, i (i)}
    <Card title={`Question ${i + 1} — ${item.label}${grades !== null ? ` (${grades[i]?.correctCount}/${grades[i]?.total})` : ""}`}>
      <CalcQuestionView question={item.question} bind:answers={item.answers} grade={grades?.[i] ?? null} />
    </Card>
  {/each}

  {#if totals !== null}
    <div class={tw.summaryGrid}>
      <Metric label="Score" value={`${totals.correct}/${totals.total}`} />
      <Metric label="Percent" value={`${Math.round((totals.correct / totals.total) * 100)}%`} />
    </div>
  {/if}
{/if}
