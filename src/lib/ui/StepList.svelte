<script lang="ts">
  import type { StepContract } from "@lib/contracts/presentation";
  import { tw } from "@lib/ui/tw";
  import { prefersReducedMotion } from "@lib/ui/motion";

  interface Props {
    steps: readonly StepContract[];
    activeIndex?: number;
    /** Keep every step mounted and mute future ones so playback does not grow layout. */
    lockHeight?: boolean;
  }

  let { steps, activeIndex = -1, lockHeight = false }: Props = $props();

  const valueTone: Record<string, string> = {
    accent: "text-accent",
    ok: "text-ok-ink",
    warn: "text-warn-ink",
    bad: "text-bad-ink",
    neutral: "text-ink",
  };

  const borderTone: Record<string, string> = {
    accent: tw.stepAccent,
    ok: tw.stepOk,
    warn: tw.stepWarn,
    bad: tw.stepBad,
  };

  let scroller = $state<HTMLDivElement | null>(null);
  const rowEls: Array<HTMLDivElement | null> = [];

  $effect(() => {
    const index = activeIndex;
    const node = index >= 0 ? rowEls[index] : null;
    const root = scroller;
    if (!node || !root) return;
    // Scroll only inside the steps panel — never the study main pane —
    // so the emulator / memory view stays put while play advances.
    const nodeTop = node.offsetTop - root.offsetTop;
    const nodeBottom = nodeTop + node.offsetHeight;
    const viewTop = root.scrollTop;
    const viewBottom = viewTop + root.clientHeight;
    let nextTop = viewTop;
    if (nodeTop < viewTop) nextTop = nodeTop;
    else if (nodeBottom > viewBottom) nextTop = nodeBottom - root.clientHeight;
    if (nextTop === viewTop) return;
    root.scrollTo({ top: nextTop, behavior: prefersReducedMotion() ? "auto" : "smooth" });
  });
</script>

<div
  bind:this={scroller}
  class="{tw.steps} {lockHeight ? 'max-h-[min(22rem,42vh)] overflow-y-auto overscroll-contain pr-0.5' : ''}"
>
  {#each steps as step, index (`${index}-${step.label}`)}
    {@const future = lockHeight && activeIndex >= 0 && index > activeIndex}
    {@const active = index === activeIndex}
    <div
      bind:this={rowEls[index]}
      class="{tw.step} {borderTone[step.tone ?? ''] ?? ''} {lockHeight ? '' : 'animate-step-in motion-reduce:animate-none'} {active ? 'ring-1 ring-accent/60 bg-raised-2' : ''} {future ? 'opacity-40' : ''}"
      style={lockHeight ? undefined : `animation-delay: ${activeIndex >= 0 ? 0 : Math.min(index, 6) * 42}ms`}
      aria-current={active ? "step" : undefined}
    >
      <div class={tw.stepN}>step {index + 1}</div>
      <div class={tw.stepL}>{step.label}</div>
      <div class="{tw.stepV} {future ? 'text-ink-dim' : valueTone[step.tone ?? ''] ?? 'text-ink'}">{future ? "…" : step.value}</div>
      {#if step.note && !future}
        <div class={tw.stepNote}>{step.note}</div>
      {/if}
    </div>
  {/each}
</div>
