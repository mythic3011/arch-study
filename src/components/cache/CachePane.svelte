<script lang="ts">
  import { tw } from "@lib/ui/tw";

  import {
    CacheAddressSpecification,
    DirectMappedCacheSimulation,
    type AddressFormatResult,
    type CacheSimulationResult,
  } from "@domain/cache/cache-service";
  import {
    CACHE_DEFAULTS,
    CACHE_LIMITS,
    CACHE_TEXT,
    cacheAction,
    cacheFormatSteps,
    cacheSlotHeader,
    formatCacheNanoseconds,
    formatCachePercent,
  } from "@lib/registries/cache";
  import VisualizationPane from "@lib/ui/visualization/VisualizationPane.svelte";
  import Field from "@lib/ui/Field.svelte";
  import Metric from "@lib/ui/Metric.svelte";
  import PlaybackBar from "@lib/ui/visualization/PlaybackBar.svelte";
  import { PlaybackClock } from "@lib/ui/playback.svelte";
  import { onDestroy } from "svelte";
  import { cacheParameters, cacheTrace, parseWith } from "@lib/validation";

  const specification = new CacheAddressSpecification();
  const simulation = new DirectMappedCacheSimulation();
  const accessClock = new PlaybackClock();

  let addressBits = $state(CACHE_DEFAULTS.addressBits);
  let cacheBlocks = $state(CACHE_DEFAULTS.cacheBlocks);
  let blockSize = $state(CACHE_DEFAULTS.blockSize);
  let hitTime = $state(CACHE_DEFAULTS.hitTime);
  let missTime = $state(CACHE_DEFAULTS.missTime);
  let trace = $state(CACHE_DEFAULTS.trace);
  let formatResult = $state<AddressFormatResult | null>(null);
  let simulationResult = $state<CacheSimulationResult | null | undefined>(undefined);
  let parameterError = $state("");
  let traceError = $state("");

  function parsedParameters() {
    return parseWith(cacheParameters, { addressBits, cacheBlocks, blockSize, hitTime, missTime });
  }

  function calculateFormat(): void {
    const parsed = parsedParameters();
    if (!parsed.ok) {
      parameterError = parsed.error;
      formatResult = null;
      return;
    }
    parameterError = "";
    formatResult = specification.evaluate(parsed.value);
  }

  function simulateTrace(): void {
    const parsed = parsedParameters();
    if (!parsed.ok) {
      parameterError = parsed.error;
      simulationResult = undefined;
      return;
    }
    parameterError = "";
    const blocks = parseWith(cacheTrace, trace);
    if (!blocks.ok) {
      traceError = blocks.error;
      simulationResult = undefined;
      return;
    }
    traceError = "";
    const next = simulation.run(blocks.value, parsed.value);
    simulationResult = next;
    accessClock.configure(next ? next.accesses.length : 0);
  }

  onDestroy(() => accessClock.destroy());

  const parameters = $derived(parsedParameters());
  const steps = $derived(formatResult?.valid ? cacheFormatSteps(formatResult.format) : []);
  const cacheBlockCount = $derived(parameters.ok ? parameters.value.cacheBlocks : CACHE_DEFAULTS.cacheBlocks);
</script>

