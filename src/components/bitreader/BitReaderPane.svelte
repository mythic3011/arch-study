<script lang="ts">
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

<div class="grid2">
  <div class="card">
    <div class="card-title">{copy.title}</div>

    <div class="field">
      <label for="brInput">{copy.binaryLabel}</label>
      <input id="brInput" bind:value={binary} inputmode="numeric" placeholder={copy.binaryPlaceholder} />
    </div>

    <div class="row2">
      <div class="field">
        <label for="brGroup">{copy.groupSizeLabel}</label>
        <select id="brGroup" bind:value={groupSize}>
          {#each bitReaderRegistry.groupSizes as option (option.value)}
            <option value={option.value}>{option.label}</option>
          {/each}
        </select>
      </div>
      <div class="field">
        <label for="brDir">{copy.numberingLabel}</label>
        <select id="brDir" bind:value={numberingMode}>
          {#each bitReaderRegistry.numberingModes as option (option.value)}
            <option value={option.value}>{option.label}</option>
          {/each}
        </select>
      </div>
    </div>

    <div class="btn-row">
      <button class="btn primary" onclick={makeReadable}>{copy.submitLabel}</button>
      <button class="btn" onclick={() => loadExample("16")}>{copy.example16Label}</button>
      <button class="btn" onclick={() => loadExample("32")}>{copy.example32Label}</button>
    </div>

    {#if error}<div class="err">{error}</div>{/if}

    <div class="hint">
      {copy.hintLead}
      {copy.hintBeforeEmphasis}<b>{copy.hintEmphasis}</b>{copy.hintAfterEmphasis}
    </div>
  </div>

  <div class="card">
    <div class="card-title">{copy.outputTitle}</div>
    {#if output}
      <div class="step done">
        <div class="step-l">{copy.unreadableLabel}</div>
        <div class="step-v bad">{output.raw}</div>
        <div class="step-note">{copy.continuousNote}</div>
      </div>
      <div class="step done">
        <div class="step-l">{copy.readableLabel}</div>
        <div class="binary-spaced">{output.grouped}</div>
        <div class="step-note">{output.groupedNote}</div>
      </div>
      <div class="binary-group-row">
        {#each output.groups as group, index (`${group.bits}-${index}`)}
          <div class="binary-group">
            <div class="bits4">{group.bits}</div>
            {#if group.hexadecimal}<div class="hex1">{bitReaderRegistry.templates.hexGroup(group.hexadecimal)}</div>{/if}
            <div class="idx">{group.positionLabel}</div>
          </div>
        {/each}
      </div>
      <div class="summary-grid">
        <div class="metric"><div class="metric-l">{copy.widthLabel}</div><div class="metric-v">{output.width}</div></div>
        <div class="metric"><div class="metric-l">{copy.hexLabel}</div><div class="metric-v">{output.hexadecimal}</div></div>
        <div class="metric"><div class="metric-l">{copy.decimalLabel}</div><div class="metric-v">{output.decimal}</div></div>
      </div>
      <div class="hint" style="margin-top:.75rem">
        {copy.byteViewLabel} <span style="font-family:var(--mono)">{output.bytes}</span><br />
        {copy.relationshipHint}
      </div>
    {/if}
  </div>
</div>

<div class="card" style="margin-top:1rem">
  <div class="card-title">{copy.mappingTitle}</div>
  <div class="nibble-cheat">
    {#each bitReaderRegistry.nibbleMapping as mapping (mapping.binary)}
      <div><span>{mapping.binary}</span><b>{mapping.hexadecimal}</b></div>
    {/each}
  </div>
</div>

<div class="card" style="margin-top:1rem">
  <div class="card-title">{copy.rulesTitle}</div>
  <div class="steps">
    {#each bitReaderRegistry.rules as rule, index (rule.id)}
      <div class="step done">
        <div class="step-n">{copy.rulePrefix} {index + 1}</div>
        <div class="step-l">{rule.label}</div>
        <div class="step-v">{rule.value}</div>
        <div class="step-note">{rule.note}</div>
      </div>
    {/each}
  </div>
</div>
