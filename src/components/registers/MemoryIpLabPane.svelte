<script lang="ts">
  import { RegistersMediator, RegistersRepository } from "@domain/registers/services";
  import { memoryIpLab, registersDomainCatalog } from "@lib/registries/registers";

  const mediator = new RegistersMediator(new RegistersRepository(registersDomainCatalog));
  let bits = $state(memoryIpLab.initialBits); let bytes = $state(memoryIpLab.initialBytes);
  let output = $state<ReturnType<RegistersMediator["buildMemoryLab"]> | null>(null);
  function build(): void { output = mediator.buildMemoryLab(bits, bytes); }
  $effect(() => { build(); });
</script>

<div class="grid2">
  <div class="card">
    <div class="card-title">{memoryIpLab.title}</div>
    <div class="row2">
      <div class="field"><label for="memBits">{memoryIpLab.bitsLabel}</label><input id="memBits" type="number" min={memoryIpLab.minBits} max={memoryIpLab.maxBits} bind:value={bits} /></div>
      <div class="field"><label for="memBpa">{memoryIpLab.bytesLabel}</label><input id="memBpa" type="number" min={memoryIpLab.minBytes} bind:value={bytes} /></div>
    </div>
    <div class="btn-row"><button class="btn primary" onclick={build}>{memoryIpLab.action}</button></div>
    <div class="hint">{memoryIpLab.hint}</div>
  </div>
  <div class="card">
    <div class="card-title">{memoryIpLab.resultTitle}</div>
    {#if output}
      <div class="summary-grid">
        <div class="metric"><div class="metric-l">{memoryIpLab.metrics.bits}</div><div class="metric-v">{output.bits}</div></div>
        <div class="metric"><div class="metric-l">{memoryIpLab.metrics.addresses}</div><div class="metric-v">{output.addressCount.toLocaleString()}</div></div>
        <div class="metric"><div class="metric-l">{memoryIpLab.metrics.bytes}</div><div class="metric-v">{output.addressableBytes.toLocaleString()}</div></div>
      </div>
      <div class="hint" style="margin:.75rem 0">{memoryIpLab.analogyPrefix} {output.bits} {memoryIpLab.analogyHost} 2^{output.bits} = {output.addressCount.toLocaleString()} {memoryIpLab.analogyUnique}</div>
      <div class="scroll-x"><table class="data"><thead><tr><th>{memoryIpLab.columns.binary}</th><th>{memoryIpLab.columns.address}</th><th>{memoryIpLab.columns.pointsTo}</th></tr></thead><tbody>
        {#each output.rows as row (row.address)}<tr><td>{row.binary}</td><td>{row.address}</td><td>{row.pointsTo}</td></tr>{/each}
        {#if output.remainingAddresses > 0}<tr><td colspan="3">… {output.remainingAddresses} {memoryIpLab.moreSuffix}</td></tr>{/if}
      </tbody></table></div>
    {/if}
  </div>
</div>