<div>
  <div class={tw.grid2}>
    <div class={tw.card}>
      <div class={tw.cardTitle}>{CACHE_TEXT.parameterTitle}</div>
      <div class={tw.row2}>
        <Field id="cache-address-bits" label={CACHE_TEXT.addressBitsLabel}>
          <input id="cache-address-bits" type="number" bind:value={addressBits} min={CACHE_LIMITS.addressBits.min} max={CACHE_LIMITS.addressBits.max}>
        </Field>
        <Field id="cache-blocks" label={CACHE_TEXT.cacheBlocksLabel}>
          <input id="cache-blocks" type="number" bind:value={cacheBlocks} min={CACHE_LIMITS.cacheBlocks.min}>
        </Field>
      </div>
      <div class={tw.row2}>
        <Field id="cache-block-size" label={CACHE_TEXT.blockSizeLabel}>
          <input id="cache-block-size" type="number" bind:value={blockSize} min={CACHE_LIMITS.blockSize.min}>
        </Field>
        <Field id="cache-hit-time" label={CACHE_TEXT.hitTimeLabel}>
          <input id="cache-hit-time" type="number" bind:value={hitTime}>
        </Field>
      </div>
      <Field id="cache-miss-time" label={CACHE_TEXT.missTimeLabel} error={parameterError}>
        <input id="cache-miss-time" type="number" bind:value={missTime}>
      </Field>
      <div class={tw.btnRow}><button class="{tw.btn} {tw.btnPrimary}" onclick={calculateFormat}>{CACHE_TEXT.calculateButton}</button></div>
    </div>
    <div class={tw.card}>
      <div class={tw.cardTitle}>{CACHE_TEXT.formatTitle}</div>
      <div class={tw.steps}>
        {#if formatResult && !formatResult.valid}
          <div class={tw.err}>{CACHE_TEXT.powerOfTwoError}</div>
        {:else}
          <VisualizationPane framed={false} title="" {steps} autoplay={true} />
        {/if}
      </div>
    </div>
  </div>

  <div class={tw.card}>
    <div class={tw.cardTitle}>{CACHE_TEXT.traceTitle}</div>
    <Field id="cache-trace" label={CACHE_TEXT.traceLabel} error={traceError}>
      <input id="cache-trace" bind:value={trace} placeholder={CACHE_DEFAULTS.trace}>
    </Field>
    <div class={tw.btnRow}><button class="{tw.btn} {tw.btnPrimary}" onclick={simulateTrace}>{CACHE_TEXT.simulateButton}</button></div>
  </div>

  <div class={tw.card}>
    <div class={tw.cardTitle}>{CACHE_TEXT.resultTitle}</div>
    {#if simulationResult === null}
      <div class={tw.err}>{CACHE_TEXT.emptyTraceError}</div>
    {:else if simulationResult}
      <PlaybackBar clock={accessClock} />
      <div class={tw.scrollX}>
        <table class={tw.tableData}>
          <thead><tr>
            <th class={tw.tableHead}>{CACHE_TEXT.tableHeaders[0]}</th><th class={tw.tableHead}>{CACHE_TEXT.tableHeaders[1]}</th>
            <th class={tw.tableHead}>{cacheSlotHeader(cacheBlockCount)}</th><th class={tw.tableHead}>{CACHE_TEXT.tableHeaders[3]}</th>
            <th class={tw.tableHead}>{CACHE_TEXT.tableHeaders[4]}</th><th class={tw.tableHead}>{CACHE_TEXT.tableHeaders[5]}</th>
          </tr></thead>
          <tbody>
            {#each simulationResult.accesses as access, index (`${index}-${access.access}`)}
              <tr>
                <td class={tw.tableCell}>{access.access}</td><td class={tw.tableCell}>{access.block}</td><td class={tw.tableCell}>{access.slot}</td><td class={tw.tableCell}>{access.tag}</td>
                <td class="{tw.tableCell} {access.hit ? 'bg-ok text-ok-ink' : 'bg-warn text-warn-ink'}">{access.hit ? CACHE_TEXT.hit : CACHE_TEXT.miss}</td>
                <td class="{tw.tableCell} text-[11px] text-ink-dim">{cacheAction(access)}</td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
      <div class={tw.summaryGrid}>
        <Metric label={CACHE_TEXT.metrics.total} value={simulationResult.total} />
        <Metric label={CACHE_TEXT.metrics.hits} value={simulationResult.hits} tone="ok" />
        <Metric label={CACHE_TEXT.metrics.misses} value={simulationResult.misses} tone="warn" />
        <Metric label={CACHE_TEXT.metrics.hitRate} value={formatCachePercent(simulationResult.hitRate)} />
        <Metric label={CACHE_TEXT.metrics.loadThrough} value={formatCacheNanoseconds(simulationResult.loadThroughEat)} />
        <Metric label={CACHE_TEXT.metrics.noLoadThrough} value={formatCacheNanoseconds(simulationResult.noLoadThroughEat)} />
      </div>
    {/if}
  </div>
</div>
