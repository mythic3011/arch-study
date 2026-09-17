<script lang="ts">
  import { tw } from "@lib/ui/tw";
  import {
    createMixedMcQuestion,
    gradeMixedAnswer,
    type MixedQuestion,
  } from "@domain/assessment/mixed-quiz";
  import { RandomSource } from "@domain/shared/numbers";
  import { mixedMcCopy } from "@lib/registries/assessment";
  import AnimatedSteps from "@lib/ui/AnimatedSteps.svelte";

  const copy = mixedMcCopy;
  const random = new RandomSource();
  let question = $state<MixedQuestion>(createMixedMcQuestion(random));
  let selected = $state("");
  let result = $state<"idle" | "ok" | "bad">("idle");

  function generate(): void {
    question = createMixedMcQuestion(random);
    selected = "";
    result = "idle";
  }

  function check(): void {
    if (!selected) return;
    result = gradeMixedAnswer(question, selected) ? "ok" : "bad";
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
    <div class="mt-3 flex flex-col gap-2">
      {#each question.choices ?? [] as choice (choice.id)}
        <label class="flex cursor-pointer items-center gap-2 rounded border border-[var(--edge)] px-3 py-2">
          <input
            type="radio"
            name="mixed-mc"
            value={choice.label}
            checked={selected === choice.label}
            onchange={() => {
              selected = choice.label;
              result = "idle";
            }}
          />
          <span class="font-mono">{choice.label}</span>
        </label>
      {/each}
    </div>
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
