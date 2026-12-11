<script lang="ts">
  import type { EncoderDefinition } from "@domain/interrupts/encoder";
  import { gatePath, interruptCircuitLayout } from "./interrupt-circuit";

  interface Props {
    encoder: EncoderDefinition;
  }

  let { encoder }: Props = $props();
  const layout = $derived(interruptCircuitLayout(encoder));
  const markerId = $derived(`circuit-arrow-${encoder.id}`);
  const BOX_FILL: Record<string, string> = {
    interrupt: "var(--color-raised)",
    mask: "var(--color-raised-2)",
    encoder: "var(--color-surface)",
    vector: "var(--color-raised)",
    cpu: "var(--color-surface)",
  };
  const TEXT_SIZE: Record<string, number> = { title: 12, label: 11, pin: 12, caption: 13, cell: 12 };
</script>

<figure class="mb-3 overflow-x-auto" data-figure="interrupt-circuit" data-encoder={encoder.id}>
  <svg viewBox="0 0 {layout.width} {layout.height}" width={layout.width} height={layout.height} class="max-w-none" role="img" aria-label="{encoder.figureCaption}: {encoder.cpu} interrupt circuit">
    <defs>
      <marker id={markerId} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
        <path d="M0 0L10 5L0 10z" fill="var(--color-ink)" />
      </marker>
    </defs>
    {#each layout.wires as wire, i (i)}
      <polyline points={wire.points.map(([x, y]) => `${x},${y}`).join(" ")} fill="none" stroke="var(--color-ink-muted)" stroke-width="1.5" marker-end={wire.arrow ? `url(#${markerId})` : undefined} />
    {/each}
    {#each layout.gates as gate, i (i)}
      <path d={gatePath(gate)} fill="var(--color-surface)" stroke="var(--color-ink)" stroke-width="1.5" data-gate="and" />
    {/each}
    {#each layout.boxes as box, i (i)}
      <rect x={box.x} y={box.y} width={box.w} height={box.h} fill={BOX_FILL[box.role]} stroke="var(--color-line-strong)" stroke-width="1.5" data-role={box.role} />
      {#if box.text !== undefined}
        <text x={box.x + box.w / 2} y={box.y + box.h / 2 + 4} text-anchor="middle" font-size="12" font-family="monospace" fill="var(--color-ink)" data-cell={box.role}>{box.text}</text>
      {/if}
    {/each}
    {#each layout.texts as label, i (i)}
      <text x={label.x} y={label.y} text-anchor={label.anchor} font-size={TEXT_SIZE[label.role]} font-family={label.role === "pin" ? "monospace" : "inherit"} font-weight={label.role === "caption" || label.role === "title" ? 600 : 400} fill={label.role === "label" ? "var(--color-ink-muted)" : "var(--color-ink)"} data-text={label.role}>{label.text}</text>
    {/each}
  </svg>
</figure>
