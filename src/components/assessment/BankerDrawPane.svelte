<script lang="ts">
  import { createAnswerTimer, formatElapsed } from "@domain/assessment/answer-timer";
  import { createBankerQuestion, gradeBankerAnswer, type BankerGrade, type BankerQuestion } from "@domain/assessment/banker-question";
  import { RandomSource } from "@domain/shared/numbers";
  import { bankerDrawCopy as copy } from "@lib/registries/assessment";
  import AssessmentIntro from "@lib/ui/AssessmentIntro.svelte";
  import AssessmentPrompt from "@lib/ui/AssessmentPrompt.svelte";
  import Button from "@lib/ui/Button.svelte";
  import ButtonRow from "@lib/ui/ButtonRow.svelte";
  import Metric from "@lib/ui/Metric.svelte";
  import PrimaryButton from "@lib/ui/PrimaryButton.svelte";
  import { tw } from "@lib/ui/tw";
  import DataTable from "@lib/ui/DataTable.svelte";

  const random = new RandomSource();
  const INPUT = "w-12 rounded border border-line bg-raised px-1 py-0.5 text-center font-mono text-xs text-ink";

  interface Submission {
    readonly grade: BankerGrade;
    readonly elapsed: string;
  }

  function blankNeed(q: BankerQuestion): (number | null)[][] {
    return q.processes.map(() => q.resources.map(() => null));
  }

  const first = createBankerQuestion(random);
  let question = $state<BankerQuestion>(first);
  let timer = createAnswerTimer(() => performance.now());
  timer.start();
  let available = $state<(number | null)[]>(first.resources.map(() => null));
  let need = $state<(number | null)[][]>(blankNeed(first));
  let sequence = $state<number[]>([]);
  let declaredUnsafe = $state(false);
  let submission = $state<Submission | null>(null);

  function generate(): void {
    question = createBankerQuestion(random);
    timer = createAnswerTimer(() => performance.now());
    timer.start();
    available = question.resources.map(() => null);
    need = blankNeed(question);
    sequence = [];
    declaredUnsafe = false;
    submission = null;
  }

  function toggle(index: number): void {
    if (declaredUnsafe) return;
    sequence = sequence.includes(index) ? sequence.filter((i) => i !== index) : [...sequence, index];
  }

  function submit(): void {
    timer.stop();
    submission = {
      grade: gradeBankerAnswer(question, { available, need, sequence, declaredUnsafe }),
      elapsed: formatElapsed(timer.elapsedMs()),
    };
  }

  const cellClass = (i: number, j: number): string => {
    const ok = submission?.grade.needCells[i]?.[j];
    return ok === undefined ? "" : ok ? "border-green-500" : "border-red-500";
  };
</script>

<AssessmentIntro title={copy.title} intro={copy.intro} />

<div class={tw.card}>
  <AssessmentPrompt prompt={question.prompt} />

  <DataTable
    headers={[
      "",
      ...question.resourceNames.map((name) => `Claim ${name}`),
      ...question.resourceNames.map((name) => `Alloc ${name}`),
      ...question.resourceNames.map((name) => `Need ${name}`),
    ]}
  >
    {#snippet rows()}
      {#each question.processes as id, i (id)}
        <tr class={tw.tableRow}>
          <td class={tw.tableCell}>{id}</td>
          {#each question.claims[i] ?? [] as value, j (j)}<td class={tw.tableCell}>{value}</td>{/each}
          {#each question.allocations[i] ?? [] as value, j (j)}<td class={tw.tableCell}>{value}</td>{/each}
          {#each question.resources as _, j (j)}
            <td class={tw.tableCell}>
              <input type="number" min="0" class="{INPUT} {cellClass(i, j)}" disabled={submission !== null} bind:value={need[i]![j]} aria-label="Need {id} {question.resourceNames[j]}" />
            </td>
          {/each}
        </tr>
      {/each}
    {/snippet}
  </DataTable>

  <div class="mt-3 flex flex-wrap items-center gap-2 text-xs text-ink-muted">
    <span>Total: {question.resourceNames.map((n, j) => `${n}=${question.resources[j]}`).join(", ")}</span>
    <span class="ml-3">Available:</span>
    {#each question.resourceNames as name, j (name)}
      <label class="flex items-center gap-1">{name}
        <input type="number" min="0" class="{INPUT} {submission === null ? '' : submission.grade.availableCorrect ? 'border-green-500' : 'border-red-500'}" disabled={submission !== null} bind:value={available[j]} aria-label="Available {name}" />
      </label>
    {/each}
  </div>

  <div class="mt-4 mb-2 text-[13px] text-ink-muted">{copy.sequence}</div>
  <div class="flex flex-wrap gap-2">
    {#each question.processes as id, i (id)}
      <Button variant={sequence.includes(i) ? "primary" : "default"} disabled={submission !== null || declaredUnsafe} onclick={() => toggle(i)}>
        {sequence.includes(i) ? `${sequence.indexOf(i) + 1}. ` : ""}{id}
      </Button>
    {/each}
  </div>
  <label class="mt-2 flex items-center gap-2 text-xs text-ink-muted">
    <input type="checkbox" disabled={submission !== null} bind:checked={declaredUnsafe} />
    {copy.unsafe}
  </label>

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
      <Metric label="Available" value={`${s.grade.availableCorrect ? "✓" : "✗"} (${question.available.join(", ")})`} />
      <Metric label="Need matrix" value={s.grade.needCorrect ? "✓" : "✗"} />
      <Metric
        label="Safety"
        value={`${s.grade.safetyCorrect ? "✓" : "✗"} ${question.safeSequences.length === 0 ? "unsafe" : question.safeSequences.slice(0, 3).map((seq) => seq.map((i) => question.processes[i]).join("→")).join(" | ")}`}
      />
    </div>
  {/if}
</div>
