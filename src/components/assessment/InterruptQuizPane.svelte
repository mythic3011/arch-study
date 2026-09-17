<script lang="ts">
  import { tw } from "@lib/ui/tw";
  import { createInterruptQuiz, gradeInterruptQuiz, type InterruptQuizQuestion } from "@domain/assessment/interrupts";
  import { RandomSource } from "@domain/shared/numbers";
  import { interruptQuizCopy } from "@lib/registries/assessment";
  import AnimatedSteps from "@lib/ui/AnimatedSteps.svelte";
  import Field from "@lib/ui/Field.svelte";

  const copy = interruptQuizCopy;
  const random = new RandomSource();
  let question = $state<InterruptQuizQuestion>(createInterruptQuiz(random));
  let answer = $state("");
  let result = $state<"idle" | "ok" | "bad">("idle");

  function generate(): void {
    question = createInterruptQuiz(random);
    answer = "";
    result = "idle";
  }

  function check(): void {
    result = gradeInterruptQuiz(question, answer) ? "ok" : "bad";
  }
</script>

<div class="{tw.card} mb-4">
  <div class={tw.cardTitle}>{copy.title}</div>
  <div class={tw.hint}>{copy.intro}</div>
</div>

<div class={tw.grid2}>
  <div class={tw.card}>
    <div class={tw.instr}>{question.prompt}</div>
    <Field id="irq-answer" label={copy.answerLabel}>
      <input id="irq-answer" class="font-mono" bind:value={answer} />
    </Field>
    <div class={tw.btnRow}>
      <button type="button" class="{tw.btn} {tw.btnPrimary}" onclick={generate}>{copy.generate}</button>
      <button type="button" class={tw.btn} onclick={check}>{copy.check}</button>
    </div>
    {#if result !== "idle"}
      <div class="{tw.mcBanner} {result === 'ok' ? tw.mcOk : tw.mcBad}">
        {result === "ok" ? "Correct" : `Not yet — expected ${question.expectedHex}H`}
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
