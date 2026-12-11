<script lang="ts">
  import { tw } from "@lib/ui/tw";

  import { MemoryWidthAssessmentService } from "@domain/assessment/memory-width";
  import type { MemoryRegister, MemoryWidthAnswer } from "@domain/assessment/types";
  import { assessmentUi, memoryWidthCopy, memoryWidthStrategies } from "@lib/registries/assessment";
  import ButtonRow from "@lib/ui/ButtonRow.svelte";
  import Callout from "@lib/ui/Callout.svelte";
  import Card from "@lib/ui/Card.svelte";
  import Grid from "@lib/ui/Grid.svelte";
  import PrimaryButton from "@lib/ui/PrimaryButton.svelte";
  import SelectField from "@lib/ui/SelectField.svelte";
  import TextField from "@lib/ui/TextField.svelte";
  import VisualizationPane from "@lib/ui/visualization/VisualizationPane.svelte";
  import StepList from "@lib/ui/visualization/StepList.svelte";
  import { hexByteList, hexString, parseWith } from "@lib/validation";

  const ui = assessmentUi.memory;
  const service = new MemoryWidthAssessmentService(memoryWidthStrategies, memoryWidthCopy);
  const registers = Object.keys(memoryWidthStrategies) as MemoryRegister[];

  let register = $state<MemoryRegister>(ui.defaults.register);
  let address = $state(ui.defaults.address);
  let bytes = $state(ui.defaults.bytes);
  let result = $state<MemoryWidthAnswer | null>(null);
  let error = $state("");
  const registerOptions = $derived(
    registers.map((name) => ({
      value: name,
      label: ui.registerOption(
        name,
        memoryWidthStrategies[name].bytes * 8,
      ),
    })),
  );

  function run(): void {
    const addressCheck = parseWith(hexString, address);
    if (!addressCheck.ok) { error = addressCheck.error; result = null; return; }
    const bytesCheck = parseWith(hexByteList, bytes);
    if (!bytesCheck.ok) { error = bytesCheck.error; result = null; return; }
    const answer = service.answer({
      register,
      startAddress: addressCheck.value,
      memoryBytes: bytesCheck.value,
    });
    if ("error" in answer) { error = answer.error; result = null; return; }
    error = "";
    result = answer;
  }

  $effect(run);
</script>

<Card title={ui.title} class="mb-4">
  <Callout>{ui.intro}</Callout>
</Card>

<Grid>
  <Card title={ui.exampleTitle}>
    <Callout variant="prompt">{ui.exampleInstruction}</Callout>
    <div class={tw.memoryLane}>
      {#each ui.exampleMemory as cell, index (cell.address)}
        {#if index > 0}<div class={tw.memArrow}>{ui.memoryArrow}</div>{/if}
        <div class={tw.memCell}>
          <div class={tw.memAddr}>{cell.address}</div>
          <div class={tw.memByte}>{cell.byte}</div>
          <div class={tw.memRole}>{cell.role}</div>
        </div>
      {/each}
    </div>
    <div class={tw.sep}></div>
    <StepList steps={ui.exampleSteps} />
  </Card>

  <Card title={ui.comparisonTitle}>
    {#each ui.comparisons as comparison (comparison.instruction)}
      <Callout variant="prompt">{comparison.instruction}</Callout>
      <Callout>{comparison.hint}</Callout>
      <div class={tw.sep}></div>
    {/each}
    <Callout variant="prompt">{ui.alInstruction}</Callout>
    <StepList steps={ui.alSteps} />
  </Card>
</Grid>

<Card title={ui.ruleTitle}>
  <div class={tw.widthRuleGrid}>
    {#each ui.rules as rule (rule.register)}
      <div class={tw.widthRuleCard}>
        <b class="font-mono text-base">{rule.register}</b>
        <span class="text-[11px] text-ink-muted">{rule.width}</span>
        <code class="font-mono text-ok-ink">{rule.bytes}</code>
        <small class="text-[13px] text-ink-muted">{rule.range}</small>
      </div>
    {/each}
  </div>
  <Callout>{ui.ruleHint}</Callout>
</Card>

<Card title={ui.testerTitle}>
  <div class={tw.row3}>
    <SelectField
      id="assessment-memory-register"
      label={ui.registerLabel}
      bind:value={register}
      options={registerOptions}
    />
    <TextField id="assessment-memory-address" label={ui.addressLabel} bind:value={address} />
    <TextField id="assessment-memory-bytes" label={ui.bytesLabel} bind:value={bytes} {error} />
  </div>
  <ButtonRow><PrimaryButton label={ui.run} onclick={run} /></ButtonRow>
  <VisualizationPane
    title="Visualization"
    steps={result?.steps ?? []}
    open={result !== null}
    idleHint="Run to visualize the memory-width read."
  />
</Card>
