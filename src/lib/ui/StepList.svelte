<script lang="ts">
  import type { StepContract } from "../contracts/presentation";

  interface Props {
    steps: readonly StepContract[];
  }

  let { steps }: Props = $props();
</script>

<div class="steps">
  {#each steps as step, index (step.label)}
    <div class="step done">
      <div class="step-n">step {index + 1}</div>
      <div class="step-l">{step.label}</div>
      <div class="step-v {step.tone ?? ""}">{step.value}</div>
      {#if step.note}
        <div class="step-note">{step.note}</div>
      {/if}
    </div>
  {/each}
</div>
