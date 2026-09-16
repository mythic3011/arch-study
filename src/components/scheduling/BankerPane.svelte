<script lang="ts">
  import { tw } from "@lib/ui/tw";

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

<div class="{tw.card} mb-4">
  <div class={tw.cardTitle}>{bankerRegistry.text.configuration}</div>
  <div class={tw.row3}>
    <div class={tw.field}>
      <label for="bProc">{bankerRegistry.text.processCount}</label>
      <input id="bProc" type="number" min={bankerRegistry.limits.processMin} max={bankerRegistry.limits.processMax} bind:value={processCount} onchange={rebuildInputs} />
    </div>
    <div class={tw.field}>
      <label for="bRes">{bankerRegistry.text.resourceCount}</label>
      <input id="bRes" type="number" min={bankerRegistry.limits.resourceMin} max={bankerRegistry.limits.resourceMax} bind:value={resourceCount} onchange={rebuildInputs} />
    </div>
    <div class={tw.field}>
      <label for="bAlgo">{bankerRegistry.text.algorithm}</label>
      <select id="bAlgo" bind:value={algorithm}>
        {#each bankerRegistry.algorithms as option (option.value)}
          <option value={option.value}>{option.label}</option>
        {/each}
      </select>
    </div>
  </div>
  <div class={tw.field}>
    <label for="bR">{bankerRegistry.text.resourceVector}</label>
    <input id="bR" bind:value={resourceVector} />
  </div>
  <div>
    <div style:grid-template-columns={`repeat(${Math.min(resourceCount + 1, 7)}, 1fr)`} class="mb-1 grid gap-1.5 text-[11px] text-ink-dim">
      <div>{bankerRegistry.text.claim}</div>
      {#each { length: resourceCount } as _, resourceIndex ("resource-header-" + resourceIndex)}<div class="text-center">R{resourceIndex + 1}</div>{/each}
    </div>
    {#each claims as _, processIndex ("claim-row-" + processIndex)}
      <div style:grid-template-columns={`repeat(${Math.min(resourceCount + 1, 7)}, 1fr)`} class="mb-1 grid gap-1.5">
        <div class="flex items-center text-xs text-ink-muted">P{processIndex + 1}</div>
        {#each { length: resourceCount } as _, resourceIndex ("claim-cell-" + processIndex + "-" + resourceIndex)}
          <input type="number" min="0" class="text-center" aria-label={`P${processIndex + 1} claim R${resourceIndex + 1}`} bind:value={claims[processIndex][resourceIndex]} />
        {/each}
      </div>
    {/each}
    <div class={tw.sep}></div>
    <div class="mb-1 text-[11px] text-ink-dim">{bankerRegistry.text.allocation}</div>
    {#each allocations as _, processIndex ("allocation-row-" + processIndex)}
      <div style:grid-template-columns={`repeat(${Math.min(resourceCount + 1, 7)}, 1fr)`} class="mb-1 grid gap-1.5">
        <div class="flex items-center text-xs text-ink-muted">P{processIndex + 1}</div>
        {#each { length: resourceCount } as _, resourceIndex ("allocation-cell-" + processIndex + "-" + resourceIndex)}
          <input type="number" min="0" class="text-center" aria-label={`P${processIndex + 1} allocation R${resourceIndex + 1}`} bind:value={allocations[processIndex][resourceIndex]} />
        {/each}
      </div>
    {/each}
  </div>
  <div class={tw.btnRow}>
    <button class="{tw.btn} {tw.btnPrimary}" onclick={run}>{bankerRegistry.text.run}</button>
    <button class={tw.btn} onclick={loadExample}>{bankerRegistry.text.loadExample}</button>
  </div>
  <div class={tw.err}>{error}</div>
</div>

<div class={tw.card}>
  <div class={tw.cardTitle}>{bankerRegistry.text.result}</div>
  {#if formattedAllocation}
    <div class="{tw.card} mb-3">
      <div class={tw.cardTitle}>{formattedAllocation.availableTitle}</div>
      <div class="font-mono text-[13px] text-accent-ink">{formattedAllocation.available}</div>
      <div class="mt-1 text-[11px] text-ink-dim">{formattedAllocation.needTitle}</div>
      {#each formattedAllocation.needs as need, index (`${index}-${need}`)}<div class="font-mono text-xs text-ink-muted">{need}</div>{/each}
    </div>
    <div class="mt-1 mb-2"><span class="{tw.tag} {formattedAllocation.safe ? tw.tagOk : tw.tagBad}">{formattedAllocation.state}</span></div>
    <div class="mt-2 text-xs {formattedAllocation.safe ? 'mb-2 text-ink-muted' : 'text-bad-ink'}">{formattedAllocation.summary}</div>
    {#each formattedAllocation.sequences as sequence, index (`${index}-${sequence}`)}<div class="py-0.5 font-mono text-[13px] text-ok-ink">{sequence}</div>{/each}
  {:else if formattedInitiation}
    <div class="{tw.card} mb-3">
      <div class={tw.cardTitle}>{formattedInitiation.title}</div>
      {#each formattedInitiation.admissions as admission, index (`${index}-${admission.text}`)}
        <div class="py-1 font-mono text-[13px]">{admission.text}<span class="{tw.tag} ml-2 {admission.admitted ? tw.tagOk : tw.tagBad}">{admission.status}</span></div>
      {/each}
    </div>
    <div class="mt-2 text-xs text-ink-muted">{formattedInitiation.total}</div>
    <div class="mt-1 mb-2"><span class="{tw.tag} {formattedInitiation.allAdmissible ? tw.tagOk : tw.tagBad}">{formattedInitiation.status}</span></div>
  {/if}
</div>

