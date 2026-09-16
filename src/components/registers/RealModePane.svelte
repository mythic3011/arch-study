<script lang="ts">
  import { tw } from "@lib/ui/tw";

  import { RegistersMediator, RegistersRepository } from "@domain/registers/services";
  import { realModeLab, registersDomainCatalog } from "@lib/registries/registers";
  import StepList from "@lib/ui/StepList.svelte";

  const mediator = new RegistersMediator(new RegistersRepository(registersDomainCatalog));
  let segment = $state(realModeLab.initialSegment); let offset = $state(realModeLab.initialOffset);
  let output = $state<ReturnType<RegistersMediator["calculateRealMode"]> | null>(null);
  function calculate(): void { output = mediator.calculateRealMode(segment, offset); }
  $effect(() => { calculate(); });
</script>

<div class={tw.grid2}>
  <div class={tw.card}>
    <div class={tw.cardTitle}>{realModeLab.title}</div>
    <div class={tw.row2}>
      <div class={tw.field}><label for="rmSeg">{realModeLab.segmentLabel}</label><input id="rmSeg" bind:value={segment} /></div>
      <div class={tw.field}><label for="rmOff">{realModeLab.offsetLabel}</label><input id="rmOff" bind:value={offset} /></div>
    </div>
    <div class={tw.btnRow}><button class="{tw.btn} {tw.btnPrimary}" onclick={calculate}>{realModeLab.action}</button></div>
    {#if output && "error" in output}<div class={tw.err}>{output.error}</div>{/if}
    <div class={tw.hint}>{realModeLab.hint}</div>
  </div>
  <div class={tw.card}><div class={tw.cardTitle}>{realModeLab.resultTitle}</div>{#if output && !("error" in output)}<StepList steps={output.steps} />{/if}</div>
</div>
