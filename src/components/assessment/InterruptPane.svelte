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
  import DataTable from "@lib/ui/DataTable.svelte";
  import Button from "@lib/ui/Button.svelte";
  import ButtonRow from "@lib/ui/ButtonRow.svelte";
  import Callout from "@lib/ui/Callout.svelte";
  import Metric from "@lib/ui/Metric.svelte";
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

  <DataTable headers={["D3", "D2", "D1", "D0", "A0", "A1", "V"]}>
    {#snippet rows()}
      {#each ENCODER_TABLE as row, r (r)}
        <tr class={tw.tableRow}>
          <td class={tw.tableCell}>X</td>
          {#each row.input as v, c (c)}<td class={tw.tableCell}>{cell(v)}</td>{/each}
          <td class={tw.tableCell}>{row.valid ? row.a0 : "X"}</td>
          <td class={tw.tableCell}>{row.valid ? row.a1 : "X"}</td>
          <td class={tw.tableCell}>{row.valid ? 1 : 0}</td>
        </tr>
      {/each}
    {/snippet}
  </DataTable>
  <Callout>{copy.assumptions}</Callout>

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
      <Metric label="Answer" value={FIELDS.map((f) => expectedText(f.key)).join(" · ")} />
    </div>
  {/if}
</div>
