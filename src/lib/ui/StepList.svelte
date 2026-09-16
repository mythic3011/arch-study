<script lang="ts">
  import type { StepContract } from "@lib/contracts/presentation";
  import { tw } from "@lib/ui/tw";

  interface Props {
    steps: readonly StepContract[];
  }

  let { steps }: Props = $props();

  const toneClass: Record<string, string> = {
    acc: "text-bit-0-ink",
    ok: "text-ok-ink",
    warn: "text-warn-ink",
    bad: "text-bad-ink",
  };
</script>

<div class={tw.steps}>
  {#each steps as step, index (step.label)}
    <div class="{tw.step} animate-step-in motion-reduce:animate-none" style={`animation-delay: ${Math.min(index, 6) * 42}ms`}>
      <div class={tw.stepN}>step {index + 1}</div>
      <div class={tw.stepL}>{step.label}</div>
      <div class="{tw.stepV} {toneClass[step.tone ?? ''] ?? 'text-ink'}">{step.value}</div>
      {#if step.note}
        <div class={tw.stepNote}>{step.note}</div>
      {/if}
    </div>
  {/each}
</div>
