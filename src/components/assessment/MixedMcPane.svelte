<script lang="ts">
  import { tw } from "@lib/ui/tw";
  import {
    createMixedMcQuestion,
    gradeMixedAnswer,
    type MixedQuestion,
  } from "@domain/assessment/mixed-quiz";
  import { RandomSource } from "@domain/shared/numbers";
  import { mixedMcCopy } from "@lib/registries/assessment";
  import AssessmentIntro from "@lib/ui/AssessmentIntro.svelte";
  import AssessmentGradeBanner from "@lib/ui/AssessmentGradeBanner.svelte";
  import AssessmentPrompt from "@lib/ui/AssessmentPrompt.svelte";
  import VisualizationPane from "@lib/ui/visualization/VisualizationPane.svelte";
  import McChoiceList from "@lib/ui/McChoiceList.svelte";
  import PrimaryButton from "@lib/ui/PrimaryButton.svelte";
  import Button from "@lib/ui/Button.svelte";
  import ButtonRow from "@lib/ui/ButtonRow.svelte";
  import Grid from "@lib/ui/Grid.svelte";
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

<AssessmentIntro title={copy.title} intro={copy.intro} />

<Grid>
  <div class={tw.card}>
    <AssessmentPrompt topic={question.topic} prompt={question.prompt} />
    <McChoiceList
      choices={question.choices ?? []}
      {selected}
      {grade}
      {isCorrect}
      onSelect={select}
    />
    <ButtonRow>
      <PrimaryButton label={copy.generate} onclick={generate} />
      <Button
        label={copy.check}
        onclick={check}
        disabled={!selected || grade !== "idle"}
      />
    </ButtonRow>
    {#if grade !== "idle"}
      <AssessmentGradeBanner class="mt-3" {grade} expected={question.accepted[0]} />
    {:else if !selected}
      <div class="{tw.hint} mt-2">Pick an option, then check.</div>
    {/if}
  </div>

  <VisualizationPane {grade} steps={question.steps} />
</Grid>
