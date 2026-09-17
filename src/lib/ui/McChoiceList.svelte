<script lang="ts">
  import {
    mcChoiceClass,
    mcLetterAt,
    mcLetterClass,
    type McChoice,
    type McGrade,
  } from "@lib/ui/mc";

  interface Props {
    choices: readonly McChoice[];
    selected: string;
    grade: McGrade;
    /** True when this choice label is an accepted answer. */
    isCorrect: (label: string) => boolean;
    onSelect: (label: string) => void;
    ariaLabel?: string;
  }

  let {
    choices,
    selected,
    grade,
    isCorrect,
    onSelect,
    ariaLabel = "Answer choices",
  }: Props = $props();
</script>

<div class="flex flex-col gap-2" role="radiogroup" aria-label={ariaLabel}>
  {#each choices as choice, index (choice.id)}
    <button
      type="button"
      role="radio"
      aria-checked={selected === choice.label}
      class={mcChoiceClass({
        selected: selected === choice.label,
        grade,
        correct: isCorrect(choice.label),
      })}
      onclick={() => onSelect(choice.label)}
      disabled={grade !== "idle"}
    >
      <span
        class={mcLetterClass({
          selected: selected === choice.label,
          grade,
          correct: isCorrect(choice.label),
        })}>{mcLetterAt(index)}</span
      >
      <span class="min-w-0 flex-1 font-mono text-sm [overflow-wrap:anywhere]">{choice.label}</span>
    </button>
  {/each}
</div>
