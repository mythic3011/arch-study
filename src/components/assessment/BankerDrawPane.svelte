<script lang="ts">
  import { createAnswerTimer, formatElapsed } from "@domain/assessment/answer-timer";
  import { createBankerQuestion, gradeBankerAnswer, type BankerGrade, type BankerQuestion } from "@domain/assessment/banker-question";
  import { RandomSource } from "@domain/shared/numbers";
  import { bankerDrawCopy as copy } from "@lib/registries/assessment";
  import AssessmentIntro from "@lib/ui/AssessmentIntro.svelte";
  import AssessmentPrompt from "@lib/ui/AssessmentPrompt.svelte";
  import PrimaryButton from "@lib/ui/PrimaryButton.svelte";
  import { tw } from "@lib/ui/tw";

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

  <div class="overflow-x-auto">
    <table class={tw.tableData}>
      <thead>
        <tr>
          <th class={tw.tableHead}></th>
          {#each question.resourceNames as name (name)}<th class={tw.tableHead}>Claim {name}</th>{/each}
          {#each question.resourceNames as name (name)}<th class={tw.tableHead}>Alloc {name}</th>{/each}
          {#each question.resourceNames as name (name)}<th class={tw.tableHead}>Need {name}</th>{/each}
        </tr>
      </thead>
      <tbody>
        {#each question.processes as id, i (id)}
          <tr>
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
      </tbody>
    </table>
  </div>

  <div class="mt-3 flex flex-wrap items-center gap-2 text-xs text-ink-muted">
    <span>Total: {question.resourceNames.map((n, j) => `${n}=${question.resources[j]}`).join(", ")}</span>
    <span class="ml-3">Available:</span>
    {#each question.resourceNames as name, j (name)}
      <label class="flex items-center gap-1">{name}
        <input type="number" min="0" class="{INPUT} {submission === null ? '' : submission.grade.availableCorrect ? 'border-green-500' : 'border-red-500'}" disabled={submission !== null} bind:value={available[j]} aria-label="Available {name}" />
      </label>
    {/each}
  </div>

  <div class="mt-4 mb-2 text-xs text-ink-dim">{copy.sequence}</div>
  <div class="flex flex-wrap gap-2">
    {#each question.processes as id, i (id)}
      <button type="button" class="{tw.btn} {sequence.includes(i) ? tw.btnPrimary : ''}" disabled={submission !== null || declaredUnsafe} onclick={() => toggle(i)}>
        {sequence.includes(i) ? `${sequence.indexOf(i) + 1}. ` : ""}{id}
      </button>
    {/each}
  </div>
  <label class="mt-2 flex items-center gap-2 text-xs text-ink-muted">
    <input type="checkbox" disabled={submission !== null} bind:checked={declaredUnsafe} />
    {copy.unsafe}
  </label>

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
        <div class={tw.metricL}>Available</div>
        <div class={tw.metricV}>{s.grade.availableCorrect ? "✓" : "✗"} ({question.available.join(", ")})</div>
      </div>
      <div class={tw.metric}>
        <div class={tw.metricL}>Need matrix</div>
        <div class={tw.metricV}>{s.grade.needCorrect ? "✓" : "✗"}</div>
      </div>
      <div class={tw.metric}>
        <div class={tw.metricL}>Safety</div>
        <div class={tw.metricV}>
          {s.grade.safetyCorrect ? "✓" : "✗"}
          {question.safeSequences.length === 0 ? "unsafe" : question.safeSequences.slice(0, 3).map((seq) => seq.map((i) => question.processes[i]).join("→")).join(" | ")}
        </div>
      </div>
    </div>
  {/if}
</div>
