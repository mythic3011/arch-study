<script lang="ts">
  import { tw } from "@lib/ui/tw";
  import { createStackQuiz, gradeStackQuiz, type StackQuizQuestion } from "@domain/assessment/stack-quiz";
  import { RandomSource } from "@domain/shared/numbers";
  import { stackQuizCopy } from "@lib/registries/assessment";
  import AnimatedSteps from "@lib/ui/AnimatedSteps.svelte";

  const copy = stackQuizCopy;
  const random = new RandomSource();
  let question = $state<StackQuizQuestion>(createStackQuiz(random));
  let slots = $state<(string | null)[]>([]);
  let dragging = $state<string | null>(null);
  let result = $state<"idle" | "ok" | "bad">("idle");

  function generate(): void {
    question = createStackQuiz(random);
    slots = Array.from({ length: question.expectedLabelsLowToHigh.length }, () => null);
    dragging = null;
    result = "idle";
  }

  function onDragStart(label: string): void {
    dragging = label;
  }

  function dropOn(index: number): void {
    if (!dragging) return;
    slots = slots.map((value, i) => {
      if (i === index) return dragging;
      return value === dragging ? null : value;
    });
    dragging = null;
    result = "idle";
  }

  function clear(): void {
    slots = Array.from({ length: question.expectedLabelsLowToHigh.length }, () => null);
    result = "idle";
  }

  function check(): void {
    const grade = gradeStackQuiz(question, slots.map((value) => value ?? ""));
    result = grade.correct ? "ok" : "bad";
  }

  const remaining = $derived(
    question.ops
      .filter((op) => op.kind === "push")
      .map((op) => op.label)
      .filter((label) => !slots.includes(label)),
  );

  $effect(() => {
    if (slots.length !== question.expectedLabelsLowToHigh.length) {
      slots = Array.from({ length: question.expectedLabelsLowToHigh.length }, () => null);
    }
  });
</script>

<div class="{tw.card} mb-4">
  <div class={tw.cardTitle}>{copy.title}</div>
  <div class={tw.hint}>{copy.intro}</div>
</div>

<div class={tw.grid2}>
  <div class={tw.card}>
    <div class={tw.instr}>{question.prompt}</div>
    <div class="mb-2 text-xs text-ink-dim">{copy.bank}</div>
    <div class="mb-3 flex flex-wrap gap-2">
      {#each remaining as label (label)}
        <button
          type="button"
          class="cursor-grab rounded-md border border-accent/50 bg-accent-fill px-3 py-2 font-mono text-xs text-accent-ink"
          draggable="true"
          ondragstart={() => onDragStart(label)}
        >{label}</button>
      {/each}
    </div>

    <div class="space-y-2">
      {#each slots as slot, index (`slot-${index}`)}
        <button
          type="button"
          class="flex min-h-12 w-full items-center justify-between rounded-md border border-dashed border-line px-3 py-2 text-left"
          ondragover={(event) => event.preventDefault()}
          ondrop={() => dropOn(index)}
          onclick={() => { if (dragging) dropOn(index); }}
        >
          <span class="text-[10px] uppercase text-ink-dim">low→high #{index}{index === 0 ? " (TOS)" : ""}</span>
          <span class="font-mono text-sm font-semibold">{slot ?? "drop here"}</span>
        </button>
      {/each}
    </div>

    <div class="{tw.btnRow} mt-3">
      <button type="button" class="{tw.btn} {tw.btnPrimary}" onclick={generate}>{copy.generate}</button>
      <button type="button" class={tw.btn} onclick={check}>{copy.check}</button>
      <button type="button" class={tw.btn} onclick={clear}>{copy.clear}</button>
    </div>
    {#if result !== "idle"}
      <div class="{tw.mcBanner} {result === 'ok' ? tw.mcOk : tw.mcBad}">
        {result === "ok" ? "Stack order correct." : `Expected: ${question.expectedLabelsLowToHigh.join(" → ")}`}
      </div>
    {/if}
  </div>

  <div class={tw.card}>
    <div class={tw.cardTitle}>Working</div>
    {#if result !== "idle"}
      <AnimatedSteps steps={question.steps} autoplay={false} />
    {:else}
      <div class={tw.hint}>Check to reveal PUSH order and SP changes.</div>
    {/if}
  </div>
</div>
