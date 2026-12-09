<script lang="ts">
  import { createAnswerTimer, formatElapsed } from "@domain/assessment/answer-timer";
  import { gradeCalc, type CalcGrade, type CalcQuestion } from "@domain/assessment/calc-question";
  import { TEST1_KINDS } from "@domain/assessment/test1-questions";
  import { RandomSource } from "@domain/shared/numbers";
  import { test1CalcCopy as copy } from "@lib/registries/assessment";
  import AssessmentIntro from "@lib/ui/AssessmentIntro.svelte";
  import AssessmentPrompt from "@lib/ui/AssessmentPrompt.svelte";
  import PrimaryButton from "@lib/ui/PrimaryButton.svelte";
  import { tw } from "@lib/ui/tw";

  const random = new RandomSource();
  const INPUT = "w-44 rounded border border-line bg-raised px-2 py-1 font-mono text-xs text-ink";

  interface Submission {
    readonly grade: CalcGrade;
    readonly elapsed: string;
  }

  let kindId = $state<(typeof TEST1_KINDS)[number]["id"]>(TEST1_KINDS[0].id);
  const first = TEST1_KINDS[0].create(random);
  let question = $state<CalcQuestion>(first);
  let timer = createAnswerTimer(() => performance.now());
  timer.start();
  let answers = $state<Record<string, string>>({});
  let submission = $state<Submission | null>(null);

  function generate(): void {
    const kind = TEST1_KINDS.find((k) => k.id === kindId);
    if (kind === undefined) throw new Error(`Unknown question kind ${kindId}`);
    question = kind.create(random);
    timer = createAnswerTimer(() => performance.now());
    timer.start();
    answers = {};
    submission = null;
  }

  function choose(id: (typeof TEST1_KINDS)[number]["id"]): void {
    kindId = id;
    generate();
  }

  function submit(): void {
    timer.stop();
    submission = { grade: gradeCalc(question, answers), elapsed: formatElapsed(timer.elapsedMs()) };
  }
</script>

<AssessmentIntro title={copy.title} intro={copy.intro} />

<div class={tw.card}>
  <div class={tw.modeRow}>
    {#each TEST1_KINDS as kind (kind.id)}
      <button type="button" class="{tw.btn} {kindId === kind.id ? tw.btnPrimary : ''}" onclick={() => choose(kind.id)}>{kind.label}</button>
    {/each}
  </div>

  <AssessmentPrompt prompt={question.prompt} />

  {#each question.blocks as block, b (b)}
    {#if block.type === "text"}
      {#each block.lines as line (line)}<div class="font-mono text-xs text-ink">{line}</div>{/each}
    {:else if block.type === "code"}
      <pre class="mb-3 overflow-x-auto rounded border border-line bg-raised p-2 font-mono text-xs text-ink">{block.lines.join("\n")}</pre>
    {:else}
      <div class="mb-3 overflow-x-auto">
        <table class={tw.tableData}>
          <thead>
            <tr>{#each block.head as h, i (i)}<th class={tw.tableHead}>{h}</th>{/each}</tr>
          </thead>
          <tbody>
            {#each block.rows as row, r (r)}
              <tr>{#each row as value, c (c)}<td class={tw.tableCell}>{value}</td>{/each}</tr>
            {/each}
          </tbody>
        </table>
      </div>
    {/if}
  {/each}

  <div class="mt-3 grid gap-2 sm:grid-cols-2">
    {#each question.fields as field (field.key)}
      <label class="flex items-center justify-between gap-2 text-xs text-ink-muted {field.match.kind === 'hexList' ? 'sm:col-span-2' : ''}">
        {field.label}
        {#if field.match.kind === "choice"}
          <select
            class="{INPUT} {submission === null ? '' : submission.grade.fields[field.key] ? 'border-green-500' : 'border-red-500'}"
            disabled={submission !== null}
            value={answers[field.key] ?? ""}
            onchange={(e) => (answers[field.key] = e.currentTarget.value)}
          >
            <option value="">-</option>
            {#each field.match.options as option (option)}<option value={option}>{option}</option>{/each}
          </select>
        {:else}
          <input
            class="{field.match.kind === 'hexList' ? INPUT.replace('w-44', 'w-96 max-w-full') : INPUT} {submission === null ? '' : submission.grade.fields[field.key] ? 'border-green-500' : 'border-red-500'}"
            disabled={submission !== null}
            value={answers[field.key] ?? ""}
            oninput={(e) => (answers[field.key] = e.currentTarget.value)}
          />
        {/if}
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
    </div>
    <div class="mt-2 font-mono text-xs text-ink-muted">
      {#each question.fields as field (field.key)}
        <div>{s.grade.fields[field.key] ? "✓" : "✗"} {field.label}: {field.display}</div>
      {/each}
    </div>
  {/if}
</div>
