<script lang="ts">
  import type { Snippet } from "svelte";
  import { tw } from "@lib/ui/tw";
  import AnimatedSteps from "./AnimatedSteps.svelte";
  import type { StepContract } from "@lib/contracts/presentation";
  import type { McGrade } from "@lib/ui/mc";

  interface Props {
    steps?: readonly StepContract[];
    grade?: McGrade;
    open?: boolean;
    idleHint?: string;
    title?: string;
    autoplay?: boolean;
    playhead?: number;
    /** When false, skip the card chrome (for nesting inside another card). */
    framed?: boolean;
    class?: string;
    children?: Snippet;
  }

  let {
    steps = [],
    grade,
    open,
    idleHint = "Run or check to show the visualization.",
    title = "Visualization",
    autoplay = false,
    playhead = $bindable(-1),
    framed = true,
    class: className = "",
    children,
  }: Props = $props();

  const visible = $derived(
    grade !== undefined ? grade !== "idle" : (open ?? steps.length > 0),
  );
</script>

{#snippet body()}
  {#if visible}
    {#if steps.length > 0}
      <AnimatedSteps {steps} {autoplay} bind:playhead />
    {/if}
    {@render children?.()}
  {:else}
    <div class={tw.hint}>{idleHint}</div>
  {/if}
{/snippet}

{#if framed}
  <div class="{tw.card} {className}">
    <div class={tw.cardTitle}>{title}</div>
    {@render body()}
  </div>
{:else}
  <div class={className}>
    {#if title}
      <div class={tw.cardTitle}>{title}</div>
    {/if}
    {@render body()}
  </div>
{/if}
