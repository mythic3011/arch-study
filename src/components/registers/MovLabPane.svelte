<script lang="ts">
  import { RegistersMediator, RegistersRepository, type MovPresetId } from "@domain/registers/services";
  import { movLab, movPresets, registersDomainCatalog } from "@lib/registries/registers";
  import StepList from "@lib/ui/StepList.svelte";

  const mediator = new RegistersMediator(new RegistersRepository(registersDomainCatalog));
  let preset = $state<MovPresetId>(movLab.initialPreset);
  let ax = $state(movLab.fields.ax.value); let bx = $state(movLab.fields.bx.value);
  let dl = $state(movLab.fields.dl.value); let immediate = $state(movLab.fields.immediate.value);
  let output = $state<ReturnType<RegistersMediator["runMov"]> | null>(null);
  function run(): void { output = mediator.runMov(preset, { ax, bx, dl, immediate }); }
  $effect(() => { run(); });
</script>

<div class="grid2">
  <div class="card">
    <div class="card-title">{movLab.title}</div>
    <div class="field"><label for="movPreset">{movLab.presetLabel}</label><select id="movPreset" bind:value={preset}>{#each movPresets as option (option.id)}<option value={option.id}>{option.label}</option>{/each}</select></div>
    <div class="row2">
      <div class="field"><label for="movAX">{movLab.fields.ax.label}</label><input id="movAX" bind:value={ax} /></div>
      <div class="field"><label for="movBX">{movLab.fields.bx.label}</label><input id="movBX" bind:value={bx} /></div>
      <div class="field"><label for="movDL">{movLab.fields.dl.label}</label><input id="movDL" bind:value={dl} /></div>
      <div class="field"><label for="movIMM">{movLab.fields.immediate.label}</label><input id="movIMM" bind:value={immediate} /></div>
    </div>
    <div class="btn-row"><button class="btn primary" onclick={run}>{movLab.action}</button></div>
  </div>
  <div class="card">
    <div class="card-title">{movLab.resultTitle}</div>
    {#if output}<div class="instr-display">{output.instruction}</div><StepList steps={output.steps} />{/if}
    <div class="hint">{movLab.hintPrefix} <b>{movLab.hintStrong}</b> {movLab.hintSuffix}</div>
  </div>
</div>
