<script lang="ts">
  import { tw } from "@lib/ui/tw";

  import {
    CacheAddressSpecification,
    DirectMappedCacheSimulation,
    parseCacheTrace,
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

  const specification = new CacheAddressSpecification();
  const simulation = new DirectMappedCacheSimulation();

  let addressBits = $state(CACHE_DEFAULTS.addressBits);
  let cacheBlocks = $state(CACHE_DEFAULTS.cacheBlocks);
  let blockSize = $state(CACHE_DEFAULTS.blockSize);
  let hitTime = $state(CACHE_DEFAULTS.hitTime);
  let missTime = $state(CACHE_DEFAULTS.missTime);
  let trace = $state(CACHE_DEFAULTS.trace);
  let formatResult = $state<AddressFormatResult | null>(null);
  let simulationResult = $state<CacheSimulationResult | null | undefined>(undefined);

  const parameters = $derived({
    addressBits: addressBits || CACHE_DEFAULTS.addressBits,
    cacheBlocks: cacheBlocks || CACHE_DEFAULTS.cacheBlocks,
    blockSize: blockSize || CACHE_DEFAULTS.blockSize,
    hitTime: hitTime || CACHE_DEFAULTS.hitTime,
    missTime: missTime || CACHE_DEFAULTS.missTime,
  });
  const steps = $derived(
    formatResult?.valid ? cacheFormatSteps(formatResult.format) : [],
  );

  function calculateFormat(): void {
    formatResult = specification.evaluate(parameters);
  }

  function simulateTrace(): void {
    simulationResult = simulation.run(parseCacheTrace(trace), parameters);
  }
</script>

<div>
  <div class={tw.grid2}>
    <div class={tw.card}>
      <div class={tw.cardTitle}>{CACHE_TEXT.parameterTitle}</div>
      <div class={tw.row2}>
        <div class={tw.field}>
          <label for="cache-address-bits">{CACHE_TEXT.addressBitsLabel}</label>
          <input id="cache-address-bits" type="number" bind:value={addressBits} min={CACHE_LIMITS.addressBits.min} max={CACHE_LIMITS.addressBits.max}>
        </div>
        <div class={tw.field}>
          <label for="cache-blocks">{CACHE_TEXT.cacheBlocksLabel}</label>
          <input id="cache-blocks" type="number" bind:value={cacheBlocks} min={CACHE_LIMITS.cacheBlocks.min}>
        </div>
      </div>
      <div class={tw.row2}>
        <div class={tw.field}>
          <label for="cache-block-size">{CACHE_TEXT.blockSizeLabel}</label>
          <input id="cache-block-size" type="number" bind:value={blockSize} min={CACHE_LIMITS.blockSize.min}>
        </div>
        <div class={tw.field}>
          <label for="cache-hit-time">{CACHE_TEXT.hitTimeLabel}</label>
          <input id="cache-hit-time" type="number" bind:value={hitTime}>
        </div>
      </div>
      <div class={tw.field}>
        <label for="cache-miss-time">{CACHE_TEXT.missTimeLabel}</label>
        <input id="cache-miss-time" type="number" bind:value={missTime}>
      </div>
      <div class={tw.btnRow}><button class="{tw.btn} {tw.btnPrimary}" onclick={calculateFormat}>{CACHE_TEXT.calculateButton}</button></div>
    </div>
    <div class={tw.card}>
      <div class={tw.cardTitle}>{CACHE_TEXT.formatTitle}</div>
      <div class={tw.steps}>
        {#if formatResult && !formatResult.valid}
          <div class={tw.err}>{CACHE_TEXT.powerOfTwoError}</div>
        {:else}
          {#each steps as step, index (step.label)}
            <div class={tw.step}>
              <div class={tw.stepN}>{CACHE_TEXT.stepPrefix} {index + 1}</div>
              <div class={tw.stepL}>{step.label}</div>
              <div class="{tw.stepV} {step.tone === 'acc' ? 'text-bit-0-ink' : step.tone === 'ok' ? 'text-ok-ink' : 'text-ink'}">{step.value}</div>
              <div class={tw.stepNote}>{step.note}</div>
            </div>
          {/each}
        {/if}
      </div>
    </div>
  </div>

  <div class={tw.card}>
    <div class={tw.cardTitle}>{CACHE_TEXT.traceTitle}</div>
    <div class={tw.field}>
      <label for="cache-trace">{CACHE_TEXT.traceLabel}</label>
      <input id="cache-trace" bind:value={trace} placeholder={CACHE_DEFAULTS.trace}>
    </div>
    <div class={tw.btnRow}><button class="{tw.btn} {tw.btnPrimary}" onclick={simulateTrace}>{CACHE_TEXT.simulateButton}</button></div>
  </div>

  <div class={tw.card}>
    <div class={tw.cardTitle}>{CACHE_TEXT.resultTitle}</div>
    {#if simulationResult === null}
      <div class={tw.err}>{CACHE_TEXT.emptyTraceError}</div>
    {:else if simulationResult}
      <div class={tw.scrollX}>
        <table class={tw.tableData}>
          <thead><tr>
            <th class={tw.tableHead}>{CACHE_TEXT.tableHeaders[0]}</th><th class={tw.tableHead}>{CACHE_TEXT.tableHeaders[1]}</th>
            <th class={tw.tableHead}>{cacheSlotHeader(parameters.cacheBlocks)}</th><th class={tw.tableHead}>{CACHE_TEXT.tableHeaders[3]}</th>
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
        <div class={tw.metric}><div class={tw.metricL}>{CACHE_TEXT.metrics.total}</div><div class={tw.metricV}>{simulationResult.total}</div></div>
        <div class={tw.metric}><div class={tw.metricL}>{CACHE_TEXT.metrics.hits}</div><div class="{tw.metricV} text-ok-ink">{simulationResult.hits}</div></div>
        <div class={tw.metric}><div class={tw.metricL}>{CACHE_TEXT.metrics.misses}</div><div class="{tw.metricV} text-warn-ink">{simulationResult.misses}</div></div>
        <div class={tw.metric}><div class={tw.metricL}>{CACHE_TEXT.metrics.hitRate}</div><div class={tw.metricV}>{formatCachePercent(simulationResult.hitRate)}</div></div>
        <div class={tw.metric}><div class={tw.metricL}>{CACHE_TEXT.metrics.loadThrough}</div><div class={tw.metricV}>{formatCacheNanoseconds(simulationResult.loadThroughEat)}</div></div>
        <div class={tw.metric}><div class={tw.metricL}>{CACHE_TEXT.metrics.noLoadThrough}</div><div class={tw.metricV}>{formatCacheNanoseconds(simulationResult.noLoadThroughEat)}</div></div>
      </div>
    {/if}
  </div>
</div>

