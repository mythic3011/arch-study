<script lang="ts">
  import Button from "@lib/ui/Button.svelte";
  import ButtonRow from "@lib/ui/ButtonRow.svelte";
  import Card from "@lib/ui/Card.svelte";
  import Grid from "@lib/ui/Grid.svelte";

  import { PipelineStrategy, SchedulingCalculator } from "@domain/scheduling/schedulingService";
  import { buildPipelineReservation, pipelineTimeline, PIPELINE_OP_MAX } from "@domain/scheduling/timelines";
  import { formatPipelineSteps, pipelineRegistry } from "@lib/registries/scheduling";
  import VisualizationPane from "@lib/ui/visualization/VisualizationPane.svelte";
  import Field from "@lib/ui/Field.svelte";
  import TextField from "@lib/ui/TextField.svelte";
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

<Grid>
  <Card title={pipelineRegistry.text.parameters}>
    <TextField id="pStages" label={pipelineRegistry.text.stageTimes} bind:value={stageTimes} placeholder={pipelineRegistry.defaults.stageTimes} />
    <Field id="pSeq" label={pipelineRegistry.text.sequentialTime}>
      <input id="pSeq" bind:value={sequentialTime} type="number" step={pipelineRegistry.input.sequentialStep} />
    </Field>
    <TextField id="pN" label={pipelineRegistry.text.operationCount} bind:value={operationCount} placeholder={pipelineRegistry.input.operationPlaceholder} />
    <Field id="pRatio" label={pipelineRegistry.text.requiredSpeedup} {error}>
      <input id="pRatio" bind:value={requiredSpeedup} type="number" step={pipelineRegistry.input.speedupStep} />
    </Field>
    <ButtonRow><Button variant="primary" label={pipelineRegistry.text.calculate} onclick={calculate} /></ButtonRow>
  </Card>
  <VisualizationPane
    title={pipelineRegistry.text.results}
    {steps}
    autoplay={true}
  />
</Grid>

{#if reservation}
  <VisualizationPane title={pipelineRegistry.text.animation} steps={[]} open={true}>
    <PlaybackBar {clock} />
    <ScheduleGantt {rows} playhead={clock.playhead} {caption} />
  </VisualizationPane>
{/if}
