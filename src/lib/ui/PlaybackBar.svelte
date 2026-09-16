<script lang="ts">
  import { tw } from "@lib/ui/tw";
  import { studyShell } from "@lib/registries/studyShell";
  import type { PlaybackClock } from "@lib/ui/playback.svelte";

  interface Props { clock: PlaybackClock }
  let { clock }: Props = $props();
</script>

{#if clock.length > 0}
  <div class="mb-2 flex flex-wrap items-center gap-2">
    {#if clock.playing}
      <button type="button" class={tw.btn} onclick={() => clock.pause()}>{studyShell.playback.pause}</button>
    {:else}
      <button type="button" class="{tw.btn} {tw.btnPrimary}" onclick={() => clock.play()}>{studyShell.playback.play}</button>
    {/if}
    <button type="button" class={tw.btn} onclick={() => clock.replay()}>{studyShell.playback.replay}</button>
    <span class="font-mono text-[11px] text-ink-dim">{Math.min(clock.playhead + 1, clock.length)} / {clock.length}</span>
  </div>
{/if}
