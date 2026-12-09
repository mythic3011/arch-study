<script lang="ts">
  import {
    eraseSegmentAt,
    paintSegment,
    snapTick,
  } from "@domain/assessment/timing-drawing";
  import type { BoardTool } from "./drawing-types";
  import type { StateSegment, StateSegmentType } from "@domain/scheduling/state-simulator";
  import { TICKS_PER_UNIT, formatTicks } from "@domain/scheduling/ticks";

  interface Props {
    rows: readonly string[];
    /** Board length in whole units. */
    maxTime: number;
    tool: BoardTool;
    segments: StateSegment[];
    disabled?: boolean;
    /** Segments the student missed, drawn as dashed outlines (review mode). */
    missing?: readonly StateSegment[];
    /** Student segments that are not in the answer (review mode). */
    wrong?: readonly StateSegment[];
  }

  let { rows, maxTime, tool, segments = $bindable(), disabled = false, missing = [], wrong = [] }: Props = $props();

  const LABEL_W = 56;
  const UNIT_W = 52;
  const ROW_H = 30;
  const ROW_PITCH = 44;
  const TOP = 26;

  const width = $derived(LABEL_W + maxTime * UNIT_W + 12);
  const height = $derived(TOP + rows.length * ROW_PITCH + 6);

  let svgEl = $state<SVGSVGElement | null>(null);
  let drag = $state<{ row: string; from: number; to: number } | null>(null);

  const xOf = (tick: number): number => LABEL_W + (tick / TICKS_PER_UNIT) * UNIT_W;
  const yOf = (rowIndex: number): number => TOP + rowIndex * ROW_PITCH;

  function rawTickAt(event: PointerEvent): number {
    if (svgEl === null) throw new Error("Timeline board is not mounted");
    const box = svgEl.getBoundingClientRect();
    const x = ((event.clientX - box.left) / box.width) * width;
    return ((x - LABEL_W) / UNIT_W) * TICKS_PER_UNIT;
  }

  function tickAt(event: PointerEvent): number {
    return Math.min(maxTime * TICKS_PER_UNIT, Math.max(0, snapTick(rawTickAt(event))));
  }

  function onDown(event: PointerEvent, row: string): void {
    if (disabled) return;
    if (tool === "erase") {
      segments = eraseSegmentAt(segments, row, rawTickAt(event));
      return;
    }
    (event.currentTarget as Element).setPointerCapture(event.pointerId);
    const tick = tickAt(event);
    drag = { row, from: tick, to: tick };
  }

  function onMove(event: PointerEvent): void {
    if (drag === null) return;
    drag = { ...drag, to: tickAt(event) };
  }

  function onUp(): void {
    if (drag === null) return;
    const { row, from, to } = drag;
    drag = null;
    if (tool === "erase" || from === to) return;
    segments = paintSegment(segments, { row, type: tool, start: from, end: to });
  }

  const fillOf = (type: StateSegmentType): string =>
    type === "run" ? "var(--color-diagram-run-fill)" : type === "syscall" ? "url(#hatch-syscall)" : "url(#hatch-event)";
  const strokeOf = (type: StateSegmentType): string =>
    type === "run" ? "var(--color-diagram-run-line)" : type === "syscall" ? "var(--color-diagram-syscall)" : "var(--color-diagram-event)";

  const ticks = $derived(Array.from({ length: maxTime + 1 }, (_, i) => i));
  const preview = $derived(
    drag === null || tool === "erase" || drag.from === drag.to
      ? null
      : { row: drag.row, type: tool, start: Math.min(drag.from, drag.to), end: Math.max(drag.from, drag.to) },
  );
</script>

