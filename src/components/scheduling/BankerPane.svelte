<script lang="ts">
  import {
    AllocationSafetyStrategy,
    InitiationDenialStrategy,
    SchedulingCalculator,
    type AllocationSafetyResult,
    type InitiationDenialResult,
  } from "@domain/scheduling/schedulingService";
  import {
    bankerError,
    bankerRegistry,
    formatAllocationResult,
    formatInitiationResult,
    type BankerAlgorithm,
  } from "@lib/registries/scheduling";

  const allocationCalculator = new SchedulingCalculator(new AllocationSafetyStrategy());
  const initiationCalculator = new SchedulingCalculator(new InitiationDenialStrategy());

  let processCount = $state<number>(bankerRegistry.defaults.processCount);
  let resourceCount = $state<number>(bankerRegistry.defaults.resourceCount);
  let algorithm = $state<BankerAlgorithm>("alloc");
  let resourceVector = $state<string>(bankerRegistry.defaults.resources);
  let claims = $state<number[][]>(
    makeMatrix(bankerRegistry.defaults.processCount, bankerRegistry.defaults.resourceCount, bankerRegistry.defaults.claimByProcess),
  );
  let allocations = $state<number[][]>(
    makeMatrix(bankerRegistry.defaults.processCount, bankerRegistry.defaults.resourceCount, bankerRegistry.defaults.allocationByProcess),
  );
  let error = $state("");
  let allocationResult = $state<AllocationSafetyResult | null>(null);
  let initiationResult = $state<InitiationDenialResult | null>(null);

  let formattedAllocation = $derived(allocationResult ? formatAllocationResult(allocationResult) : null);
  let formattedInitiation = $derived(initiationResult ? formatInitiationResult(initiationResult) : null);

  function makeMatrix(rows: number, columns: number, rowDefaults: readonly number[]): number[][] {
    return Array.from({ length: rows }, (_, row) =>
      Array.from({ length: columns }, () => rowDefaults[row] ?? rowDefaults[rowDefaults.length - 1] ?? 0),
    );
  }

  function rebuildInputs(): void {
    processCount = Number(processCount) || Number(bankerRegistry.defaults.processCount);
    resourceCount = Number(resourceCount) || Number(bankerRegistry.defaults.resourceCount);
    claims = makeMatrix(processCount, resourceCount, bankerRegistry.defaults.claimByProcess);
    allocations = makeMatrix(processCount, resourceCount, bankerRegistry.defaults.allocationByProcess);
    clearResult();
  }

  function clearResult(): void {
    error = "";
    allocationResult = null;
    initiationResult = null;
  }

  function loadExample(): void {
    processCount = bankerRegistry.example.processCount;
    resourceCount = bankerRegistry.example.resourceCount;
    resourceVector = bankerRegistry.example.resources;
    claims = bankerRegistry.example.claims.map((row) => [...row]);
    allocations = bankerRegistry.example.allocations.map((row) => [...row]);
    clearResult();
  }

  function run(): void {
    clearResult();
    const resources = resourceVector.trim().split(/\s+/).map(Number);
    const normalizeMatrix = (matrix: readonly (readonly number[])[]): number[][] =>
      matrix.map((row) => row.map((value) => Number.parseInt(String(value), 10) || 0));
    const input = {
      resources,
      resourceCount: Number(resourceCount) || bankerRegistry.defaults.resourceCount,
      claims: normalizeMatrix(claims),
      allocations: normalizeMatrix(allocations),
    };
    const result = algorithm === "alloc"
      ? allocationCalculator.execute(input)
      : initiationCalculator.execute(input);
    if (!result.ok) {
      error = bankerError(resourceCount);
    } else if (result.value.kind === "allocation-safety") {
      allocationResult = result.value;
    } else {
      initiationResult = result.value;
    }
  }
</script>

