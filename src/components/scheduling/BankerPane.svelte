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
  import Field from "@lib/ui/Field.svelte";
  import NumberMatrix from "@lib/ui/NumberMatrix.svelte";
  import { bankerCounts, nonNegativeIntMatrix, numberVector, parseWith } from "@lib/validation";
  import { makeMatrix } from "./banker-matrix";

  const allocationCalculator = new SchedulingCalculator(new AllocationSafetyStrategy());
  const initiationCalculator = new SchedulingCalculator(new InitiationDenialStrategy());
  const countsSchema = bankerCounts(
    bankerRegistry.limits.processMin,
    bankerRegistry.limits.processMax,
    bankerRegistry.limits.resourceMin,
    bankerRegistry.limits.resourceMax,
  );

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

  function rebuildInputs(): void {
    const parsed = parseWith(countsSchema, { processCount, resourceCount });
    if (!parsed.ok) {
      error = parsed.error;
      return;
    }
    processCount = parsed.value.processCount;
    resourceCount = parsed.value.resourceCount;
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
    const counts = parseWith(countsSchema, { processCount, resourceCount });
    if (!counts.ok) { error = counts.error; return; }
    const resources = parseWith(numberVector, resourceVector);
    if (!resources.ok) { error = resources.error; return; }
    if (resources.value.length !== counts.value.resourceCount) {
      error = bankerError(counts.value.resourceCount);
      return;
    }
    const parsedClaims = parseWith(nonNegativeIntMatrix, claims);
    const parsedAllocations = parseWith(nonNegativeIntMatrix, allocations);
    if (!parsedClaims.ok) { error = parsedClaims.error; return; }
    if (!parsedAllocations.ok) { error = parsedAllocations.error; return; }
    const input = {
      resources: resources.value,
      resourceCount: counts.value.resourceCount,
      claims: parsedClaims.value,
      allocations: parsedAllocations.value,
    };
    const result = algorithm === "alloc"
      ? allocationCalculator.execute(input)
      : initiationCalculator.execute(input);
    if (!result.ok) {
      error = bankerError(counts.value.resourceCount);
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
    <Field id="bProc" label={bankerRegistry.text.processCount}>
      <input id="bProc" type="number" min={bankerRegistry.limits.processMin} max={bankerRegistry.limits.processMax} bind:value={processCount} onchange={rebuildInputs} />
    </Field>
    <Field id="bRes" label={bankerRegistry.text.resourceCount}>
      <input id="bRes" type="number" min={bankerRegistry.limits.resourceMin} max={bankerRegistry.limits.resourceMax} bind:value={resourceCount} onchange={rebuildInputs} />
    </Field>
    <Field id="bAlgo" label={bankerRegistry.text.algorithm}>
      <select id="bAlgo" bind:value={algorithm}>
        {#each bankerRegistry.algorithms as option (option.value)}
          <option value={option.value}>{option.label}</option>
        {/each}
      </select>
    </Field>
  </div>
  <Field id="bR" label={bankerRegistry.text.resourceVector} {error}>
    <input id="bR" bind:value={resourceVector} />
  </Field>
  <NumberMatrix firstHeader={bankerRegistry.text.claim} rowPrefix="P" columnPrefix="R" values={claims} />
  <div class={tw.sep}></div>
  <NumberMatrix title={bankerRegistry.text.allocation} rowPrefix="P" columnPrefix="R" values={allocations} />
  <div class={tw.btnRow}>
    <button class="{tw.btn} {tw.btnPrimary}" onclick={run}>{bankerRegistry.text.run}</button>
    <button class={tw.btn} onclick={loadExample}>{bankerRegistry.text.loadExample}</button>
  </div>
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
