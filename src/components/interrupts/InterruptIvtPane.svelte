<script lang="ts">
  import { tw } from "@lib/ui/tw";
  import Button from "@lib/ui/Button.svelte";
  import Card from "@lib/ui/Card.svelte";
  import DataTable from "@lib/ui/DataTable.svelte";
  import Grid from "@lib/ui/Grid.svelte";
  import {
    decodeIvtEntry,
    decodeIvtTable,
    intVectorAddresses,
    ivtDecodeSteps,
    parseHexBytes,
    type IvtEntry,
  } from "@domain/interrupts/ivt";
  import { ENCODER_FIXTURES, resolveEncoder } from "@domain/interrupts/encoder";
  import { encoderTableFigure, ivtDumpFigure } from "@domain/figures/figure-spec";
  import { formatHex } from "@domain/shared/numbers";
  import { segmentBase } from "@domain/shared/real-mode";
  import type { StepContract } from "@lib/contracts/presentation";
  import { interruptCopy, ivtPresets } from "@lib/registries/interrupts";
  import EncoderTruthTable from "@lib/ui/figures/EncoderTruthTable.svelte";
  import InterruptCircuitFigure from "@lib/ui/figures/InterruptCircuitFigure.svelte";
  import IvtDumpFigure from "@lib/ui/figures/IvtDumpFigure.svelte";
  import PageHeader from "@lib/ui/PageHeader.svelte";
  import PageWorkspace from "@lib/ui/PageWorkspace.svelte";
  import StepStage from "@lib/ui/visualization/StepStage.svelte";
  import VisualizationPane from "@lib/ui/visualization/VisualizationPane.svelte";
  import ModeToggle from "@lib/ui/ModeToggle.svelte";
  import Field from "@lib/ui/Field.svelte";
  import NumberField from "@lib/ui/NumberField.svelte";
  import SelectField from "@lib/ui/SelectField.svelte";
  import TextField from "@lib/ui/TextField.svelte";

  const copy = interruptCopy;
  let presetId = $state(ivtPresets[0]!.id);
  let dumpText = $state(ivtPresets[0]!.bytes.map((b) => formatHex(b, 2)).join(" "));
  let vector = $state(0);
  let intHex = $state("20");
  let encoderId = $state(ENCODER_FIXTURES[0]!.id);
  // Requests per encoder fixture, so switching fixtures keeps each one's checkboxes.
  let requestsById = $state<Record<string, boolean[]>>(
    Object.fromEntries(ENCODER_FIXTURES.map((fixture) => [fixture.id, fixture.devices.map(() => false)])),
  );
  let decodeSteps = $state<readonly StepContract[]>([]);
  let encoderSteps = $state<readonly StepContract[]>([]);
  let intSteps = $state<readonly StepContract[]>([]);
  let entries = $state<readonly IvtEntry[]>([]);
  let error = $state("");
  let memory = $state<readonly number[]>([]);
  let base = $state<"hex" | "dec">("hex");
  let rawOpen = $state(false);

  const baseOptions = (["hex", "dec"] as const).map((id) => ({ id, label: copy.base[id] }));
  const encoder = $derived.by(() => {
    const found = ENCODER_FIXTURES.find((fixture) => fixture.id === encoderId);
    if (found === undefined) throw new Error(`Unknown encoder ${encoderId}`);
    return found;
  });
  const requests = $derived.by(() => {
    const found = requestsById[encoder.id];
    if (found === undefined) throw new Error(`No requests for encoder ${encoder.id}`);
    return found;
  });
  const resolution = $derived(resolveEncoder(encoder, requests));
  const encoderTable = $derived(encoderTableFigure(encoder));
  const encoderOptions = ENCODER_FIXTURES.map((fixture) => ({ label: `${fixture.cpu} (${fixture.figureCaption} / ${fixture.tableCaption})`, value: fixture.id }));

  const selected = $derived(entries.find((item) => item.vector === vector));

  function fmt(value: number, width: number): string {
    return base === "hex" ? `${formatHex(value, width)}H` : String(value);
  }

  function byteRow(entry: IvtEntry): readonly number[] {
    return [0, 1, 2, 3].map((k) => memory[entry.slotAddress + k] ?? 0);
  }

  function segmentShifted(entry: IvtEntry): number {
    return segmentBase(entry.segment);
  }

  function loadPreset(): void {
    const preset = ivtPresets.find((item) => item.id === presetId) ?? ivtPresets[0]!;
    dumpText = preset.bytes.map((b) => formatHex(b, 2)).join(" ");
    error = "";
  }

  function runDecode(): void {
    try {
      const parsed = parseHexBytes(dumpText);
      const entry = decodeIvtEntry(parsed, vector);
      memory = parsed;
      entries = decodeIvtTable(parsed, Math.min(8, Math.floor(parsed.length / 4)));
      decodeSteps = ivtDecodeSteps(entry, parsed);
      error = "";
    } catch (err) {
      error = err instanceof Error ? err.message : "Invalid dump";
      decodeSteps = [];
    }
  }

  function runEncoder(): void {
    const result = resolution;
    encoderSteps = result.steps;
    if (result.vector !== null) {
      vector = result.vector;
      runDecode();
    }
  }

  function runInt(): void {
    const value = Number.parseInt(intHex.replace(/h$/i, ""), 16);
    if (!Number.isFinite(value)) {
      error = "Invalid INT number";
      return;
    }
    intSteps = intVectorAddresses(value).steps;
    error = "";
  }

  // Preset changes reload the dump; dump or vector edits re-decode live (separate effects so edits are not overwritten).
  $effect(() => {
    void presetId;
    loadPreset();
  });

  $effect(() => {
    void dumpText;
    void vector;
    runDecode();
  });
