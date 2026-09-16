<script lang="ts">
  import { tw } from "@lib/ui/tw";

  import { PipelineStrategy, SchedulingCalculator } from "@domain/scheduling/schedulingService";
  import { formatPipelineSteps, pipelineRegistry } from "@lib/registries/scheduling";
  import StepList from "@lib/ui/StepList.svelte";

  const calculator = new SchedulingCalculator(new PipelineStrategy());
  let stageTimes = $state<string>(pipelineRegistry.defaults.stageTimes);
  let sequentialTime = $state<string>(pipelineRegistry.defaults.sequentialTime);
  let operationCount = $state<string>(pipelineRegistry.defaults.operationCount);
  let requiredSpeedup = $state<string>(pipelineRegistry.defaults.requiredSpeedup);
  let error = $state("");
  let steps = $state<ReturnType<typeof formatPipelineSteps>>([]);

  function calculate(): void {
    error = "";
    const parsedStages = stageTimes.split(",").map((value) => Number.parseFloat(value.trim())).filter(Number.isFinite);
    const parsedSequentialTime = Number.parseFloat(sequentialTime) || 0;
    const parsedSpeedup = Number.parseFloat(requiredSpeedup) || Number.parseFloat(pipelineRegistry.defaults.requiredSpeedup);
    const result = calculator.execute({
      stageTimes: parsedStages,
      sequentialTime: parsedSequentialTime,
      operationCount: operationCount.trim() ? Number.parseInt(operationCount, 10) : null,
      requiredSpeedup: parsedSpeedup,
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
    <div class={tw.field}><label for="pStages">{pipelineRegistry.text.stageTimes}</label><input id="pStages" bind:value={stageTimes} placeholder={pipelineRegistry.defaults.stageTimes} /></div>
    <div class={tw.field}><label for="pSeq">{pipelineRegistry.text.sequentialTime}</label><input id="pSeq" bind:value={sequentialTime} type="number" step={pipelineRegistry.input.sequentialStep} /></div>
    <div class={tw.field}><label for="pN">{pipelineRegistry.text.operationCount}</label><input id="pN" bind:value={operationCount} placeholder={pipelineRegistry.input.operationPlaceholder} /></div>
    <div class={tw.field}><label for="pRatio">{pipelineRegistry.text.requiredSpeedup}</label><input id="pRatio" bind:value={requiredSpeedup} type="number" step={pipelineRegistry.input.speedupStep} /></div>
    <div class={tw.btnRow}><button class="{tw.btn} {tw.btnPrimary}" onclick={calculate}>{pipelineRegistry.text.calculate}</button></div>
    <div class={tw.err}>{error}</div>
  </div>
  <div class={tw.card}>
    <div class={tw.cardTitle}>{pipelineRegistry.text.results}</div>
    <StepList {steps} />
  </div>
</div>
