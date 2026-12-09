<script lang="ts">
  import { toggleEdge, type RagEdge, type RagResource } from "@domain/assessment/rag-question";

  interface Props {
    processes: readonly string[];
    resources: readonly RagResource[];
    edges: RagEdge[];
    disabled?: boolean;
    missing?: readonly RagEdge[];
    wrong?: readonly RagEdge[];
  }

  let { processes, resources, edges = $bindable(), disabled = false, missing = [], wrong = [] }: Props = $props();

  const GAP = 120;
  const PAD = 60;
  const P_Y = 50;
  const R_Y = 190;
  const P_R = 24;
  const R_W = 56;
  const R_H = 40;

  const cols = $derived(Math.max(processes.length, resources.length));
  const width = $derived(PAD * 2 + (cols - 1) * GAP);
  const height = 250;

  const offset = (count: number): number => (width - (count - 1) * GAP) / 2;
  const nodePos = $derived.by(() => {
    const map = new Map<string, { x: number; y: number; kind: "p" | "r" }>();
    processes.forEach((id, i) => map.set(id, { x: offset(processes.length) + i * GAP, y: P_Y, kind: "p" }));
    resources.forEach((r, i) => map.set(r.id, { x: offset(resources.length) + i * GAP, y: R_Y, kind: "r" }));
    return map;
  });

  let svgEl = $state<SVGSVGElement | null>(null);
  let drag = $state<{ from: string; x: number; y: number } | null>(null);

  function point(event: PointerEvent): { x: number; y: number } {
    if (svgEl === null) throw new Error("Graph board is not mounted");
    const box = svgEl.getBoundingClientRect();
    return { x: ((event.clientX - box.left) / box.width) * width, y: ((event.clientY - box.top) / box.height) * height };
  }

  function nodeAt(event: PointerEvent): string | null {
    const target = document.elementFromPoint(event.clientX, event.clientY)?.closest("[data-node]");
    return target?.getAttribute("data-node") ?? null;
  }

  function onDown(event: PointerEvent, id: string): void {
    if (disabled) return;
    (event.currentTarget as Element).setPointerCapture(event.pointerId);
    drag = { from: id, ...point(event) };
  }
  function onMove(event: PointerEvent): void {
    if (drag === null) return;
    drag = { ...drag, ...point(event) };
  }
  function onUp(event: PointerEvent): void {
    if (drag === null) return;
    const from = drag.from;
    drag = null;
    const to = nodeAt(event);
    if (to === null || to === from) return;
    if (nodePos.get(from)?.kind === nodePos.get(to)?.kind) return;
    edges = toggleEdge(edges, { from, to });
  }

  function line(edge: RagEdge): { x1: number; y1: number; x2: number; y2: number } | null {
    const a = nodePos.get(edge.from);
    const b = nodePos.get(edge.to);
    if (a === undefined || b === undefined) return null;
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len = Math.hypot(dx, dy) || 1;
    const trim = (kind: "p" | "r"): number => (kind === "p" ? P_R + 2 : Math.abs(dy / len) > 0.5 ? R_H / 2 + 2 : R_W / 2 + 2);
    return {
      x1: a.x + (dx / len) * trim(a.kind),
      y1: a.y + (dy / len) * trim(a.kind),
      x2: b.x - (dx / len) * (trim(b.kind) + 4),
      y2: b.y - (dy / len) * (trim(b.kind) + 4),
    };
  }

  const keyOf = (e: RagEdge): string => `${e.from}>${e.to}`;
</script>

<div class="overflow-x-auto">
  <svg bind:this={svgEl} viewBox="0 0 {width} {height}" {width} {height} class="max-w-none touch-none select-none" role="img" aria-label="Resource allocation graph board">
    <defs>
      {#each [["ok", "var(--color-ink)"], ["miss", "var(--color-warn-strong)"], ["bad", "var(--color-bad-strong)"]] as [name, color] (name)}
        <marker id="arrow-{name}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M0 0L10 5L0 10z" fill={color} />
        </marker>
      {/each}
    </defs>

    {#each edges as edge (keyOf(edge))}
      {@const l = line(edge)}
      {#if l !== null}
        {@const isWrong = wrong.some((w) => keyOf(w) === keyOf(edge))}
        <line {...l} stroke={isWrong ? "var(--color-bad-strong)" : "var(--color-ink)"} stroke-width="2" marker-end="url(#arrow-{isWrong ? 'bad' : 'ok'})" />
      {/if}
    {/each}
    {#each missing as edge (keyOf(edge))}
      {@const l = line(edge)}
      {#if l !== null}
        <line {...l} stroke="var(--color-warn-strong)" stroke-width="2" stroke-dasharray="5 3" marker-end="url(#arrow-miss)" />
      {/if}
    {/each}
    {#if drag !== null}
      {@const a = nodePos.get(drag.from)}
      {#if a !== undefined}
        <line x1={a.x} y1={a.y} x2={drag.x} y2={drag.y} stroke="var(--color-accent)" stroke-width="2" stroke-dasharray="4 3" pointer-events="none" />
      {/if}
    {/if}

    {#each processes as id (id)}
      {@const n = nodePos.get(id)}
      {#if n !== undefined}
        <!-- svelte-ignore a11y_no_static_element_interactions -->
        <g data-node={id} class={disabled ? "" : "cursor-crosshair"} onpointerdown={(e) => onDown(e, id)} onpointermove={onMove} onpointerup={onUp} onpointercancel={() => (drag = null)}>
          <circle cx={n.x} cy={n.y} r={P_R} fill="var(--color-raised)" stroke="var(--color-accent)" stroke-width="2" />
          <text x={n.x} y={n.y + 4} text-anchor="middle" font-size="13" font-family="monospace" fill="var(--color-ink)" pointer-events="none">{id}</text>
        </g>
      {/if}
    {/each}
    {#each resources as res (res.id)}
      {@const n = nodePos.get(res.id)}
      {#if n !== undefined}
        <!-- svelte-ignore a11y_no_static_element_interactions -->
        <g data-node={res.id} class={disabled ? "" : "cursor-crosshair"} onpointerdown={(e) => onDown(e, res.id)} onpointermove={onMove} onpointerup={onUp} onpointercancel={() => (drag = null)}>
          <rect x={n.x - R_W / 2} y={n.y - R_H / 2} width={R_W} height={R_H} rx="4" fill="var(--color-raised)" stroke="var(--color-secondary)" stroke-width="2" />
          <text x={n.x} y={n.y - 4} text-anchor="middle" font-size="12" font-family="monospace" fill="var(--color-ink)" pointer-events="none">{res.id}</text>
          {#each Array.from({ length: res.instances }, (_, i) => i) as i (i)}
            <circle cx={n.x + (i - (res.instances - 1) / 2) * 12} cy={n.y + 11} r="3.5" fill="var(--color-secondary)" pointer-events="none" />
          {/each}
        </g>
      {/if}
    {/each}
  </svg>
</div>
