<script lang="ts">
  import { tw } from "@lib/ui/tw";

  import type { RegisterTarget } from "@domain/registers/services";
  import { registerExplorer, registerTargets } from "@lib/registries/registers";
  import Card from "@lib/ui/Card.svelte";
  import ErrorText from "@lib/ui/ErrorText.svelte";
  import Field from "@lib/ui/Field.svelte";
  import PaneHint from "@lib/ui/PaneHint.svelte";
  import PrimaryButton from "@lib/ui/PrimaryButton.svelte";
  import SelectField from "@lib/ui/SelectField.svelte";
  import AnimatedSteps from "@lib/ui/AnimatedSteps.svelte";
  import { createRegistersMediator } from "./createRegistersMediator";

  const mediator = createRegistersMediator();
  let value = $state(registerExplorer.initialValue);
  let target = $state<RegisterTarget>(registerExplorer.initialTarget);
  let newValue = $state(registerExplorer.initialNewValue);
  let output = $state<ReturnType<typeof mediator.updateRegister> | null>(null);

  function applyUpdate(): void {
    output = mediator.updateRegister(value, target, newValue);
  }

  $effect(() => {
    applyUpdate();
  });
</script>

<div class={tw.grid2}>
  <Card title={registerExplorer.title}>
    <Field id="rxVal" label={registerExplorer.initialLabel}>
      <input id="rxVal" bind:value />
    </Field>
    <div class={tw.row2}>
      <SelectField id="rxTarget" label={registerExplorer.targetLabel} bind:value={target} options={registerTargets} />
      <Field id="rxNew" label={registerExplorer.newValueLabel}>
        <input id="rxNew" bind:value={newValue} />
      </Field>
    </div>
    <div class={tw.btnRow}>
      <PrimaryButton label={registerExplorer.action} onclick={applyUpdate} />
    </div>
    <ErrorText error={output && "error" in output ? output.error : ""} />
    <PaneHint>{registerExplorer.hint}</PaneHint>
  </Card>
  <Card title={registerExplorer.resultTitle}>
    {#if output && !("error" in output)}
      <AnimatedSteps autoplay={false} steps={output.steps} />
    {/if}
  </Card>
</div>
