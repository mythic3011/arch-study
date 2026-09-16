<script lang="ts">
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

<div class="pane on">
  <div class="grid2" style="margin-bottom:1rem">
    <div class="card">
      <div class="card-title">{CACHE_TEXT.parameterTitle}</div>
      <div class="row2">
        <div class="field">
          <label for="cache-address-bits">{CACHE_TEXT.addressBitsLabel}</label>
          <input id="cache-address-bits" type="number" bind:value={addressBits} min={CACHE_LIMITS.addressBits.min} max={CACHE_LIMITS.addressBits.max}>
        </div>
        <div class="field">
          <label for="cache-blocks">{CACHE_TEXT.cacheBlocksLabel}</label>
          <input id="cache-blocks" type="number" bind:value={cacheBlocks} min={CACHE_LIMITS.cacheBlocks.min}>
        </div>
      </div>
      <div class="row2">
        <div class="field">
          <label for="cache-block-size">{CACHE_TEXT.blockSizeLabel}</label>
          <input id="cache-block-size" type="number" bind:value={blockSize} min={CACHE_LIMITS.blockSize.min}>
        </div>
        <div class="field">
          <label for="cache-hit-time">{CACHE_TEXT.hitTimeLabel}</label>
          <input id="cache-hit-time" type="number" bind:value={hitTime}>
        </div>
      </div>
      <div class="field">
        <label for="cache-miss-time">{CACHE_TEXT.missTimeLabel}</label>
        <input id="cache-miss-time" type="number" bind:value={missTime}>
      </div>
      <div class="btn-row"><button class="btn primary" onclick={calculateFormat}>{CACHE_TEXT.calculateButton}</button></div>
    </div>
    <div class="card">
      <div class="card-title">{CACHE_TEXT.formatTitle}</div>
      <div class="steps">
        {#if formatResult && !formatResult.valid}
          <div class="err">{CACHE_TEXT.powerOfTwoError}</div>
        {:else}
          {#each steps as step, index (step.label)}
            <div class="step done">
              <div class="step-n">{CACHE_TEXT.stepPrefix} {index + 1}</div>
              <div class="step-l">{step.label}</div>
              <div class="step-v {step.tone}">{step.value}</div>
              <div class="step-note">{step.note}</div>
            </div>
          {/each}
        {/if}
      </div>
    </div>
  </div>

  <div class="card" style="margin-bottom:1rem">
    <div class="card-title">{CACHE_TEXT.traceTitle}</div>
    <div class="field">
      <label for="cache-trace">{CACHE_TEXT.traceLabel}</label>
      <input id="cache-trace" bind:value={trace} placeholder={CACHE_DEFAULTS.trace}>
    </div>
    <div class="btn-row"><button class="btn primary" onclick={simulateTrace}>{CACHE_TEXT.simulateButton}</button></div>
  </div>

  <div class="card">
    <div class="card-title">{CACHE_TEXT.resultTitle}</div>
    {#if simulationResult === null}
      <div class="err">{CACHE_TEXT.emptyTraceError}</div>
    {:else if simulationResult}
      <div class="scroll-x">
        <table class="data">
          <thead><tr>
            <th>{CACHE_TEXT.tableHeaders[0]}</th><th>{CACHE_TEXT.tableHeaders[1]}</th>
            <th>{cacheSlotHeader(parameters.cacheBlocks)}</th><th>{CACHE_TEXT.tableHeaders[3]}</th>
            <th>{CACHE_TEXT.tableHeaders[4]}</th><th>{CACHE_TEXT.tableHeaders[5]}</th>
          </tr></thead>
          <tbody>
            {#each simulationResult.accesses as access, index (`${index}-${access.access}`)}
              <tr>
                <td>{access.access}</td><td>{access.block}</td><td>{access.slot}</td><td>{access.tag}</td>
                <td class:hit={access.hit} class:miss={!access.hit}>{access.hit ? CACHE_TEXT.hit : CACHE_TEXT.miss}</td>
                <td class="cache-action">{cacheAction(access)}</td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
      <div class="summary-grid">
        <div class="metric"><div class="metric-l">{CACHE_TEXT.metrics.total}</div><div class="metric-v">{simulationResult.total}</div></div>
        <div class="metric"><div class="metric-l">{CACHE_TEXT.metrics.hits}</div><div class="metric-v hit-value">{simulationResult.hits}</div></div>
        <div class="metric"><div class="metric-l">{CACHE_TEXT.metrics.misses}</div><div class="metric-v miss-value">{simulationResult.misses}</div></div>
        <div class="metric"><div class="metric-l">{CACHE_TEXT.metrics.hitRate}</div><div class="metric-v">{formatCachePercent(simulationResult.hitRate)}</div></div>
        <div class="metric"><div class="metric-l">{CACHE_TEXT.metrics.loadThrough}</div><div class="metric-v">{formatCacheNanoseconds(simulationResult.loadThroughEat)}</div></div>
        <div class="metric"><div class="metric-l">{CACHE_TEXT.metrics.noLoadThrough}</div><div class="metric-v">{formatCacheNanoseconds(simulationResult.noLoadThroughEat)}</div></div>
      </div>
    {/if}
  </div>
</div>

<style>
  .cache-action { font-size: 11px; color: var(--text3); }
  .hit-value { color: var(--green-t); }
  .miss-value { color: var(--amber-t); }
</style>
