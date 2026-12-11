<script lang="ts">
  import Button from "@lib/ui/Button.svelte";
  import { tw } from "@lib/ui/tw";
  import { studyShell } from "@lib/registries/studyShell";
  import type { PlaybackClock } from "@lib/ui/playback.svelte";

  interface Props { clock: PlaybackClock }
  let { clock }: Props = $props();
</script>

{#if clock.length > 0}
  <div class="mb-2 flex flex-wrap items-center gap-2">
    {#if clock.playing}
      <Button label={studyShell.playback.pause} onclick={() => clock.pause()} />
    {:else}
      <Button variant="primary" label={studyShell.playback.play} onclick={() => clock.play()} />
    {/if}
    <Button label={studyShell.playback.replay} onclick={() => clock.replay()} />
    <span class="font-mono text-[13px] text-ink-muted">{Math.min(clock.playhead + 1, clock.length)} / {clock.length}</span>
  </div>
{/if}
