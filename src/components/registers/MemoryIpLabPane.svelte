<script lang="ts">
  import { tw } from "@lib/ui/tw";

  import { memoryIpLab } from "@lib/registries/registers";
  import Card from "@lib/ui/Card.svelte";
  import Field from "@lib/ui/Field.svelte";
  import Metric from "@lib/ui/Metric.svelte";
  import PaneHint from "@lib/ui/PaneHint.svelte";
  import PrimaryButton from "@lib/ui/PrimaryButton.svelte";
  import { createRegistersMediator } from "./createRegistersMediator";

  const mediator = createRegistersMediator();
  let bits = $state(memoryIpLab.initialBits);
  let bytes = $state(memoryIpLab.initialBytes);
  let output = $state<ReturnType<typeof mediator.buildMemoryLab> | null>(null);

  function build(): void {
    output = mediator.buildMemoryLab(bits, bytes);
  }

  $effect(() => {
    build();
  });
</script>

<div class={tw.grid2}>
  <Card title={memoryIpLab.title}>
    <div class={tw.row2}>
      <Field id="memBits" label={memoryIpLab.bitsLabel}>
        <input id="memBits" type="number" min={memoryIpLab.minBits} max={memoryIpLab.maxBits} bind:value={bits} />
      </Field>
      <Field id="memBpa" label={memoryIpLab.bytesLabel}>
        <input id="memBpa" type="number" min={memoryIpLab.minBytes} bind:value={bytes} />
      </Field>
    </div>
    <div class={tw.btnRow}>
      <PrimaryButton label={memoryIpLab.action} onclick={build} />
    </div>
    <PaneHint>{memoryIpLab.hint}</PaneHint>
  </Card>
  <Card title={memoryIpLab.resultTitle}>
    {#if output}
      <div class={tw.summaryGrid}>
        <Metric label={memoryIpLab.metrics.bits} value={output.bits} />
        <Metric label={memoryIpLab.metrics.addresses} value={output.addressCount.toLocaleString()} />
        <Metric label={memoryIpLab.metrics.bytes} value={output.addressableBytes.toLocaleString()} />
      </div>
      <div class="{tw.hint} my-3">{memoryIpLab.analogyPrefix} {output.bits} {memoryIpLab.analogyHost} 2^{output.bits} = {output.addressCount.toLocaleString()} {memoryIpLab.analogyUnique}</div>
      <div class={tw.scrollX}>
        <table class={tw.tableData}>
          <thead>
            <tr>
              <th class={tw.tableHead}>{memoryIpLab.columns.binary}</th>
              <th class={tw.tableHead}>{memoryIpLab.columns.address}</th>
              <th class={tw.tableHead}>{memoryIpLab.columns.pointsTo}</th>
            </tr>
          </thead>
          <tbody>
            {#each output.rows as row (row.address)}
              <tr>
                <td class={tw.tableCell}>{row.binary}</td>
                <td class={tw.tableCell}>{row.address}</td>
                <td class={tw.tableCell}>{row.pointsTo}</td>
              </tr>
            {/each}
            {#if output.remainingAddresses > 0}
              <tr>
                <td class="{tw.tableCell} text-center" colspan="3">… {output.remainingAddresses} {memoryIpLab.moreSuffix}</td>
              </tr>
            {/if}
          </tbody>
        </table>
      </div>
    {/if}
  </Card>
</div>
