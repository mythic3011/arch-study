<script lang="ts">
  import Button from "@lib/ui/Button.svelte";
  import type { StepContract } from "@lib/contracts/presentation";
  import { onDestroy } from "svelte";
  import { tw } from "@lib/ui/tw";
  import { studyShell } from "@lib/registries/studyShell";
  import { PlaybackClock } from "@lib/ui/playback.svelte";
  import StepList from "./StepList.svelte";

  interface Props {
    steps: readonly StepContract[];
    title?: string;
    idleHint?: string;
    autoplay?: boolean;
  }

  let { steps, title = studyShell.stage.title, idleHint = studyShell.stage.empty, autoplay = false }: Props = $props();

  const clock = new PlaybackClock();
  const copy = studyShell.stage;
  const scrubberId = $props.id();
  let showAll = $state(false);
  let signature = "";

  $effect(() => {
    const next = steps.map((step) => `${step.label}:${step.value}`).join("|");
    if (next === signature) return;
    signature = next;
    clock.configure(steps.length, autoplay);
    if (!autoplay && steps.length > 0) clock.playhead = 0;
  });

  onDestroy(() => clock.destroy());

  const index = $derived(clock.length === 0 ? -1 : Math.min(clock.playhead, clock.length - 1));
  const active = $derived(index >= 0 ? steps[index] : undefined);
  const lastIndex = $derived(clock.length - 1);

  function go(target: number): void {
    clock.stop();
    clock.playhead = Math.max(0, Math.min(lastIndex, target));
  }
</script>

<section class={tw.stage} aria-label={title}>
  <div class="mb-3 flex flex-wrap items-baseline justify-between gap-2">
    <h3 class="text-[15px] font-semibold text-ink">{title}</h3>
    {#if steps.length > 0}
      <button type="button" class="min-h-11 cursor-pointer text-[13px] text-accent hover:underline" aria-pressed={showAll} onclick={() => (showAll = !showAll)}>
        {showAll ? copy.showOne : copy.showAll}
      </button>
    {/if}
  </div>

  {#if steps.length === 0}
    <div class={tw.hint}>{idleHint}</div>
  {:else}
    <div class={tw.stageBar}>
      <Button label={copy.prev} disabled={index <= 0} onclick={() => go(index - 1)} />
      {#if clock.playing}
        <Button label={studyShell.playback.pause} onclick={() => clock.pause()} />
      {:else}
        <Button variant="primary" label={studyShell.playback.play} onclick={() => clock.play()} />
      {/if}
      <Button label={copy.next} disabled={index >= lastIndex} onclick={() => go(index + 1)} />
      <label for={scrubberId} class="sr-only">{copy.scrubber}</label>
      <input
        id={scrubberId}
        type="range"
        min="0"
        max={lastIndex}
        value={index}
        class="min-w-32 flex-1 border-0 bg-transparent p-0 accent-accent"
        oninput={(event) => go(Number(event.currentTarget.value))}
      />
      <span class="font-mono text-[13px] text-ink-muted">{index + 1} / {clock.length}</span>
    </div>

    {#if showAll}
      <StepList {steps} activeIndex={index} />
    {:else if active}
      <div class="{tw.step} px-4 py-3 ring-1 ring-accent/60" aria-live="polite">
        <div class={tw.stepN}>step {index + 1}</div>
        <div class={tw.stepL}>{active.label}</div>
        <div class="{tw.stepV} text-base">{active.value}</div>
        {#if active.note}<div class={tw.stepNote}>{active.note}</div>{/if}
      </div>
    {/if}
  {/if}
</section>
