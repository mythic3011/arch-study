<script lang="ts">
  import { tw } from "@lib/ui/tw";

  import { BitReaderService, type BitReaderResult } from "@domain/bitreader/service";
  import {
    bitReaderRegistry,
    type BitGroupSize,
    type BitNumberingMode,
    type BitReaderExampleId,
  } from "@lib/registries/bitreader";

  const service = new BitReaderService();
  const { copy } = bitReaderRegistry;

  let binary = $state<string>(bitReaderRegistry.defaults.binary);
  let groupSize = $state<BitGroupSize>(bitReaderRegistry.defaults.groupSize);
  let numberingMode = $state<BitNumberingMode>(bitReaderRegistry.defaults.numberingMode);
  let output = $state<BitReaderResult | null>(null);
  let error = $state("");

  function makeReadable(): void {
    const result = service.read(binary, groupSize, numberingMode);
    if ("error" in result) {
      error = result.error;
      output = null;
      return;
    }
    error = "";
    output = result;
  }

  function loadExample(id: BitReaderExampleId): void {
    binary = bitReaderRegistry.examples[id];
    groupSize = bitReaderRegistry.defaults.groupSize;
    makeReadable();
  }

  $effect(() => {
    void binary;
    void groupSize;
    void numberingMode;
    makeReadable();
  });
</script>

<div class={tw.grid2}>
  <div class={tw.card}>
    <div class={tw.cardTitle}>{copy.title}</div>

    <div class={tw.field}>
      <label for="brInput">{copy.binaryLabel}</label>
      <input id="brInput" bind:value={binary} inputmode="numeric" placeholder={copy.binaryPlaceholder} />
    </div>

    <div class={tw.row2}>
      <div class={tw.field}>
        <label for="brGroup">{copy.groupSizeLabel}</label>
        <select id="brGroup" bind:value={groupSize}>
          {#each bitReaderRegistry.groupSizes as option (option.value)}
            <option value={option.value}>{option.label}</option>
          {/each}
        </select>
      </div>
      <div class={tw.field}>
        <label for="brDir">{copy.numberingLabel}</label>
        <select id="brDir" bind:value={numberingMode}>
          {#each bitReaderRegistry.numberingModes as option (option.value)}
            <option value={option.value}>{option.label}</option>
          {/each}
        </select>
      </div>
    </div>

    <div class={tw.btnRow}>
      <button class="{tw.btn} {tw.btnPrimary}" onclick={makeReadable}>{copy.submitLabel}</button>
      <button class={tw.btn} onclick={() => loadExample("16")}>{copy.example16Label}</button>
      <button class={tw.btn} onclick={() => loadExample("32")}>{copy.example32Label}</button>
    </div>

    {#if error}<div class={tw.err}>{error}</div>{/if}

    <div class={tw.hint}>
      {copy.hintLead}
      {copy.hintBeforeEmphasis}<b>{copy.hintEmphasis}</b>{copy.hintAfterEmphasis}
    </div>
  </div>

  <div class={tw.card}>
    <div class={tw.cardTitle}>{copy.outputTitle}</div>
    {#if output}
      <div class={tw.step}>
        <div class={tw.stepL}>{copy.unreadableLabel}</div>
        <div class="{tw.stepV} text-bad-ink">{output.raw}</div>
        <div class={tw.stepNote}>{copy.continuousNote}</div>
      </div>
      <div class={tw.step}>
        <div class={tw.stepL}>{copy.readableLabel}</div>
        <div class={tw.binarySpaced}>{output.grouped}</div>
        <div class={tw.stepNote}>{output.groupedNote}</div>
      </div>
      <div class={tw.binaryRow}>
        {#each output.groups as group, index (`${group.bits}-${index}`)}
          <div class={tw.binaryGroup}>
            <div class="font-mono text-base font-bold tracking-[0.12em]">{group.bits}</div>
            {#if group.hexadecimal}<div class="mt-0.5 font-mono text-xs text-ok-ink">{bitReaderRegistry.templates.hexGroup(group.hexadecimal)}</div>{/if}
            <div class="mt-0.5 text-[9px] text-ink-dim">{group.positionLabel}</div>
          </div>
        {/each}
      </div>
      <div class={tw.summaryGrid}>
        <div class={tw.metric}><div class={tw.metricL}>{copy.widthLabel}</div><div class={tw.metricV}>{output.width}</div></div>
        <div class={tw.metric}><div class={tw.metricL}>{copy.hexLabel}</div><div class={tw.metricV}>{output.hexadecimal}</div></div>
        <div class={tw.metric}><div class={tw.metricL}>{copy.decimalLabel}</div><div class={tw.metricV}>{output.decimal}</div></div>
      </div>
      <div class={tw.hint}>
        {copy.byteViewLabel} <span class="font-mono">{output.bytes}</span><br />
        {copy.relationshipHint}
      </div>
    {/if}
  </div>
</div>

<div class={tw.card}>
  <div class={tw.cardTitle}>{copy.mappingTitle}</div>
  <div class={tw.nibbleCheat}>
    {#each bitReaderRegistry.nibbleMapping as mapping (mapping.binary)}
      <div class={tw.nibbleCell}><span class="font-mono text-[11px] text-ink-muted">{mapping.binary}</span><b class="font-mono text-ok-ink">{mapping.hexadecimal}</b></div>
    {/each}
  </div>
</div>

<div class={tw.card}>
  <div class={tw.cardTitle}>{copy.rulesTitle}</div>
  <div class={tw.steps}>
    {#each bitReaderRegistry.rules as rule, index (rule.id)}
      <div class={tw.step}>
        <div class={tw.stepN}>{copy.rulePrefix} {index + 1}</div>
        <div class={tw.stepL}>{rule.label}</div>
        <div class={tw.stepV}>{rule.value}</div>
        <div class={tw.stepNote}>{rule.note}</div>
      </div>
    {/each}
  </div>
</div>