<div class="card" style="margin-bottom:1rem">
  <div class="card-title">{bankerRegistry.text.configuration}</div>
  <div class="row3">
    <div class="field">
      <label for="bProc">{bankerRegistry.text.processCount}</label>
      <input id="bProc" type="number" min={bankerRegistry.limits.processMin} max={bankerRegistry.limits.processMax} bind:value={processCount} onchange={rebuildInputs} />
    </div>
    <div class="field">
      <label for="bRes">{bankerRegistry.text.resourceCount}</label>
      <input id="bRes" type="number" min={bankerRegistry.limits.resourceMin} max={bankerRegistry.limits.resourceMax} bind:value={resourceCount} onchange={rebuildInputs} />
    </div>
    <div class="field">
      <label for="bAlgo">{bankerRegistry.text.algorithm}</label>
      <select id="bAlgo" bind:value={algorithm}>
        {#each bankerRegistry.algorithms as option (option.value)}
          <option value={option.value}>{option.label}</option>
        {/each}
      </select>
    </div>
  </div>
  <div class="field">
    <label for="bR">{bankerRegistry.text.resourceVector}</label>
    <input id="bR" bind:value={resourceVector} />
  </div>
  <div style="margin-top:.75rem">
    <div style:grid-template-columns={`repeat(${Math.min(resourceCount + 1, 7)}, 1fr)`} class="bank-grid bank-header">
      <div>{bankerRegistry.text.claim}</div>
      {#each { length: resourceCount } as _, resourceIndex ("resource-header-" + resourceIndex)}<div class="center">R{resourceIndex + 1}</div>{/each}
    </div>
    {#each claims as _, processIndex ("claim-row-" + processIndex)}
      <div style:grid-template-columns={`repeat(${Math.min(resourceCount + 1, 7)}, 1fr)`} class="bank-grid">
        <div class="row-label">P{processIndex + 1}</div>
        {#each { length: resourceCount } as _, resourceIndex ("claim-cell-" + processIndex + "-" + resourceIndex)}
          <input type="number" min="0" aria-label={`P${processIndex + 1} claim R${resourceIndex + 1}`} bind:value={claims[processIndex][resourceIndex]} />
        {/each}
      </div>
    {/each}
    <div class="sep"></div>
    <div class="bank-header allocation-title">{bankerRegistry.text.allocation}</div>
    {#each allocations as _, processIndex ("allocation-row-" + processIndex)}
      <div style:grid-template-columns={`repeat(${Math.min(resourceCount + 1, 7)}, 1fr)`} class="bank-grid">
        <div class="row-label">P{processIndex + 1}</div>
        {#each { length: resourceCount } as _, resourceIndex ("allocation-cell-" + processIndex + "-" + resourceIndex)}
          <input type="number" min="0" aria-label={`P${processIndex + 1} allocation R${resourceIndex + 1}`} bind:value={allocations[processIndex][resourceIndex]} />
        {/each}
      </div>
    {/each}
  </div>
  <div class="btn-row">
    <button class="btn primary" onclick={run}>{bankerRegistry.text.run}</button>
    <button class="btn" onclick={loadExample}>{bankerRegistry.text.loadExample}</button>
  </div>
  <div class="err">{error}</div>
</div>

<div class="card">
  <div class="card-title">{bankerRegistry.text.result}</div>
  {#if formattedAllocation}
    <div class="card result-card">
      <div class="card-title">{formattedAllocation.availableTitle}</div>
      <div class="available">{formattedAllocation.available}</div>
      <div class="need-title">{formattedAllocation.needTitle}</div>
      {#each formattedAllocation.needs as need, index (`${index}-${need}`)}<div class="need">{need}</div>{/each}
    </div>
    <div class="state"><span class:green={formattedAllocation.safe} class:red={!formattedAllocation.safe} class="tag">{formattedAllocation.state}</span></div>
    <div class:safe-summary={formattedAllocation.safe} class:unsafe-summary={!formattedAllocation.safe} class="summary">{formattedAllocation.summary}</div>
    {#each formattedAllocation.sequences as sequence, index (`${index}-${sequence}`)}<div class="sequence">{sequence}</div>{/each}
  {:else if formattedInitiation}
    <div class="card result-card">
      <div class="card-title">{formattedInitiation.title}</div>
      {#each formattedInitiation.admissions as admission, index (`${index}-${admission.text}`)}
        <div class="admission">{admission.text}<span class:green={admission.admitted} class:red={!admission.admitted} class="tag">{admission.status}</span></div>
      {/each}
    </div>
    <div class="total">{formattedInitiation.total}</div>
    <div class="state"><span class:green={formattedInitiation.allAdmissible} class:red={!formattedInitiation.allAdmissible} class="tag">{formattedInitiation.status}</span></div>
  {/if}
</div>

<style>
  .bank-grid { display:grid; gap:6px; margin-bottom:4px; }
  .bank-grid input { text-align:center; }
  .bank-header { font-size:11px; color:var(--text3); margin-bottom:.5rem; }
  .center { text-align:center; }
  .row-label { font-size:12px; color:var(--text2); display:flex; align-items:center; }
  .allocation-title { margin-bottom:.25rem; }
  .result-card { margin-bottom:.75rem; }
  .available { font-family:var(--mono); font-size:13px; color:var(--acc-t); }
  .need-title { font-size:11px; color:var(--text3); margin-top:4px; }
  .need, .sequence { font-family:var(--mono); font-size:13px; }
  .need { font-size:12px; color:var(--text2); }
  .sequence { color:var(--green-t); padding:3px 0; }
  .state { margin-top:4px; margin-bottom:.5rem; }
  .summary, .total { font-size:12px; color:var(--text2); margin-top:.5rem; }
  .safe-summary { margin-bottom:.5rem; }
  .unsafe-summary { color:var(--red-t); }
  .admission { padding:4px 0; font-family:var(--mono); font-size:13px; }
  .admission .tag { margin-left:8px; }
</style>
