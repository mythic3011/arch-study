<script lang="ts">
  import { tw } from "@lib/ui/tw";

  import { BitReaderService, type BitReaderResult } from "@domain/bitreader/service";
  import {
    bitReaderRegistry,
    type BitGroupSize,
    type BitNumberingMode,
    type BitReaderExampleId,
  } from "@lib/registries/bitreader";
  import Button from "@lib/ui/Button.svelte";
  import ButtonRow from "@lib/ui/ButtonRow.svelte";
  import Card from "@lib/ui/Card.svelte";
  import Grid from "@lib/ui/Grid.svelte";
  import Metric from "@lib/ui/Metric.svelte";
  import PaneHint from "@lib/ui/PaneHint.svelte";
  import PrimaryButton from "@lib/ui/PrimaryButton.svelte";
  import SelectField from "@lib/ui/SelectField.svelte";
  import TextField from "@lib/ui/TextField.svelte";
  import { binaryBits, parseWith } from "@lib/validation";

  const service = new BitReaderService();
  const { copy } = bitReaderRegistry;

  let binary = $state<string>(bitReaderRegistry.defaults.binary);
  let groupSize = $state<BitGroupSize>(bitReaderRegistry.defaults.groupSize);
  let numberingMode = $state<BitNumberingMode>(bitReaderRegistry.defaults.numberingMode);
  let output = $state<BitReaderResult | null>(null);
  let error = $state("");

  function makeReadable(): void {
    const parsed = parseWith(binaryBits, binary);
    if (!parsed.ok) {
      error = parsed.error;
      output = null;
      return;
    }
    const result = service.read(parsed.value, groupSize, numberingMode);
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

<Grid>
  <Card title={copy.title}>
    <TextField id="brInput" label={copy.binaryLabel} {error} inputmode="numeric" placeholder={copy.binaryPlaceholder} bind:value={binary} />

    <div class={tw.row2}>
      <SelectField id="brGroup" label={copy.groupSizeLabel} bind:value={groupSize} options={bitReaderRegistry.groupSizes} />
      <SelectField id="brDir" label={copy.numberingLabel} bind:value={numberingMode} options={bitReaderRegistry.numberingModes} />
    </div>

    <ButtonRow>
      <PrimaryButton label={copy.submitLabel} onclick={makeReadable} />
      <Button label={copy.example16Label} onclick={() => loadExample("16")} />
      <Button label={copy.example32Label} onclick={() => loadExample("32")} />
    </ButtonRow>

    <PaneHint>
      {copy.hintLead}
      {copy.hintBeforeEmphasis}<b>{copy.hintEmphasis}</b>{copy.hintAfterEmphasis}
    </PaneHint>
  </Card>

  <Card title={copy.outputTitle}>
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
            <div class="mt-0.5 text-[13px] text-ink-muted">{group.positionLabel}</div>
          </div>
        {/each}
      </div>
      <div class={tw.summaryGrid}>
        <Metric label={copy.widthLabel} value={output.width} />
        <Metric label={copy.hexLabel} value={output.hexadecimal} />
        <Metric label={copy.decimalLabel} value={output.decimal} />
      </div>
      <PaneHint>
        {copy.byteViewLabel} <span class="font-mono">{output.bytes}</span><br />
        {copy.relationshipHint}
      </PaneHint>
    {/if}
  </Card>
</Grid>

<Card title={copy.mappingTitle}>
  <div class={tw.nibbleCheat}>
    {#each bitReaderRegistry.nibbleMapping as mapping (mapping.binary)}
      <div class={tw.nibbleCell}><span class="font-mono text-[11px] text-ink-muted">{mapping.binary}</span><b class="font-mono text-ok-ink">{mapping.hexadecimal}</b></div>
    {/each}
  </div>
</Card>

<Card title={copy.rulesTitle}>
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
</Card>
