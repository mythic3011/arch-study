<script lang="ts">
  import { tw } from "@lib/ui/tw";
  import {
    createFillBlankQuestion,
    gradeMixedAnswer,
    type MixedQuestion,
  } from "@domain/assessment/mixed-quiz";
  import { RandomSource } from "@domain/shared/numbers";
  import { fillBlankCopy } from "@lib/registries/assessment";
  import AssessmentGradeBanner from "@lib/ui/AssessmentGradeBanner.svelte";
  import AssessmentPrompt from "@lib/ui/AssessmentPrompt.svelte";
  import AssessmentWorkingPane from "@lib/ui/AssessmentWorkingPane.svelte";
  import Field from "@lib/ui/Field.svelte";
  import PrimaryButton from "@lib/ui/PrimaryButton.svelte";
  import type { McGrade } from "@lib/ui/mc";

  const copy = fillBlankCopy;
  const random = new RandomSource();
  let question = $state<MixedQuestion>(createFillBlankQuestion(random));
  let answer = $state("");
  let grade = $state<McGrade>("idle");

  function generate(): void {
    question = createFillBlankQuestion(random);
    answer = "";
    grade = "idle";
  }

  function check(): void {
    if (!answer.trim()) return;
    grade = gradeMixedAnswer(question, answer) ? "ok" : "bad";
  }
</script>

<div class="{tw.card} mb-4">
  <div class={tw.cardTitle}>{copy.title}</div>
  <div class={tw.hint}>{copy.intro}</div>
</div>

<div class={tw.grid2}>
  <div class={tw.card}>
    <AssessmentPrompt topic={question.topic} prompt={question.prompt} />
    <Field id="fill-answer" label={copy.answerLabel}>
      <input
        id="fill-answer"
        class="font-mono"
        bind:value={answer}
        oninput={() => {
          if (grade !== "idle") grade = "idle";
        }}
      />
    </Field>
    <div class={tw.btnRow}>
      <PrimaryButton label={copy.generate} onclick={generate} />
      <button
        type="button"
        class={tw.btn}
        onclick={check}
        disabled={!answer.trim() || grade !== "idle"}
      >{copy.check}</button>
    </div>
    {#if grade !== "idle"}
      <AssessmentGradeBanner class="mt-3" {grade} expected={question.accepted[0]} />
    {/if}
  </div>

  <AssessmentWorkingPane {grade} steps={question.steps} />
</div>
