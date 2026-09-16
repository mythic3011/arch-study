<script lang="ts">
  import { tw } from "@lib/ui/tw";

  import { PipelineStrategy, SchedulingCalculator } from "@domain/scheduling/schedulingService";
  import { formatPipelineSteps, pipelineRegistry } from "@lib/registries/scheduling";
  import Field from "@lib/ui/Field.svelte";
  import StepList from "@lib/ui/StepList.svelte";
  import { commaSeparatedPositives, nonNegativeNumber, optionalPositiveInt, parseWith } from "@lib/validation";

  const calculator = new SchedulingCalculator(new PipelineStrategy());
  let stageTimes = $state<string>(pipelineRegistry.defaults.stageTimes);
  let sequentialTime = $state<string>(pipelineRegistry.defaults.sequentialTime);
  let operationCount = $state<string>(pipelineRegistry.defaults.operationCount);
  let requiredSpeedup = $state<string>(pipelineRegistry.defaults.requiredSpeedup);
  let error = $state("");
  let steps = $state<ReturnType<typeof formatPipelineSteps>>([]);

  function calculate(): void {
    error = "";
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
  }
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
    <StepList {steps} />
  </div>
</div>
