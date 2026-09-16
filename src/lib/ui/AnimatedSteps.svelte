<script lang="ts">
  import type { StepContract } from "@lib/contracts/presentation";
  import { onDestroy } from "svelte";
  import PlaybackBar from "@lib/ui/PlaybackBar.svelte";
  import StepList from "@lib/ui/StepList.svelte";
  import { PlaybackClock } from "@lib/ui/playback.svelte";

  interface Props {
    steps: readonly StepContract[];
    autoplay?: boolean;
  }

  let { steps, autoplay = true }: Props = $props();
  const clock = new PlaybackClock();
  let signature = "";

  $effect(() => {
    const next = steps.map((step) => `${step.label}:${step.value}`).join("|");
    if (next === signature) return;
    signature = next;
    clock.configure(steps.length, autoplay);
  });

  onDestroy(() => clock.destroy());

  const visible = $derived(steps.slice(0, clock.length === 0 ? 0 : clock.playhead + 1));
  const activeIndex = $derived(visible.length === 0 ? -1 : visible.length - 1);
</script>

{#if steps.length > 0}
  <PlaybackBar {clock} />
  <StepList steps={visible} {activeIndex} />
{/if}