</script>

<PageHeader title={copy.title} subtitle={copy.subtitle}>
  {#snippet rules()}{copy.rules}{/snippet}
</PageHeader>

<PageWorkspace>
  {#snippet rail()}
    <div class={tw.railTitle}>{copy.railTitle}</div>
    <SelectField id="ivt-preset" label="Preset" bind:value={presetId} options={ivtPresets} />
    <NumberField id="ivt-vector" label={copy.vectorLabel} min="0" max="255" bind:value={vector} />
    <ModeToggle label="Number base" options={baseOptions} value={base} onselect={(id) => (base = id as "hex" | "dec")} />
    <button
      type="button"
      class="min-h-11 cursor-pointer self-start text-[13px] text-accent hover:underline"
      aria-expanded={rawOpen}
      onclick={() => (rawOpen = !rawOpen)}
    >
      {rawOpen ? copy.hideRaw : copy.editRaw}
    </button>
    {#if rawOpen}
      <Field id="ivt-dump" label="Hex bytes" {error}>
        <textarea id="ivt-dump" class="min-h-24 w-full font-mono text-xs" bind:value={dumpText}></textarea>
      </Field>
    {:else if error}
      <p class={tw.err}>{error}</p>
    {/if}
  {/snippet}

  {#snippet primary()}
    {#if memory.length > 0}
      <IvtDumpFigure figure={ivtDumpFigure(memory, `Memory from address 0000H (${ivtPresets.find((p) => p.id === presetId)?.label ?? "edited dump"})`)} />
    {/if}
    <div class={tw.railTitle}>{copy.strip}</div>
    <div class="mb-6 flex flex-col gap-1.5 font-mono text-sm">
      {#each entries as entry (entry.vector)}
        {@const selected = entry.vector === vector}
        <div class="flex min-w-0 items-center gap-3 rounded-lg border p-2 transition-colors {selected ? 'border-line-strong bg-accent-soft' : 'border-transparent'}">
          <span class="w-14 shrink-0 text-xs text-ink-muted">{fmt(entry.slotAddress, 5)}</span>
          <div class="grid min-w-0 flex-1 grid-cols-4 gap-2">
            {#each byteRow(entry) as cell, i (i)}
              <span
                class="rounded-md border px-1 py-2 text-center {i < 2
                  ? 'border-field-offset-line bg-field-offset text-field-offset-ink'
                  : 'border-field-segment-line bg-field-segment text-field-segment-ink'}"
                title={copy.byteLabels[i]}
              >
                {fmt(cell, 2)}
              </span>
            {/each}
          </div>
        </div>
      {/each}
      <div class="flex gap-4 pl-[4.75rem] text-xs text-ink-muted">
        <span class="text-field-offset-ink">■ {copy.cols.ip}</span>
        <span class="text-field-segment-ink">■ {copy.cols.cs}</span>
      </div>
    </div>

    <div class={tw.railTitle}>{copy.table}</div>
    <DataTable headers={[copy.cols.vec, copy.cols.slot, copy.cols.ip, copy.cols.cs, copy.cols.phys]}>
      {#snippet rows()}
        {#each entries as entry (entry.vector)}
          <tr
            class="{tw.tableRow} cursor-pointer hover:bg-raised-2 {entry.vector === vector ? tw.tableRowSel : ''}"
            aria-selected={entry.vector === vector}
            tabindex="0"
            onclick={() => (vector = entry.vector)}
            onkeydown={(event) => {
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                vector = entry.vector;
              }
            }}
          >
            <td class={tw.tableCell}>{fmt(entry.vector, 2)}</td>
            <td class={tw.tableCell}>{fmt(entry.slotAddress, 5)}</td>
            <td class="{tw.tableCell} text-field-offset-ink">{fmt(entry.offset, 4)}</td>
            <td class="{tw.tableCell} text-field-segment-ink">{fmt(entry.segment, 4)}</td>
            <td class="{tw.tableCell} text-field-physical-ink">{fmt(entry.physical, 5)}</td>
          </tr>
        {/each}
      {/snippet}
    </DataTable>
    <p class="mt-2 text-[13px] text-ink-muted">{copy.tableHint}</p>

    {#if selected}
      <div class="mt-5">
        <div class={tw.railTitle}>{copy.breakdown} — {copy.cols.vec} {fmt(selected.vector, 2)}</div>
        <div class="grid grid-cols-1 gap-2 font-mono text-sm study:grid-cols-3">
          <div class="rounded-md border border-field-segment-line bg-field-segment px-3 py-2 text-field-segment-ink">
            <div class="text-xs">CS × 10h</div>
            {fmt(segmentShifted(selected), 5)}
          </div>
          <div class="rounded-md border border-field-offset-line bg-field-offset px-3 py-2 text-field-offset-ink">
            <div class="text-xs">+ IP</div>
            {fmt(selected.offset, 4)}
          </div>
          <div class="rounded-md border border-field-physical-line bg-field-physical px-3 py-2 text-field-physical-ink">
            <div class="text-xs">= {copy.cols.phys}</div>
            {fmt(selected.physical, 5)}
          </div>
        </div>
      </div>
    {/if}
  {/snippet}
</PageWorkspace>

<StepStage title={copy.decodeTitle} steps={decodeSteps} autoplay={false} />

<Grid class="mt-8">
  <Card title={copy.encoderTitle}>
    <SelectField id="enc-preset" label="Encoder" bind:value={encoderId} options={encoderOptions} />
    <InterruptCircuitFigure {encoder} />
    <EncoderTruthTable figure={encoderTable} activeRow={resolution.rowIndex} />
    <p class="mb-2 font-mono text-xs text-ink">Winner: {resolution.winnerText}</p>
    <div class="mb-2 flex flex-wrap gap-2">
      {#each encoder.devices as label, index (label)}
        <label class="flex items-center gap-2 rounded-md border border-line px-2 py-1 text-xs">
          <input
            type="checkbox"
            checked={requests[index]}
            onchange={(event) => {
              const checked = event.currentTarget.checked;
              requestsById = { ...requestsById, [encoder.id]: requests.map((value, i) => (i === index ? checked : value)) };
            }}
          />
          {label}
        </label>
      {/each}
    </div>
    <Button variant="primary" label={copy.runEncoder} onclick={runEncoder} />
    <VisualizationPane framed={false} title="Encoder visualization" steps={encoderSteps} />
  </Card>

  <Card title={copy.intTitle}>
    <TextField id="int-n" label={copy.intLabel} bind:value={intHex} />
    <Button variant="primary" label={copy.runInt} onclick={runInt} />
    <VisualizationPane framed={false} title="INT slot visualization" steps={intSteps} />
  </Card>
</Grid>
