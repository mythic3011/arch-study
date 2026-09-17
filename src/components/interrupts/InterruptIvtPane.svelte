<script lang="ts">
  import { tw } from "@lib/ui/tw";
  import {
    decodeIvtEntry,
    decodeIvtTable,
    intVectorAddresses,
    ivtDecodeSteps,
    parseHexBytes,
    resolvePriority,
    type IvtEntry,
  } from "@domain/interrupts/ivt";
  import { formatHex } from "@domain/shared/numbers";
  import type { StepContract } from "@lib/contracts/presentation";
  import { encoderTest2a, encoderTut3, interruptCopy, ivtPresets } from "@lib/registries/interrupts";
  import VisualizationPane from "@lib/ui/visualization/VisualizationPane.svelte";
  import Field from "@lib/ui/Field.svelte";

  const copy = interruptCopy;
  let presetId = $state(ivtPresets[0]!.id);
  let dumpText = $state(ivtPresets[0]!.bytes.map((b) => formatHex(b, 2)).join(" "));
  let vector = $state(0);
  let intHex = $state("20");
  let encoderId = $state<"test2a" | "tut3">("test2a");
  let requests = $state<boolean[]>([false, false, true]);
  let decodeSteps = $state<readonly StepContract[]>([]);
  let encoderSteps = $state<readonly StepContract[]>([]);
  let intSteps = $state<readonly StepContract[]>([]);
  let entries = $state<readonly IvtEntry[]>([]);
  let error = $state("");

  const encoder = $derived(encoderId === "test2a" ? encoderTest2a : encoderTut3);

  function loadPreset(): void {
    const preset = ivtPresets.find((item) => item.id === presetId) ?? ivtPresets[0]!;
    dumpText = preset.bytes.map((b) => formatHex(b, 2)).join(" ");
    error = "";
  }

  function runDecode(): void {
    try {
      const memory = parseHexBytes(dumpText);
      const entry = decodeIvtEntry(memory, vector);
      entries = decodeIvtTable(memory, Math.min(8, Math.floor(memory.length / 4)));
      decodeSteps = ivtDecodeSteps(entry, memory);
      error = "";
    } catch (err) {
      error = err instanceof Error ? err.message : "Invalid dump";
      decodeSteps = [];
    }
  }

  function runEncoder(): void {
    const result = resolvePriority(encoder, requests);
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

  $effect(() => {
    loadPreset();
    runDecode();
  });
</script>

<div class="{tw.card} mb-4">
  <div class={tw.cardTitle}>{copy.title}</div>
  <div class={tw.hint}>{copy.intro}</div>
</div>

<div class={tw.grid2}>
  <div class={tw.card}>
    <div class={tw.cardTitle}>{copy.memoryTitle}</div>
    <Field id="ivt-preset" label="Preset">
      <select id="ivt-preset" bind:value={presetId} onchange={loadPreset}>
        {#each ivtPresets as preset (preset.id)}
          <option value={preset.id}>{preset.label}</option>
        {/each}
      </select>
    </Field>
    <Field id="ivt-dump" label="Hex bytes" {error}>
      <textarea id="ivt-dump" class="min-h-24 w-full font-mono text-xs" bind:value={dumpText}></textarea>
    </Field>
    <Field id="ivt-vector" label={copy.vectorLabel}>
      <input id="ivt-vector" type="number" min="0" max="255" bind:value={vector} />
    </Field>
    <div class={tw.btnRow}>
      <button type="button" class="{tw.btn} {tw.btnPrimary}" onclick={runDecode}>{copy.runDecode}</button>
    </div>
  </div>

  <div class={tw.card}>
    <div class={tw.cardTitle}>{copy.tableTitle}</div>
    <div class={tw.scrollX}>
      <table class={tw.tableData}>
        <thead>
          <tr>
            <th class={tw.tableHead}>Vec</th>
            <th class={tw.tableHead}>Slot</th>
            <th class={tw.tableHead}>Off:Seg</th>
            <th class={tw.tableHead}>Phys</th>
          </tr>
        </thead>
        <tbody>
          {#each entries as entry (entry.vector)}
            <tr class={entry.vector === vector ? "bg-accent/10" : ""}>
              <td class={tw.tableCell}>{formatHex(entry.vector, 2)}</td>
              <td class={tw.tableCell}>{formatHex(entry.slotAddress, 5)}</td>
              <td class={tw.tableCell}>{formatHex(entry.offset, 4)}:{formatHex(entry.segment, 4)}</td>
              <td class={tw.tableCell}>{formatHex(entry.physical, 5)}</td>
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
  </div>
</div>

<VisualizationPane
  class="mt-4"
  title={copy.decodeTitle}
  steps={decodeSteps}
  autoplay={true}
/>

<div class="mt-4 {tw.grid2}">
  <div class={tw.card}>
    <div class={tw.cardTitle}>{copy.encoderTitle}</div>
    <Field id="enc-preset" label="Encoder">
      <select id="enc-preset" bind:value={encoderId}>
        <option value="test2a">Test 2A</option>
        <option value="tut3">Tut04 3-device</option>
      </select>
    </Field>
    <div class="mb-2 flex flex-wrap gap-2">
      {#each encoder.deviceLabels as label, index (label)}
        <label class="flex items-center gap-2 rounded-md border border-line px-2 py-1 text-xs">
          <input
            type="checkbox"
            checked={requests[index]}
            onchange={(event) => {
              requests = requests.map((value, i) => (i === index ? event.currentTarget.checked : value));
            }}
          />
          {label}
        </label>
      {/each}
    </div>
    <button type="button" class="{tw.btn} {tw.btnPrimary}" onclick={runEncoder}>{copy.runEncoder}</button>
    <VisualizationPane framed={false} title="Encoder visualization" steps={encoderSteps} />
  </div>

  <div class={tw.card}>
    <div class={tw.cardTitle}>{copy.intTitle}</div>
    <Field id="int-n" label={copy.intLabel}>
      <input id="int-n" bind:value={intHex} />
    </Field>
    <button type="button" class="{tw.btn} {tw.btnPrimary}" onclick={runInt}>{copy.runInt}</button>
    <VisualizationPane framed={false} title="INT slot visualization" steps={intSteps} />
  </div>
</div>
