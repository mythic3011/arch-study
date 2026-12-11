<script lang="ts">
  import { tw } from "@lib/ui/tw";
  import {
    createStackQuiz,
    gradeStackQuiz,
    type StackQuizQuestion,
  } from "@domain/assessment/stack-quiz";
  import { RandomSource } from "@domain/shared/numbers";
  import { stackQuizCopy } from "@lib/registries/assessment";
  import AssessmentGradeBanner from "@lib/ui/AssessmentGradeBanner.svelte";
  import AssessmentIntro from "@lib/ui/AssessmentIntro.svelte";
  import AssessmentPrompt from "@lib/ui/AssessmentPrompt.svelte";
  import Button from "@lib/ui/Button.svelte";
  import ButtonRow from "@lib/ui/ButtonRow.svelte";
  import Grid from "@lib/ui/Grid.svelte";
  import VisualizationPane from "@lib/ui/visualization/VisualizationPane.svelte";
  import PrimaryButton from "@lib/ui/PrimaryButton.svelte";
  import type { McGrade } from "@lib/ui/mc";

  const copy = stackQuizCopy;
  const random = new RandomSource();
  let question = $state<StackQuizQuestion>(createStackQuiz(random));
  let slots = $state<(string | null)[]>([]);
  let dragging = $state<string | null>(null);
  let grade = $state<McGrade>("idle");

  function need(): number {
    return question.expectedLabelsLowToHigh.length;
  }

  function emptySlots(): (string | null)[] {
    return Array.from({ length: need() }, () => null);
  }

  function generate(): void {
    question = createStackQuiz(random);
    slots = emptySlots();
    dragging = null;
    grade = "idle";
  }

  function onDragStart(label: string): void {
    dragging = label;
  }

  function dropOn(index: number): void {
    if (!dragging) return;
    const moved = dragging;
    slots = slots.map((value, i) => {
      if (i === index) return moved;
      return value === moved ? null : value;
    });
    dragging = null;
    grade = "idle";
  }

  function clear(): void {
    slots = emptySlots();
    grade = "idle";
  }

  function check(): void {
    const filled = slots.map((value) => value ?? "");
    const result = gradeStackQuiz(question, filled);
    grade = result.correct ? "ok" : "bad";
  }

  const remaining = $derived(
    question.ops
      .filter((op) => op.kind === "push")
      .map((op) => op.label)
      .filter((label) => !slots.includes(label)),
  );

  $effect(() => {
    if (slots.length !== need()) slots = emptySlots();
  });
</script>

<AssessmentIntro title={copy.title} intro={copy.intro} />

<Grid>
  <div class={tw.card}>
    <AssessmentPrompt prompt={question.prompt} />
    <div class="mb-2 text-[13px] text-ink-muted">{copy.bank}</div>
    <div class="mb-3 flex flex-wrap gap-2">
      {#each remaining as label (label)}
        <button
          type="button"
          class="cursor-grab rounded-md border border-accent/50
            bg-accent-fill px-3 py-2 font-mono text-xs text-accent-ink"
          draggable="true"
          ondragstart={() => onDragStart(label)}
        >{label}</button>
      {/each}
    </div>

    <div class="space-y-2">
      {#each slots as slot, index (`slot-${index}`)}
        <button
          type="button"
          class="flex min-h-12 w-full items-center justify-between
            rounded-md border border-dashed border-line
            px-3 py-2 text-left"
          ondragover={(event) => event.preventDefault()}
          ondrop={() => dropOn(index)}
          onclick={() => {
            if (dragging) dropOn(index);
          }}
        >
          <span class="text-[13px] text-ink-muted">
            low→high #{index}{index === 0 ? " (TOS)" : ""}
          </span>
          <span class="font-mono text-sm font-semibold">
            {slot ?? "drop here"}
          </span>
        </button>
      {/each}
    </div>

    <ButtonRow>
      <PrimaryButton label={copy.generate} onclick={generate} />
      <Button label={copy.check} onclick={check} />
      <Button label={copy.clear} onclick={clear} />
    </ButtonRow>
    {#if grade !== "idle"}
      <AssessmentGradeBanner
        class="mt-3"
        {grade}
        expected={question.expectedLabelsLowToHigh.join(" → ")}
      />
    {/if}
  </div>

  <VisualizationPane
    {grade}
    steps={question.steps}
    idleHint="Check to reveal PUSH order and SP changes."
  />
</Grid>
