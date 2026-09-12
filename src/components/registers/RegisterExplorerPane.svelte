<script lang="ts">
  import { RegistersMediator, RegistersRepository, type RegisterTarget } from "@domain/registers/services";
  import { registerExplorer, registerTargets, registersDomainCatalog } from "@lib/registries/registers";
  import StepList from "@lib/ui/StepList.svelte";

  const mediator = new RegistersMediator(new RegistersRepository(registersDomainCatalog));
  let value = $state(registerExplorer.initialValue);
  let target = $state<RegisterTarget>(registerExplorer.initialTarget);
  let newValue = $state(registerExplorer.initialNewValue);
  let output = $state<ReturnType<RegistersMediator["updateRegister"]> | null>(null);

  function applyUpdate(): void { output = mediator.updateRegister(value, target, newValue); }
  $effect(() => { applyUpdate(); });
</script>

<div class="grid2">
  <div class="card">
    <div class="card-title">{registerExplorer.title}</div>
    <div class="field"><label for="rxVal">{registerExplorer.initialLabel}</label><input id="rxVal" bind:value /></div>
    <div class="row2">
      <div class="field"><label for="rxTarget">{registerExplorer.targetLabel}</label><select id="rxTarget" bind:value={target}>{#each registerTargets as option (option.id)}<option value={option.id}>{option.label}</option>{/each}</select></div>
      <div class="field"><label for="rxNew">{registerExplorer.newValueLabel}</label><input id="rxNew" bind:value={newValue} /></div>
    </div>
    <div class="btn-row"><button class="btn primary" onclick={applyUpdate}>{registerExplorer.action}</button></div>
    {#if output && "error" in output}<div class="err">{output.error}</div>{/if}
    <div class="hint">{registerExplorer.hint}</div>
  </div>
  <div class="card">
    <div class="card-title">{registerExplorer.resultTitle}</div>
    {#if output && !("error" in output)}<StepList steps={output.steps} />{/if}
  </div>
</div>
