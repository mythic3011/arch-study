<script lang="ts">
  import { tw } from "@lib/ui/tw";
  import AnimatedSteps from "@lib/ui/AnimatedSteps.svelte";
  import type { StepContract } from "@lib/contracts/presentation";
  import type { McGrade } from "@lib/ui/mc";

  interface Props {
    grade: McGrade;
    steps: readonly StepContract[];
    idleHint?: string;
    title?: string;
  }

  let {
    grade,
    steps,
    idleHint = "After you check, the worked steps show here.",
    title = "Working",
  }: Props = $props();
</script>

<div class={tw.card}>
  <div class={tw.cardTitle}>{title}</div>
  {#if grade !== "idle"}
    <AnimatedSteps {steps} autoplay={false} />
  {:else}
    <div class={tw.hint}>{idleHint}</div>
  {/if}
</div>
