<script lang="ts">
  import type { StepContract } from "@lib/contracts/presentation";

  interface Props {
    steps: readonly StepContract[];
  }

  let { steps }: Props = $props();
</script>

<div class="steps">
  {#each steps as step, index (step.label)}
    <div class="step motion-step done" style={`--motion-delay: ${Math.min(index, 6) * 42}ms`}>
      <div class="step-n">step {index + 1}</div>
      <div class="step-l">{step.label}</div>
      <div class="step-v {step.tone ?? ""}">{step.value}</div>
      {#if step.note}
        <div class="step-note">{step.note}</div>
      {/if}
    </div>
  {/each}
</div>
