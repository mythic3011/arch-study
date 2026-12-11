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
  import Button from "@lib/ui/Button.svelte";
  import ButtonRow from "@lib/ui/ButtonRow.svelte";
  import FigureView from "@lib/ui/figures/FigureView.svelte";
  import Grid from "@lib/ui/Grid.svelte";
  import PrimaryButton from "@lib/ui/PrimaryButton.svelte";
  import TextField from "@lib/ui/TextField.svelte";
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

<Grid>
  <div class={tw.card}>
    <AssessmentPrompt prompt={question.prompt} />
    {#each question.figures as figure, i (i)}
      <FigureView {figure} />
    {/each}
    <TextField
      id="irq-answer"
      label={copy.answerLabel}
      mono
      bind:value={answer}
      oninput={() => {
        if (grade !== "idle") grade = "idle";
      }}
    />
    <ButtonRow>
      <PrimaryButton label={copy.generate} onclick={generate} />
      <Button
        label={copy.check}
        onclick={check}
        disabled={!answer.trim() || grade !== "idle"}
      />
    </ButtonRow>
    {#if grade !== "idle"}
      <AssessmentGradeBanner
        class="mt-3"
        {grade}
        expected={`${question.expectedHex}H`}
      />
    {/if}
  </div>

  <VisualizationPane {grade} steps={question.steps} />
</Grid>
