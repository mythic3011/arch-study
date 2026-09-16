<script lang="ts">
  import { tw } from "@lib/ui/tw";

  import { RegistersMediator, RegistersRepository } from "@domain/registers/services";
  import { memoryIpLab, registersDomainCatalog } from "@lib/registries/registers";

  const mediator = new RegistersMediator(new RegistersRepository(registersDomainCatalog));
  let bits = $state(memoryIpLab.initialBits); let bytes = $state(memoryIpLab.initialBytes);
  let output = $state<ReturnType<RegistersMediator["buildMemoryLab"]> | null>(null);
  function build(): void { output = mediator.buildMemoryLab(bits, bytes); }
  $effect(() => { build(); });
</script>

<div class={tw.grid2}>
  <div class={tw.card}>
    <div class={tw.cardTitle}>{memoryIpLab.title}</div>
    <div class={tw.row2}>
      <div class={tw.field}><label for="memBits">{memoryIpLab.bitsLabel}</label><input id="memBits" type="number" min={memoryIpLab.minBits} max={memoryIpLab.maxBits} bind:value={bits} /></div>
      <div class={tw.field}><label for="memBpa">{memoryIpLab.bytesLabel}</label><input id="memBpa" type="number" min={memoryIpLab.minBytes} bind:value={bytes} /></div>
    </div>
    <div class={tw.btnRow}><button class="{tw.btn} {tw.btnPrimary}" onclick={build}>{memoryIpLab.action}</button></div>
    <div class={tw.hint}>{memoryIpLab.hint}</div>
  </div>
  <div class={tw.card}>
    <div class={tw.cardTitle}>{memoryIpLab.resultTitle}</div>
    {#if output}
      <div class={tw.summaryGrid}>
        <div class={tw.metric}><div class={tw.metricL}>{memoryIpLab.metrics.bits}</div><div class={tw.metricV}>{output.bits}</div></div>
        <div class={tw.metric}><div class={tw.metricL}>{memoryIpLab.metrics.addresses}</div><div class={tw.metricV}>{output.addressCount.toLocaleString()}</div></div>
        <div class={tw.metric}><div class={tw.metricL}>{memoryIpLab.metrics.bytes}</div><div class={tw.metricV}>{output.addressableBytes.toLocaleString()}</div></div>
      </div>
      <div class="{tw.hint} my-3">{memoryIpLab.analogyPrefix} {output.bits} {memoryIpLab.analogyHost} 2^{output.bits} = {output.addressCount.toLocaleString()} {memoryIpLab.analogyUnique}</div>
      <div class={tw.scrollX}><table class={tw.tableData}><thead><tr><th class={tw.tableHead}>{memoryIpLab.columns.binary}</th><th class={tw.tableHead}>{memoryIpLab.columns.address}</th><th class={tw.tableHead}>{memoryIpLab.columns.pointsTo}</th></tr></thead><tbody>
        {#each output.rows as row (row.address)}<tr><td class={tw.tableCell}>{row.binary}</td><td class={tw.tableCell}>{row.address}</td><td class={tw.tableCell}>{row.pointsTo}</td></tr>{/each}
        {#if output.remainingAddresses > 0}<tr><td class="{tw.tableCell} text-center" colspan="3">… {output.remainingAddresses} {memoryIpLab.moreSuffix}</td></tr>{/if}
      </tbody></table></div>
    {/if}
  </div>
</div>
