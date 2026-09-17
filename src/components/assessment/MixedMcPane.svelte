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
  import PrimaryButton from "@lib/ui/PrimaryButton.svelte";

  const copy = mixedMcCopy;
  const random = new RandomSource();
  const letters = ["A", "B", "C", "D", "E", "F"] as const;

  let question = $state<MixedQuestion>(createMixedMcQuestion(random));
  let selected = $state("");
  let result = $state<"idle" | "ok" | "bad">("idle");

  function generate(): void {
    question = createMixedMcQuestion(random);
    selected = "";
    result = "idle";
  }

  function select(label: string): void {
    if (result !== "idle") return;
    selected = label;
  }

  function check(): void {
    if (!selected) return;
    result = gradeMixedAnswer(question, selected) ? "ok" : "bad";
  }

  function choiceClass(label: string): string {
    const on = selected === label;
    if (result === "idle") {
      return on ? `${tw.mcChoice} ${tw.mcChoiceOn}` : tw.mcChoice;
    }
    if (gradeMixedAnswer(question, label)) return `${tw.mcChoice} ${tw.mcChoiceOk}`;
    if (on) return `${tw.mcChoice} ${tw.mcChoiceBad}`;
    return `${tw.mcChoice} opacity-55`;
  }

  function letterClass(label: string): string {
    const on = selected === label;
    if (result !== "idle" && gradeMixedAnswer(question, label)) {
      return `${tw.mcLetter} ${tw.mcLetterOn}`;
    }
    return on ? `${tw.mcLetter} ${tw.mcLetterOn}` : tw.mcLetter;
  }
</script>

<div class="{tw.card} mb-4">
  <div class={tw.cardTitle}>{copy.title}</div>
  <div class={tw.hint}>{copy.intro}</div>
</div>

<div class={tw.grid2}>
  <div class={tw.card}>
    <div class={tw.topicChip}>{question.topic}</div>
    <div class={tw.promptWrap}>{question.prompt}</div>

    <div class="flex flex-col gap-2" role="radiogroup" aria-label="Answer choices">
      {#each question.choices ?? [] as choice, index (choice.id)}
        <button
          type="button"
          role="radio"
          aria-checked={selected === choice.label}
          class={choiceClass(choice.label)}
          onclick={() => select(choice.label)}
          disabled={result !== "idle"}
        >
          <span class={letterClass(choice.label)}>{letters[index] ?? String(index + 1)}</span>
          <span class="min-w-0 flex-1 font-mono text-sm [overflow-wrap:anywhere]">{choice.label}</span>
        </button>
      {/each}
    </div>

    <div class={tw.btnRow}>
      <PrimaryButton label={copy.generate} onclick={generate} />
      <button
        type="button"
        class={tw.btn}
        onclick={check}
        disabled={!selected || result !== "idle"}
      >{copy.check}</button>
    </div>

    {#if result !== "idle"}
      <div class="mt-3 {tw.mcBanner} {result === 'ok' ? tw.mcOk : tw.mcBad}">
        {result === "ok" ? "Correct." : `Not yet — expected ${question.accepted[0]}`}
      </div>
    {:else if !selected}
      <div class="{tw.hint} mt-2">Pick an option, then check.</div>
    {/if}
  </div>

  <div class={tw.card}>
    <div class={tw.cardTitle}>Working</div>
    {#if result !== "idle"}
      <AnimatedSteps steps={question.steps} autoplay={false} />
    {:else}
      <div class={tw.hint}>After you check, the worked steps show here.</div>
    {/if}
  </div>
</div>
