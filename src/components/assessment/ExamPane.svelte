<script lang="ts">
  import { gradeCalc, type CalcGrade, type CalcQuestion } from "@domain/assessment/calc-question";
  import {
    EXAM_SESSION_KEY,
    parseExamSession,
    remainingSecondsAt,
    serializeExamSession,
    wrongAnswers,
  } from "@domain/assessment/exam-session";
  import { TEST2_KINDS } from "@domain/assessment/test2-questions";
  import { onMount } from "svelte";
  import { RandomSource } from "@domain/shared/numbers";
  import { examCopy as copy, test1Kinds } from "@lib/registries/assessment";
  import AssessmentIntro from "@lib/ui/AssessmentIntro.svelte";
  import ButtonRow from "@lib/ui/ButtonRow.svelte";
  import Button from "@lib/ui/Button.svelte";
  import CalcQuestionView from "@lib/ui/CalcQuestionView.svelte";
  import Card from "@lib/ui/Card.svelte";
  import ExamWorking from "@lib/ui/ExamWorking.svelte";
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
  /** Absolute deadline (epoch ms); the countdown is always derived from it so it survives a refresh. */
  let deadline = $state<number | null>(null);
  let storageError = $state<string | null>(null);
  const running = $derived(paper !== null && grades === null);

  function discardStored(reason: string): void {
    console.warn(`Exam session discarded: ${reason}`);
    localStorage.removeItem(EXAM_SESSION_KEY);
  }

  onMount(() => {
    const parsed = parseExamSession(localStorage.getItem(EXAM_SESSION_KEY), Date.now());
    if (parsed.status === "none") return;
    if (parsed.status === "corrupt") return discardStored(parsed.reason);
    const { session } = parsed;
    if (!copy.scopes.some((s) => s.id === session.scope)) return discardStored(`unknown scope "${session.scope}"`);
    scope = session.scope as ScopeId;
    count = session.count;
    paper = session.items.map((i) => ({ label: i.label, question: i.question, answers: { ...i.answers } }));
    deadline = session.deadline;
    grades = null;
    if (parsed.status === "expired") {
      console.warn("Exam deadline passed while away; submitting the saved answers.");
      remainingSeconds = 0;
      submit();
    } else {
      remainingSeconds = parsed.remainingSeconds;
    }
  });

  // Persist the running paper, answers and deadline on every change.
  $effect(() => {
    if (paper === null || grades !== null || deadline === null) return;
    const raw = serializeExamSession({
      scope,
      count,
      deadline,
      items: paper.map((i) => ({ label: i.label, question: $state.snapshot(i.question) as CalcQuestion, answers: $state.snapshot(i.answers) })),
    });
    try {
      localStorage.setItem(EXAM_SESSION_KEY, raw);
      storageError = null;
    } catch (e) {
      storageError = `Could not save exam progress: ${e instanceof Error ? e.message : String(e)}`;
      console.error(storageError);
    }
  });

  $effect(() => {
    if (!running) return;
    const warn = (event: BeforeUnloadEvent): void => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  });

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
    const seconds = count * copy.minutesPerQuestion * 60;
    deadline = Date.now() + seconds * 1000;
    remainingSeconds = seconds;
  }

  function submit(): void {
    if (paper === null || grades !== null) return;
    grades = paper.map((item) => gradeCalc(item.question, item.answers));
    deadline = null;
    localStorage.removeItem(EXAM_SESSION_KEY);
  }

  function reset(): void {
    paper = null;
    grades = null;
    deadline = null;
    localStorage.removeItem(EXAM_SESSION_KEY);
  }

  $effect(() => {
    if (paper === null || grades !== null) return;
    const handle = setInterval(() => {
      if (deadline === null) return;
      remainingSeconds = remainingSecondsAt(deadline, Date.now());
      if (remainingSeconds <= 0) submit();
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
      <Button label={copy.again} onclick={reset} />
    {/if}
  </div>

  {#if storageError !== null}<p class={tw.err} role="alert">{storageError}</p>{/if}

  {#each paper as item, i (i)}
    <Card title={`Question ${i + 1} — ${item.label}${grades !== null ? ` (${grades[i]?.correctCount}/${grades[i]?.total})` : ""}`}>
      <CalcQuestionView question={item.question} bind:answers={item.answers} grade={grades?.[i] ?? null} />
      {#if grades !== null && grades[i] !== undefined}
        {@const wrong = wrongAnswers(item.question, item.answers, grades[i])}
        {#if wrong.length > 0}
          <ExamWorking {wrong} />
        {/if}
      {/if}
    </Card>
  {/each}

  {#if totals !== null}
    <div class={tw.summaryGrid}>
      <Metric label="Score" value={`${totals.correct}/${totals.total}`} />
      <Metric label="Percent" value={`${Math.round((totals.correct / totals.total) * 100)}%`} />
    </div>
  {/if}
{/if}
