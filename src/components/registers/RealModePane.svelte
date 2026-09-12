<script lang="ts">
  import { RegistersMediator, RegistersRepository } from "@domain/registers/services";
  import { realModeLab, registersDomainCatalog } from "@lib/registries/registers";
  import StepList from "@lib/ui/StepList.svelte";

  const mediator = new RegistersMediator(new RegistersRepository(registersDomainCatalog));
  let segment = $state(realModeLab.initialSegment); let offset = $state(realModeLab.initialOffset);
  let output = $state<ReturnType<RegistersMediator["calculateRealMode"]> | null>(null);
  function calculate(): void { output = mediator.calculateRealMode(segment, offset); }
  $effect(() => { calculate(); });
</script>

<div class="grid2">
  <div class="card">
    <div class="card-title">{realModeLab.title}</div>
    <div class="row2">
      <div class="field"><label for="rmSeg">{realModeLab.segmentLabel}</label><input id="rmSeg" bind:value={segment} /></div>
      <div class="field"><label for="rmOff">{realModeLab.offsetLabel}</label><input id="rmOff" bind:value={offset} /></div>
    </div>
    <div class="btn-row"><button class="btn primary" onclick={calculate}>{realModeLab.action}</button></div>
    {#if output && "error" in output}<div class="err">{output.error}</div>{/if}
    <div class="hint">{realModeLab.hint}</div>
  </div>
  <div class="card"><div class="card-title">{realModeLab.resultTitle}</div>{#if output && !("error" in output)}<StepList steps={output.steps} />{/if}</div>
</div>
