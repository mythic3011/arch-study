<script lang="ts">
  import type { StepContract } from "@lib/contracts/presentation";
  import { onDestroy } from "svelte";
  import PlaybackBar from "@lib/ui/PlaybackBar.svelte";
  import StepList from "@lib/ui/StepList.svelte";
  import { PlaybackClock } from "@lib/ui/playback.svelte";

  interface Props {
    steps: readonly StepContract[];
    autoplay?: boolean;
    /** Mirror of the playback playhead for parent panes (memory highlight, etc.). */
    playhead?: number;
  }

  let { steps, autoplay = true, playhead = $bindable(-1) }: Props = $props();
  const clock = new PlaybackClock();
  let signature = "";

  $effect(() => {
    const next = steps.map((step) => `${step.label}:${step.value}`).join("|");
    if (next === signature) return;
    signature = next;
    clock.configure(steps.length, autoplay);
  });

  $effect(() => {
    playhead = clock.length === 0 ? -1 : clock.playhead;
  });

  onDestroy(() => clock.destroy());

  const activeIndex = $derived(clock.length === 0 ? -1 : clock.playhead);
</script>

{#if steps.length > 0}
  <PlaybackBar {clock} />
  <StepList {steps} {activeIndex} lockHeight />
{/if}
