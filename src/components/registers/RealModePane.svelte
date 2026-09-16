<script lang="ts">
  import { tw } from "@lib/ui/tw";

  import { realModeLab } from "@lib/registries/registers";
  import Card from "@lib/ui/Card.svelte";
  import ErrorText from "@lib/ui/ErrorText.svelte";
  import Field from "@lib/ui/Field.svelte";
  import PaneHint from "@lib/ui/PaneHint.svelte";
  import PrimaryButton from "@lib/ui/PrimaryButton.svelte";
  import AnimatedSteps from "@lib/ui/AnimatedSteps.svelte";
  import { createRegistersMediator } from "./createRegistersMediator";

  const mediator = createRegistersMediator();
  let segment = $state(realModeLab.initialSegment);
  let offset = $state(realModeLab.initialOffset);
  let output = $state<ReturnType<typeof mediator.calculateRealMode> | null>(null);

  function calculate(): void {
    output = mediator.calculateRealMode(segment, offset);
  }

  $effect(() => {
    calculate();
  });
</script>

<div class={tw.grid2}>
  <Card title={realModeLab.title}>
    <div class={tw.row2}>
      <Field id="rmSeg" label={realModeLab.segmentLabel}>
        <input id="rmSeg" bind:value={segment} />
      </Field>
      <Field id="rmOff" label={realModeLab.offsetLabel}>
        <input id="rmOff" bind:value={offset} />
      </Field>
    </div>
    <div class={tw.btnRow}>
      <PrimaryButton label={realModeLab.action} onclick={calculate} />
    </div>
    <ErrorText error={output && "error" in output ? output.error : ""} />
    <PaneHint>{realModeLab.hint}</PaneHint>
  </Card>
  <Card title={realModeLab.resultTitle}>
    {#if output && !("error" in output)}
      <AnimatedSteps autoplay={false} steps={output.steps} />
    {/if}
  </Card>
</div>