<div class="overflow-x-auto">
  <svg
    bind:this={svgEl}
    viewBox="0 0 {width} {height}"
    {width}
    {height}
    class="max-w-none touch-none select-none"
    role="img"
    aria-label="Timing diagram drawing board"
  >
    <defs>
      <pattern id="hatch-syscall" width="8" height="8" patternUnits="userSpaceOnUse">
        <rect width="8" height="8" fill="var(--color-canvas)" />
        <path d="M0 0L8 8M8 0L0 8" stroke="var(--color-diagram-syscall)" stroke-width="1.2" />
      </pattern>
      <pattern id="hatch-event" width="8" height="8" patternUnits="userSpaceOnUse">
        <rect width="8" height="8" fill="var(--color-canvas)" />
        <path d="M-2 2L2 -2M0 8L8 0M6 10L10 6" stroke="var(--color-diagram-event)" stroke-width="1.2" />
      </pattern>
    </defs>

    {#each ticks as t (t)}
      <line x1={xOf(t * TICKS_PER_UNIT)} x2={xOf(t * TICKS_PER_UNIT)} y1={TOP - 6} y2={height - 4} stroke="var(--color-diagram-grid-major)" stroke-dasharray="3 4" />
      <text x={xOf(t * TICKS_PER_UNIT)} y={TOP - 10} text-anchor="middle" font-size="11" fill="var(--color-ink-dim)">{t}</text>
    {/each}

    {#each rows as row, index (row)}
      <text x={LABEL_W - 8} y={yOf(index) + ROW_H / 2 + 4} text-anchor="end" font-size="12" font-family="monospace" fill="var(--color-ink)">{row}</text>
      <line x1={LABEL_W} x2={width - 12} y1={yOf(index) + ROW_H} y2={yOf(index) + ROW_H} stroke="var(--color-line)" opacity="0.5" />
      <!-- svelte-ignore a11y_no_static_element_interactions -->
      <rect
        x={LABEL_W}
        y={yOf(index) - 4}
        width={maxTime * UNIT_W}
        height={ROW_H + 8}
        fill="transparent"
        class={disabled ? "" : tool === "erase" ? "cursor-pointer" : "cursor-crosshair"}
        onpointerdown={(event) => onDown(event, row)}
        onpointermove={onMove}
        onpointerup={onUp}
        onpointercancel={onUp}
      />
    {/each}

    {#each segments as segment (`${segment.row}|${segment.type}|${segment.start}|${segment.end}`)}
      {@const index = rows.indexOf(segment.row)}
      {#if index >= 0}
        <rect
          x={xOf(segment.start)}
          y={yOf(index)}
          width={xOf(segment.end) - xOf(segment.start)}
          height={ROW_H}
          fill={fillOf(segment.type)}
          stroke={strokeOf(segment.type)}
          stroke-width="1.5"
          pointer-events="none"
        />
        <text x={xOf(segment.start)} y={yOf(index) - 2} text-anchor="middle" font-size="9" fill="var(--color-ink-muted)" pointer-events="none">{formatTicks(segment.start)}</text>
        <text x={xOf(segment.end)} y={yOf(index) - 2} text-anchor="middle" font-size="9" fill="var(--color-ink-muted)" pointer-events="none">{formatTicks(segment.end)}</text>
      {/if}
    {/each}

    {#each missing as segment (`m|${segment.row}|${segment.type}|${segment.start}|${segment.end}`)}
      {@const index = rows.indexOf(segment.row)}
      {#if index >= 0}
        <rect x={xOf(segment.start)} y={yOf(index)} width={xOf(segment.end) - xOf(segment.start)} height={ROW_H} fill="none" stroke="var(--color-warn-strong)" stroke-width="2" stroke-dasharray="5 3" pointer-events="none" />
      {/if}
    {/each}

    {#each wrong as segment (`w|${segment.row}|${segment.type}|${segment.start}|${segment.end}`)}
      {@const index = rows.indexOf(segment.row)}
      {#if index >= 0}
        <rect x={xOf(segment.start)} y={yOf(index)} width={xOf(segment.end) - xOf(segment.start)} height={ROW_H} fill="none" stroke="var(--color-bad-strong)" stroke-width="2.5" pointer-events="none" />
      {/if}
    {/each}

    {#if preview !== null}
      {@const index = rows.indexOf(preview.row)}
      <rect x={xOf(preview.start)} y={yOf(index)} width={xOf(preview.end) - xOf(preview.start)} height={ROW_H} fill={fillOf(preview.type)} stroke={strokeOf(preview.type)} opacity="0.65" pointer-events="none" />
      <text x={(xOf(preview.start) + xOf(preview.end)) / 2} y={yOf(index) + ROW_H / 2 + 4} text-anchor="middle" font-size="11" fill="var(--color-accent)" pointer-events="none">{formatTicks(preview.start)}–{formatTicks(preview.end)}</text>
    {/if}
  </svg>
</div>
