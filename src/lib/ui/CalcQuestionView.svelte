<script lang="ts">
  import type { CalcGrade, CalcQuestion } from "@domain/assessment/calc-question";
  import AssessmentPrompt from "@lib/ui/AssessmentPrompt.svelte";
  import DataTable from "@lib/ui/DataTable.svelte";
  import FigureView from "@lib/ui/figures/FigureView.svelte";
  import { tw } from "@lib/ui/tw";

  interface Props {
    question: CalcQuestion;
    answers: Record<string, string>;
    /** Set after submit: locks the fields, marks them and lists the correct answers. */
    grade?: CalcGrade | null;
  }

  let { question, answers = $bindable(), grade = null }: Props = $props();

  const INPUT = "w-44 rounded border border-line bg-raised px-2 py-1 font-mono text-xs text-ink";
  const mark = (key: string): string => (grade === null ? "" : grade.fields[key] ? "border-green-500" : "border-red-500");
</script>

<AssessmentPrompt prompt={question.prompt} />

{#each question.blocks as block, b (b)}
  {#if block.type === "text"}
    {#each block.lines as line (line)}<div class="font-mono text-xs text-ink">{line}</div>{/each}
  {:else if block.type === "code"}
    <pre class="mb-3 overflow-x-auto rounded border border-line bg-raised p-2 font-mono text-xs text-ink">{block.lines.join("\n")}</pre>
  {:else if block.type === "figure"}
    <FigureView figure={block.figure} />
  {:else if block.type === "table"}
    {@const tableRows = block.rows}
    <div class="mb-3">
      <DataTable headers={block.head}>
        {#snippet rows()}
          {#each tableRows as row, r (r)}
            <tr class={tw.tableRow}>{#each row as value, c (c)}<td class={tw.tableCell}>{value}</td>{/each}</tr>
          {/each}
        {/snippet}
      </DataTable>
    </div>
  {/if}
{/each}

<div class="mt-3 grid gap-2 sm:grid-cols-2">
  {#each question.fields as field (field.key)}
    <label class="flex items-center justify-between gap-2 text-xs text-ink-muted {field.match.kind === 'hexList' ? 'sm:col-span-2' : ''}">
      {field.label}
      {#if field.match.kind === "choice"}
        <select
          class="{INPUT} {mark(field.key)}"
          disabled={grade !== null}
          value={answers[field.key] ?? ""}
          onchange={(e) => (answers[field.key] = e.currentTarget.value)}
        >
          <option value="">-</option>
          {#each field.match.options as option (option)}<option value={option}>{option}</option>{/each}
        </select>
      {:else}
        <input
          class="{field.match.kind === 'hexList' ? INPUT.replace('w-44', 'w-96 max-w-full') : INPUT} {mark(field.key)}"
          disabled={grade !== null}
          value={answers[field.key] ?? ""}
          oninput={(e) => (answers[field.key] = e.currentTarget.value)}
        />
      {/if}
    </label>
  {/each}
</div>

{#if grade !== null}
  <div class="mt-2 font-mono text-xs text-ink-muted">
    {#each question.fields as field (field.key)}
      <div>{grade.fields[field.key] ? "✓" : "✗"} {field.label}: {field.display}</div>
    {/each}
  </div>
{/if}
