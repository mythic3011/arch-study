<script lang="ts">
  import { tw } from "@lib/ui/tw";
  import {
    createMixedMcQuestion,
    gradeMixedAnswer,
    type MixedQuestion,
  } from "@domain/assessment/mixed-quiz";
  import { RandomSource } from "@domain/shared/numbers";
  import { mixedMcCopy } from "@lib/registries/assessment";
  import AssessmentGradeBanner from "@lib/ui/AssessmentGradeBanner.svelte";
  import AssessmentPrompt from "@lib/ui/AssessmentPrompt.svelte";
  import AssessmentWorkingPane from "@lib/ui/AssessmentWorkingPane.svelte";
  import McChoiceList from "@lib/ui/McChoiceList.svelte";
  import PrimaryButton from "@lib/ui/PrimaryButton.svelte";
  import type { McGrade } from "@lib/ui/mc";

  const copy = mixedMcCopy;
  const random = new RandomSource();

  let question = $state<MixedQuestion>(createMixedMcQuestion(random));
  let selected = $state("");
  let grade = $state<McGrade>("idle");

  function generate(): void {
    question = createMixedMcQuestion(random);
    selected = "";
    grade = "idle";
  }

  function select(label: string): void {
    if (grade !== "idle") return;
    selected = label;
  }

  function check(): void {
    if (!selected) return;
    grade = gradeMixedAnswer(question, selected) ? "ok" : "bad";
  }

  function isCorrect(label: string): boolean {
    return gradeMixedAnswer(question, label);
  }
</script>

<div class="{tw.card} mb-4">
  <div class={tw.cardTitle}>{copy.title}</div>
  <div class={tw.hint}>{copy.intro}</div>
</div>

<div class={tw.grid2}>
  <div class={tw.card}>
    <AssessmentPrompt topic={question.topic} prompt={question.prompt} />
    <McChoiceList
      choices={question.choices ?? []}
      {selected}
      {grade}
      {isCorrect}
      onSelect={select}
    />
    <div class={tw.btnRow}>
      <PrimaryButton label={copy.generate} onclick={generate} />
      <button
        type="button"
        class={tw.btn}
        onclick={check}
        disabled={!selected || grade !== "idle"}
      >{copy.check}</button>
    </div>
    {#if grade !== "idle"}
      <AssessmentGradeBanner class="mt-3" {grade} expected={question.accepted[0]} />
    {:else if !selected}
      <div class="{tw.hint} mt-2">Pick an option, then check.</div>
    {/if}
  </div>

  <AssessmentWorkingPane {grade} steps={question.steps} />
</div>
