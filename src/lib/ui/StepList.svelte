<script lang="ts">
  import type { StepContract } from "@lib/contracts/presentation";
  import { tw } from "@lib/ui/tw";

  interface Props {
    steps: readonly StepContract[];
    activeIndex?: number;
  }

  let { steps, activeIndex = -1 }: Props = $props();

  const valueTone: Record<string, string> = {
    accent: "text-accent",
    ok: "text-ok-ink",
    warn: "text-warn-ink",
    bad: "text-bad-ink",
    neutral: "text-ink",
  };

  const borderTone: Record<string, string> = {
    accent: tw.stepAccent,
    ok: tw.stepOk,
    warn: tw.stepWarn,
    bad: tw.stepBad,
  };
</script>

<div class={tw.steps}>
  {#each steps as step, index (`${index}-${step.label}`)}
    <div
      class="{tw.step} {borderTone[step.tone ?? ''] ?? ''} animate-step-in motion-reduce:animate-none {index === activeIndex ? 'ring-1 ring-accent/60 bg-raised-2' : ''}"
      style={`animation-delay: ${activeIndex >= 0 ? 0 : Math.min(index, 6) * 42}ms`}
    >
      <div class={tw.stepN}>step {index + 1}</div>
      <div class={tw.stepL}>{step.label}</div>
      <div class="{tw.stepV} {valueTone[step.tone ?? ''] ?? 'text-ink'}">{step.value}</div>
      {#if step.note}
        <div class={tw.stepNote}>{step.note}</div>
      {/if}
    </div>
  {/each}
</div>
