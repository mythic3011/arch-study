<script lang="ts">
  import { tw } from "@lib/ui/tw";
  import {
    createFillBlankQuestion,
    gradeMixedAnswer,
    type MixedQuestion,
  } from "@domain/assessment/mixed-quiz";
  import { RandomSource } from "@domain/shared/numbers";
  import { fillBlankCopy } from "@lib/registries/assessment";
  import AnimatedSteps from "@lib/ui/AnimatedSteps.svelte";
  import Field from "@lib/ui/Field.svelte";

  const copy = fillBlankCopy;
  const random = new RandomSource();
  let question = $state<MixedQuestion>(createFillBlankQuestion(random));
  let answer = $state("");
  let result = $state<"idle" | "ok" | "bad">("idle");

  function generate(): void {
    question = createFillBlankQuestion(random);
    answer = "";
    result = "idle";
  }

  function check(): void {
    result = gradeMixedAnswer(question, answer) ? "ok" : "bad";
  }
</script>

<div class="{tw.card} mb-4">
  <div class={tw.cardTitle}>{copy.title}</div>
  <div class={tw.hint}>{copy.intro}</div>
</div>

<div class={tw.grid2}>
  <div class={tw.card}>
    <div class="mb-2 text-xs uppercase tracking-wide opacity-70">{question.topic}</div>
    <div class={tw.instr}>{question.prompt}</div>
    <Field id="fill-answer" label={copy.answerLabel}>
      <input id="fill-answer" class="font-mono" bind:value={answer} />
    </Field>
    <div class={tw.btnRow}>
      <button type="button" class="{tw.btn} {tw.btnPrimary}" onclick={generate}>{copy.generate}</button>
      <button type="button" class={tw.btn} onclick={check}>{copy.check}</button>
    </div>
    {#if result !== "idle"}
      <div class="{tw.mcBanner} {result === 'ok' ? tw.mcOk : tw.mcBad}">
        {result === "ok" ? "Correct" : `Not yet — expected ${question.accepted[0]}`}
      </div>
    {/if}
  </div>
  <div class={tw.card}>
    <div class={tw.cardTitle}>Working</div>
    {#if result !== "idle"}
      <AnimatedSteps steps={question.steps} autoplay={false} />
    {:else}
      <div class={tw.hint}>Check to reveal the worked solution.</div>
    {/if}
  </div>
</div>
