<script lang="ts">
  import { numberBases } from "@lib/registries/measurement";
  import { MeasurementService } from "@domain/measurement/services";
  import StepList from "@lib/ui/StepList.svelte";
  import BitField from "@lib/ui/BitField.svelte";
  import type { BitFieldContract } from "@lib/contracts/binary";

  const service = new MeasurementService();

  let value = $state("FF");
  let base = $state("16");
  let output = $state<ReturnType<MeasurementService["convertNumber"]> | null>(null);
  let error = $state("");

  function convert(): void {
    const result = service.convertNumber(value, Number.parseInt(base, 10));
    if ("error" in result) {
      error = result.error;
      output = null;
    } else {
      error = "";
      output = result;
    }
  }

  $effect(() => {
    void value;
    void base;
    convert();
  });

  const bitField = $derived<BitFieldContract | null>(buildBitField(output));

  function buildBitField(result: typeof output): BitFieldContract | null {
    if (!output || "error" in output) return null;
    let position = 0;
    const ranges = output.nibbles.map((nibble) => {
      const range = { start: position, end: position + nibble.length, className: position / 4 % 2 === 0 ? "c0" : "c1" };
      position += nibble.length;
      return range;
    });
    return {
      bits: output.bits,
      ranges,
      legends: [
        { className: "c0", label: "nibble (even)" },
        { className: "c1", label: "nibble (odd)" },
      ],
    };
  }
</script>

<div class="grid2">
  <div class="card">
    <div class="card-title">Input</div>
    <div class="row2">
      <div class="field">
        <label for="base-value">Value</label>
        <input id="base-value" placeholder="FF" bind:value oninput={convert} />
      </div>
      <div class="field">
        <label for="base-radix">Base</label>
        <select id="base-radix" bind:value={base} onchange={convert}>
          {#each numberBases as option (option.id)}
            <option value={option.id}>{option.label}</option>
          {/each}
        </select>
      </div>
    </div>
    <div class="btn-row"><button class="btn primary" onclick={convert}>Convert</button></div>
    {#if error}<div class="err">{error}</div>{/if}
  </div>

  <div class="card">
    <div class="card-title">All representations</div>
    {#if output && !("error" in output)}
      <div style="display:flex;flex-direction:column;gap:6px">
        {#each output.representations as representation (representation.label)}
          <div style="display:flex;justify-content:space-between;padding:4px 8px;background:var(--bg3);border-radius:4px;border:1px solid var(--border)">
            <span style="color:var(--text3);font-size:12px">{representation.label}</span>
            <span style="font-family:var(--mono);font-size:13px;font-weight:600;color:var(--text)">{representation.value}</span>
          </div>
        {/each}
      </div>
    {/if}
  </div>
</div>

<div class="card" style="margin-top:1rem">
  <div class="card-title">Step-by-step + bit visual</div>
  {#if output && !("error" in output)}
    <StepList steps={output.steps} />
    {#if bitField}
      <div style="margin-top:.5rem">
        <div style="font-size:11px;color:var(--text3);margin-bottom:4px">Bit visual — nibble groups</div>
        <BitField field={bitField} />
      </div>
    {/if}
  {/if}
</div>
