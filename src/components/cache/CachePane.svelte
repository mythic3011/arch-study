<script lang="ts">
  import { tw } from "@lib/ui/tw";
  import Button from "@lib/ui/Button.svelte";
  import ButtonRow from "@lib/ui/ButtonRow.svelte";
  import Card from "@lib/ui/Card.svelte";
  import DataTable from "@lib/ui/DataTable.svelte";
  import ErrorText from "@lib/ui/ErrorText.svelte";
  import Grid from "@lib/ui/Grid.svelte";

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
    cacheSetHeader,
    formatCacheNanoseconds,
    formatCachePercent,
  } from "@lib/registries/cache";
  import VisualizationPane from "@lib/ui/visualization/VisualizationPane.svelte";
  import Metric from "@lib/ui/Metric.svelte";
  import NumberField from "@lib/ui/NumberField.svelte";
  import TextField from "@lib/ui/TextField.svelte";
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
  <Grid>
    <Card title={CACHE_TEXT.parameterTitle}>
      <div class={tw.row2}>
        <NumberField id="cache-address-bits" label={CACHE_TEXT.addressBitsLabel} bind:value={addressBits} min={CACHE_LIMITS.addressBits.min} max={CACHE_LIMITS.addressBits.max} />
        <NumberField id="cache-blocks" label={CACHE_TEXT.cacheBlocksLabel} bind:value={cacheBlocks} min={CACHE_LIMITS.cacheBlocks.min} />
      </div>
      <div class={tw.row2}>
        <NumberField id="cache-block-size" label={CACHE_TEXT.blockSizeLabel} bind:value={blockSize} min={CACHE_LIMITS.blockSize.min} />
        <NumberField id="cache-hit-time" label={CACHE_TEXT.hitTimeLabel} bind:value={hitTime} />
      </div>
      <NumberField id="cache-miss-time" label={CACHE_TEXT.missTimeLabel} error={parameterError} bind:value={missTime} />
      <ButtonRow><Button variant="primary" label={CACHE_TEXT.calculateButton} onclick={calculateFormat} /></ButtonRow>
    </Card>
    <Card title={CACHE_TEXT.formatTitle}>
      <div class={tw.steps}>
        {#if formatResult && !formatResult.valid}
          <ErrorText error={CACHE_TEXT.powerOfTwoError} />
        {:else}
          <VisualizationPane framed={false} title="" {steps} autoplay={true} />
        {/if}
      </div>
    </Card>
  </Grid>

  <Card title={CACHE_TEXT.traceTitle}>
    <TextField id="cache-trace" label={CACHE_TEXT.traceLabel} error={traceError} bind:value={trace} placeholder={CACHE_DEFAULTS.trace} />
    <ButtonRow><Button variant="primary" label={CACHE_TEXT.simulateButton} onclick={simulateTrace} /></ButtonRow>
  </Card>

  <Card title={CACHE_TEXT.resultTitle}>
    {#if simulationResult === null}
      <ErrorText error={CACHE_TEXT.emptyTraceError} />
    {:else if simulationResult}
      {@const accesses = simulationResult.accesses}
      <PlaybackBar clock={accessClock} />
      <DataTable
        headers={[
          CACHE_TEXT.tableHeaders[0],
          CACHE_TEXT.tableHeaders[1],
          cacheSetHeader(cacheBlockCount),
          CACHE_TEXT.tableHeaders[3],
          CACHE_TEXT.tableHeaders[4],
          CACHE_TEXT.tableHeaders[5],
        ]}
        wide
      >
        {#snippet rows()}
          {#each accesses as access, index (`${index}-${access.access}`)}
            <tr class={tw.tableRow}>
              <td class={tw.tableCell}>{access.access}</td><td class={tw.tableCell}>{access.block}</td><td class={tw.tableCell}>{access.set}</td><td class={tw.tableCell}>{access.tag}</td>
              <td class="{tw.tableCell} {access.hit ? 'bg-ok text-ok-ink' : 'bg-warn text-warn-ink'}">{access.hit ? CACHE_TEXT.hit : CACHE_TEXT.miss}</td>
              <td class="{tw.tableCell} text-[13px] text-ink-muted">{cacheAction(access)}</td>
            </tr>
          {/each}
        {/snippet}
      </DataTable>
      <div class={tw.summaryGrid}>
        <Metric label={CACHE_TEXT.metrics.total} value={simulationResult.total} />
        <Metric label={CACHE_TEXT.metrics.hits} value={simulationResult.hits} tone="ok" />
        <Metric label={CACHE_TEXT.metrics.misses} value={simulationResult.misses} tone="warn" />
        <Metric label={CACHE_TEXT.metrics.hitRate} value={formatCachePercent(simulationResult.hitRate)} />
        <Metric label={CACHE_TEXT.metrics.loadThrough} value={formatCacheNanoseconds(simulationResult.loadThroughEat)} />
        <Metric label={CACHE_TEXT.metrics.noLoadThrough} value={formatCacheNanoseconds(simulationResult.noLoadThroughEat)} />
      </div>
    {/if}
  </Card>
</div>
