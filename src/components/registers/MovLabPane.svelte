<script lang="ts">
  import { tw } from "@lib/ui/tw";

  import type { MovPresetId } from "@domain/registers/services";
  import { movLab, movPresets } from "@lib/registries/registers";
  import Card from "@lib/ui/Card.svelte";
  import Field from "@lib/ui/Field.svelte";
  import PaneHint from "@lib/ui/PaneHint.svelte";
  import PrimaryButton from "@lib/ui/PrimaryButton.svelte";
  import SelectField from "@lib/ui/SelectField.svelte";
  import AnimatedSteps from "@lib/ui/AnimatedSteps.svelte";
  import { createRegistersMediator } from "./createRegistersMediator";

  const mediator = createRegistersMediator();
  let preset = $state<MovPresetId>(movLab.initialPreset);
  let ax = $state(movLab.fields.ax.value);
  let bx = $state(movLab.fields.bx.value);
  let dl = $state(movLab.fields.dl.value);
  let immediate = $state(movLab.fields.immediate.value);
  let output = $state<ReturnType<typeof mediator.runMov> | null>(null);

  function run(): void {
    output = mediator.runMov(preset, { ax, bx, dl, immediate });
  }

  $effect(() => {
    run();
  });
</script>

<div class={tw.grid2}>
  <Card title={movLab.title}>
    <SelectField id="movPreset" label={movLab.presetLabel} bind:value={preset} options={movPresets} />
    <div class={tw.row2}>
      <Field id="movAX" label={movLab.fields.ax.label}><input id="movAX" bind:value={ax} /></Field>
      <Field id="movBX" label={movLab.fields.bx.label}><input id="movBX" bind:value={bx} /></Field>
      <Field id="movDL" label={movLab.fields.dl.label}><input id="movDL" bind:value={dl} /></Field>
      <Field id="movIMM" label={movLab.fields.immediate.label}><input id="movIMM" bind:value={immediate} /></Field>
    </div>
    <div class={tw.btnRow}>
      <PrimaryButton label={movLab.action} onclick={run} />
    </div>
  </Card>
  <Card title={movLab.resultTitle}>
    {#if output}
      <div class={tw.instr}>{output.instruction}</div>
      <AnimatedSteps autoplay={false} steps={output.steps} />
    {/if}
    <PaneHint>{movLab.hintPrefix} <b>{movLab.hintStrong}</b> {movLab.hintSuffix}</PaneHint>
  </Card>
</div>
