<script lang="ts">
  import type { StepContract } from "@lib/contracts/presentation";

  interface Props {
    steps: readonly StepContract[];
  }

  let { steps }: Props = $props();

  const toneClass: Record<string, string> = {
    acc: "text-bit-0-ink",
    ok: "text-ok-ink",
    warn: "text-warn-ink",
    bad: "text-bad-ink",
  };
</script>

<div class="mt-3 flex flex-col gap-1.5">
  {#each steps as step, index (step.label)}
    <div
      class="motion-step step done rounded-r-md border-l-2 border-ok-strong bg-raised py-1.5 pr-3 pl-2.5 break-words"
      style={`--motion-delay: ${Math.min(index, 6) * 42}ms`}
    >
      <div class="text-[10px] uppercase tracking-[0.04em] text-ink-dim">step {index + 1}</div>
      <div class="mt-px text-[11px] text-ink-muted">{step.label}</div>
      <div class="mt-0.5 font-mono text-[13px] font-semibold [overflow-wrap:anywhere] {toneClass[step.tone ?? ''] ?? 'text-ink'}">
        {step.value}
      </div>
      {#if step.note}
        <div class="mt-0.5 font-mono text-[11px] text-ink-dim [overflow-wrap:anywhere]">{step.note}</div>
      {/if}
    </div>
  {/each}
</div>
