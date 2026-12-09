<script lang="ts">
  import { createAnswerTimer, formatElapsed } from "@domain/assessment/answer-timer";
  import {
    ENCODER_TABLE,
    createInterruptQuestion,
    gradeInterruptAnswer,
    type InterruptAnswer,
    type InterruptField,
    type InterruptGrade,
    type InterruptQuestion,
  } from "@domain/assessment/interrupt-question";
  import { RandomSource } from "@domain/shared/numbers";
  import { interruptCopy as copy } from "@lib/registries/assessment";
  import AssessmentIntro from "@lib/ui/AssessmentIntro.svelte";
  import AssessmentPrompt from "@lib/ui/AssessmentPrompt.svelte";
  import PrimaryButton from "@lib/ui/PrimaryButton.svelte";
  import { tw } from "@lib/ui/tw";

  const random = new RandomSource();
  const INPUT = "w-28 rounded border border-line bg-raised px-2 py-1 font-mono text-xs text-ink";
  const FIELDS: readonly { key: InterruptField; label: string }[] = [
    { key: "a0", label: "A0 (0 or 1)" },
    { key: "a1", label: "A1 (0 or 1)" },
    { key: "vectorAddress", label: "Vector address (hex)" },
    { key: "ip", label: "IP (hex)" },
    { key: "cs", label: "CS (hex)" },
    { key: "physical", label: "Physical address (hex)" },
  ];
  const blank = (): InterruptAnswer => ({ a0: "", a1: "", vectorAddress: "", ip: "", cs: "", physical: "" });
  const hex = (n: number): string => n.toString(16).toUpperCase().padStart(2, "0");
  const cell = (v: boolean | null): string => (v === null ? "X" : v ? "1" : "0");

  interface Submission {
    readonly grade: InterruptGrade;
    readonly elapsed: string;
  }

  let question = $state<InterruptQuestion>(createInterruptQuestion(random));
  let timer = createAnswerTimer(() => performance.now());
  timer.start();
  let answer = $state<InterruptAnswer>(blank());
  let submission = $state<Submission | null>(null);

  function generate(): void {
    question = createInterruptQuestion(random);
    timer = createAnswerTimer(() => performance.now());
    timer.start();
    answer = blank();
    submission = null;
  }

  function submit(): void {
    timer.stop();
    submission = { grade: gradeInterruptAnswer(question, answer), elapsed: formatElapsed(timer.elapsedMs()) };
  }

  function expectedText(key: InterruptField): string {
    const e = question.expected;
    return key === "a0" || key === "a1" ? String(e[key]) : e[key].toString(16).toUpperCase() + "H";
  }
</script>

<AssessmentIntro title={copy.title} intro={copy.intro} />

<div class={tw.card}>
  <AssessmentPrompt prompt={question.prompt} />

  <div class="mb-3 font-mono text-xs text-ink">
    Address 0000: {question.memory.map(hex).join(" ")} …
  </div>

  <div class="overflow-x-auto">
    <table class={tw.tableData}>
      <thead>
        <tr>
          {#each ["D3", "D2", "D1", "D0", "A0", "A1", "V"] as h (h)}<th class={tw.tableHead}>{h}</th>{/each}
        </tr>
      </thead>
      <tbody>
        {#each ENCODER_TABLE as row, r (r)}
          <tr>
            <td class={tw.tableCell}>X</td>
            {#each row.input as v, c (c)}<td class={tw.tableCell}>{cell(v)}</td>{/each}
            <td class={tw.tableCell}>{row.valid ? row.a0 : "X"}</td>
            <td class={tw.tableCell}>{row.valid ? row.a1 : "X"}</td>
            <td class={tw.tableCell}>{row.valid ? 1 : 0}</td>
          </tr>
        {/each}
      </tbody>
    </table>
  </div>
  <div class={tw.hint}>{copy.assumptions}</div>

  <div class="mt-4 grid gap-2 sm:grid-cols-2">
    {#each FIELDS as f (f.key)}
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
        <div class={tw.metricL}>Fields</div>
        <div class={tw.metricV}>{s.grade.correctCount}/{s.grade.total}</div>
      </div>
      <div class={tw.metric}>
        <div class={tw.metricL}>Answer</div>
        <div class={tw.metricV}>{FIELDS.map((f) => expectedText(f.key)).join(" · ")}</div>
      </div>
    </div>
  {/if}
</div>
