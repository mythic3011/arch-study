<script lang="ts">
  import { tw } from "@lib/ui/tw";
  import { onDestroy, untrack } from "svelte";

  import type { MovPresetId, RegisterTarget } from "@domain/registers/services";
  import { registerFamilyWidths } from "@domain/shared/register-family";
  import { movLab, movPresets, movSourceRegisters, registerTargets } from "@lib/registries/registers";
  import ButtonRow from "@lib/ui/ButtonRow.svelte";
  import Callout from "@lib/ui/Callout.svelte";
  import Card from "@lib/ui/Card.svelte";
  import ErrorText from "@lib/ui/ErrorText.svelte";
  import Grid from "@lib/ui/Grid.svelte";
  import PaneHint from "@lib/ui/PaneHint.svelte";
  import PlaybackBar from "@lib/ui/visualization/PlaybackBar.svelte";
  import PrimaryButton from "@lib/ui/PrimaryButton.svelte";
  import RegisterChip from "@lib/ui/RegisterChip.svelte";
  import SelectField from "@lib/ui/SelectField.svelte";
  import TextField from "@lib/ui/TextField.svelte";
  import StepList from "@lib/ui/visualization/StepList.svelte";
  import { PlaybackClock } from "@lib/ui/playback.svelte";
  import { createRegistersMediator } from "./createRegistersMediator";

  const mediator = createRegistersMediator();
  const clock = new PlaybackClock();
  let example = $state<MovPresetId>(movLab.initialPreset);
  let rax = $state(movLab.initialRax);
  let destination = $state<RegisterTarget>(movLab.initialDestination);
  let sourceName = $state<string>(movLab.initialSource);
  let sourceValue = $state(movLab.fields.bx.value);
  let output = $state<ReturnType<typeof mediator.runMov> | null>(null);

  const sourceOptions = $derived([
    { id: "IMM", label: movLab.immediateOption },
    ...movSourceRegisters
      .filter((register) => register.bits === registerFamilyWidths[destination])
      .map((register) => ({ id: register.name, label: register.name })),
  ]);

  function loadExample(id: MovPresetId): void {
    const preset = movPresets.find((candidate) => candidate.id === id);
    if (!preset) return;
    destination = preset.destination;
    sourceName = preset.sourceKind === "immediate" ? "IMM" : preset.sourceName;
    sourceValue = preset.sourceValue;
  }

  function apply(autoplay: boolean): void {
    const next = mediator.runMov({
      rax,
      destination,
      sourceKind: sourceName === "IMM" ? "immediate" : "register",
      sourceName,
      sourceValue,
    });
    output = next;
    untrack(() => clock.configure("error" in next ? 0 : next.steps.length, autoplay));
  }

  function run(): void {
    apply(true);
  }

  $effect(() => {
    void example;
    untrack(() => loadExample(example));
  });

  $effect(() => {
    const width = registerFamilyWidths[destination];
    untrack(() => {
      const allowed = sourceOptions.some((option) => option.id === sourceName);
      if (!allowed) sourceName = "IMM";
    });
    void width;
  });

  $effect(() => {
    void rax;
    void destination;
    void sourceName;
    void sourceValue;
    apply(false);
  });

  onDestroy(() => clock.destroy());

  const steps = $derived(output && !("error" in output) ? output.steps : []);
  const activeIndex = $derived(steps.length === 0 ? -1 : clock.playhead);
  const sources = $derived(output && !("error" in output) ? output.registers.filter((register) => register.role === "source") : []);
  const destinations = $derived(output && !("error" in output) ? output.registers.filter((register) => register.role === "destination") : []);
</script>

<Grid>
  <Card title={movLab.title}>
    <SelectField id="movExample" label={movLab.presetLabel} bind:value={example} options={movPresets} />
    <TextField id="movRax" label={movLab.raxLabel} bind:value={rax} />
    <div class={tw.row2}>
      <SelectField id="movDest" label={movLab.destinationLabel} bind:value={destination} options={registerTargets} />
      <SelectField id="movSource" label={movLab.sourceLabel} bind:value={sourceName} options={sourceOptions} />
    </div>
    <TextField id="movSrcVal" label={movLab.sourceValueLabel} bind:value={sourceValue} />
    <ButtonRow>
      <PrimaryButton label={movLab.action} onclick={run} />
    </ButtonRow>
    <ErrorText error={output && "error" in output ? output.error : ""} />
    <PaneHint>{movLab.hintPrefix} <b>{movLab.hintStrong}</b> {movLab.hintSuffix}</PaneHint>
  </Card>
  <Card title={movLab.resultTitle}>
    {#if output && !("error" in output)}
      {@const instruction = output.instruction}
      <div class="sticky top-0 z-10 -mx-1 mb-2 space-y-2 bg-raised/95 px-1 pb-2 backdrop-blur-sm">
      <Callout variant="code">{instruction}</Callout>
      <div class={tw.cardTitle}>{movLab.animationTitle}</div>
      <PlaybackBar {clock} />
      <div class="flex flex-wrap items-center justify-center gap-3">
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
      {#if clock.playhead >= 3}
        {@const transition = movLab.raxTransition(output.beforeRax, output.afterRax)}
        <Callout variant="code">{transition}</Callout>
      {/if}
      </div>
      <StepList {steps} {activeIndex} lockHeight />
    {/if}
  </Card>
</Grid>
