<script lang="ts">
  import { tw } from "@lib/ui/tw";
  import { onDestroy } from "svelte";

  import type { MovPresetId } from "@domain/registers/services";
  import { movLab, movPresets } from "@lib/registries/registers";
  import Card from "@lib/ui/Card.svelte";
  import Field from "@lib/ui/Field.svelte";
  import PaneHint from "@lib/ui/PaneHint.svelte";
  import PlaybackBar from "@lib/ui/PlaybackBar.svelte";
  import PrimaryButton from "@lib/ui/PrimaryButton.svelte";
  import RegisterChip from "@lib/ui/RegisterChip.svelte";
  import SelectField from "@lib/ui/SelectField.svelte";
  import StepList from "@lib/ui/StepList.svelte";
  import { PlaybackClock } from "@lib/ui/playback.svelte";
  import { createRegistersMediator } from "./createRegistersMediator";

  const mediator = createRegistersMediator();
  const clock = new PlaybackClock();
  let preset = $state<MovPresetId>(movLab.initialPreset);
  let ax = $state(movLab.fields.ax.value);
  let bx = $state(movLab.fields.bx.value);
  let dl = $state(movLab.fields.dl.value);
  let immediate = $state(movLab.fields.immediate.value);
  let output = $state<ReturnType<typeof mediator.runMov> | null>(null);

  function compute(): void {
    output = mediator.runMov(preset, { ax, bx, dl, immediate });
    clock.configure(output.steps.length, false);
  }

  function run(): void {
    output = mediator.runMov(preset, { ax, bx, dl, immediate });
    clock.configure(output.steps.length, true);
  }

  $effect(() => {
    void preset;
    void ax;
    void bx;
    void dl;
    void immediate;
    compute();
  });

  onDestroy(() => clock.destroy());

  const visible = $derived(output ? output.steps.slice(0, clock.playhead + 1) : []);
  const sources = $derived(output ? output.registers.filter((register) => register.role === "source") : []);
  const destinations = $derived(output ? output.registers.filter((register) => register.role === "destination") : []);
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
      <div class={tw.cardTitle}>{movLab.animationTitle}</div>
      <PlaybackBar {clock} />
      <div class="my-3 flex flex-wrap items-center justify-center gap-3">
        {#each sources as register (register.name)}
          <RegisterChip
            name={register.name}
            role={movLab.sourceRole}
            value={register.before}
            active={clock.playhead <= 1}
          />
        {/each}
        <div class="{tw.flowArrow} {clock.playhead >= 1 ? 'text-accent' : ''}">{clock.playhead >= 1 ? movLab.copyArrow : "→"}</div>
        {#each destinations as register (register.name)}
          {@const changed = clock.playhead >= 2 && register.before !== register.after}
          <RegisterChip
            name={register.name}
            role={movLab.destinationRole}
            value={clock.playhead >= 2 ? register.after : register.before}
            active={clock.playhead >= 1}
            {changed}
          />
        {/each}
      </div>
      <StepList steps={visible} activeIndex={visible.length === 0 ? -1 : visible.length - 1} />
    {/if}
    <PaneHint>{movLab.hintPrefix} <b>{movLab.hintStrong}</b> {movLab.hintSuffix}</PaneHint>
  </Card>
</div>
