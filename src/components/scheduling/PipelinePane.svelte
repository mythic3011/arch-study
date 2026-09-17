<script lang="ts">
  import { tw } from "@lib/ui/tw";

  import { PipelineStrategy, SchedulingCalculator } from "@domain/scheduling/schedulingService";
  import { buildPipelineReservation, pipelineTimeline, PIPELINE_OP_MAX } from "@domain/scheduling/timelines";
  import { formatPipelineSteps, pipelineRegistry } from "@lib/registries/scheduling";
  import AnimatedSteps from "@lib/ui/visualization/AnimatedSteps.svelte";
  import Field from "@lib/ui/Field.svelte";
  import PlaybackBar from "@lib/ui/visualization/PlaybackBar.svelte";
  import ScheduleGantt from "@lib/ui/visualization/ScheduleGantt.svelte";
  import { PlaybackClock } from "@lib/ui/playback.svelte";
  import { commaSeparatedPositives, nonNegativeNumber, optionalPositiveInt, parseWith } from "@lib/validation";
  import { onDestroy } from "svelte";

  const calculator = new SchedulingCalculator(new PipelineStrategy());
  const clock = new PlaybackClock();
  let stageTimes = $state<string>(pipelineRegistry.defaults.stageTimes);
  let sequentialTime = $state<string>(pipelineRegistry.defaults.sequentialTime);
  let operationCount = $state<string>(pipelineRegistry.defaults.operationCount);
  let requiredSpeedup = $state<string>(pipelineRegistry.defaults.requiredSpeedup);
  let error = $state("");
  let steps = $state<ReturnType<typeof formatPipelineSteps>>([]);
  let reservation = $state<ReturnType<typeof buildPipelineReservation> | null>(null);
  let caption = $state("");

  function calculate(): void {
    error = "";
    reservation = null;
    clock.stop();
    const parsedStages = parseWith(commaSeparatedPositives, stageTimes);
    if (!parsedStages.ok) { error = parsedStages.error; steps = []; return; }
    const parsedSequentialTime = parseWith(nonNegativeNumber, sequentialTime);
    if (!parsedSequentialTime.ok) { error = parsedSequentialTime.error; steps = []; return; }
    const parsedCount = parseWith(optionalPositiveInt, operationCount);
    if (!parsedCount.ok) { error = parsedCount.error; steps = []; return; }
    const parsedSpeedup = parseWith(nonNegativeNumber, requiredSpeedup);
    if (!parsedSpeedup.ok) { error = parsedSpeedup.error; steps = []; return; }
    const result = calculator.execute({
      stageTimes: parsedStages.value,
      sequentialTime: parsedSequentialTime.value,
      operationCount: parsedCount.value,
      requiredSpeedup: parsedSpeedup.value,
    });
    if (!result.ok) {
      error = pipelineRegistry.text.error;
      steps = [];
      return;
    }
    steps = formatPipelineSteps(result.value);
    const wanted = parsedCount.value ?? result.value.minimumOperations ?? 4;
    const shown = Math.max(1, Math.min(wanted, PIPELINE_OP_MAX));
    reservation = buildPipelineReservation(parsedStages.value.length, shown);
    caption = wanted > PIPELINE_OP_MAX ? pipelineRegistry.text.capped : "";
    clock.configure(reservation.cycles);
  }

  const rows = $derived(reservation ? pipelineTimeline(reservation) : []);
  onDestroy(() => clock.destroy());
</script>

<div class={tw.grid2}>
  <div class={tw.card}>
    <div class={tw.cardTitle}>{pipelineRegistry.text.parameters}</div>
    <Field id="pStages" label={pipelineRegistry.text.stageTimes}>
      <input id="pStages" bind:value={stageTimes} placeholder={pipelineRegistry.defaults.stageTimes} />
    </Field>
    <Field id="pSeq" label={pipelineRegistry.text.sequentialTime}>
      <input id="pSeq" bind:value={sequentialTime} type="number" step={pipelineRegistry.input.sequentialStep} />
    </Field>
    <Field id="pN" label={pipelineRegistry.text.operationCount}>
      <input id="pN" bind:value={operationCount} placeholder={pipelineRegistry.input.operationPlaceholder} />
    </Field>
    <Field id="pRatio" label={pipelineRegistry.text.requiredSpeedup} {error}>
      <input id="pRatio" bind:value={requiredSpeedup} type="number" step={pipelineRegistry.input.speedupStep} />
    </Field>
    <div class={tw.btnRow}><button class="{tw.btn} {tw.btnPrimary}" onclick={calculate}>{pipelineRegistry.text.calculate}</button></div>
  </div>
  <div class={tw.card}>
    <div class={tw.cardTitle}>{pipelineRegistry.text.results}</div>
    <AnimatedSteps {steps} />
  </div>
</div>

{#if reservation}
  <div class="{tw.card} mt-4">
    <div class={tw.cardTitle}>{pipelineRegistry.text.animation}</div>
    <PlaybackBar {clock} />
    <ScheduleGantt {rows} playhead={clock.playhead} {caption} />
  </div>
{/if}
