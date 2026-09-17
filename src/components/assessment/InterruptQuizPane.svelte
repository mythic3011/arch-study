<script lang="ts">
  import { tw } from "@lib/ui/tw";
  import {
    createInterruptQuiz,
    gradeInterruptQuiz,
    type InterruptQuizQuestion,
  } from "@domain/assessment/interrupts";
  import { RandomSource } from "@domain/shared/numbers";
  import { interruptQuizCopy } from "@lib/registries/assessment";
  import AssessmentGradeBanner from "@lib/ui/AssessmentGradeBanner.svelte";
  import AssessmentIntro from "@lib/ui/AssessmentIntro.svelte";
  import AssessmentPrompt from "@lib/ui/AssessmentPrompt.svelte";
  import VisualizationPane from "@lib/ui/visualization/VisualizationPane.svelte";
  import Field from "@lib/ui/Field.svelte";
  import PrimaryButton from "@lib/ui/PrimaryButton.svelte";
  import type { McGrade } from "@lib/ui/mc";

  const copy = interruptQuizCopy;
  const random = new RandomSource();
  let question = $state<InterruptQuizQuestion>(
    createInterruptQuiz(random),
  );
  let answer = $state("");
  let grade = $state<McGrade>("idle");

  function generate(): void {
    question = createInterruptQuiz(random);
    answer = "";
    grade = "idle";
  }

  function check(): void {
    if (!answer.trim()) return;
    grade = gradeInterruptQuiz(question, answer) ? "ok" : "bad";
  }
</script>

<AssessmentIntro title={copy.title} intro={copy.intro} />

<div class={tw.grid2}>
  <div class={tw.card}>
    <AssessmentPrompt prompt={question.prompt} />
    <Field id="irq-answer" label={copy.answerLabel}>
      <input
        id="irq-answer"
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
      <AssessmentGradeBanner
        class="mt-3"
        {grade}
        expected={`${question.expectedHex}H`}
      />
    {/if}
  </div>

  <VisualizationPane {grade} steps={question.steps} />
</div>
