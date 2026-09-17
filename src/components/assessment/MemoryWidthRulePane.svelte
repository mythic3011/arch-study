<script lang="ts">
  import { tw } from "@lib/ui/tw";

  import { MemoryWidthAssessmentService } from "@domain/assessment/memory-width";
  import type { MemoryRegister, MemoryWidthAnswer } from "@domain/assessment/types";
  import { assessmentUi, memoryWidthCopy, memoryWidthStrategies } from "@lib/registries/assessment";
  import Card from "@lib/ui/Card.svelte";
  import Field from "@lib/ui/Field.svelte";
  import PrimaryButton from "@lib/ui/PrimaryButton.svelte";
  import SelectField from "@lib/ui/SelectField.svelte";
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
  <div class={tw.hint}>{ui.intro}</div>
</Card>

<div class={tw.grid2}>
  <div class={tw.card}>
    <div class={tw.cardTitle}>{ui.exampleTitle}</div>
    <div class={tw.promptWrap}>{ui.exampleInstruction}</div>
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
  </div>

  <div class={tw.card}>
    <div class={tw.cardTitle}>{ui.comparisonTitle}</div>
    {#each ui.comparisons as comparison (comparison.instruction)}
      <div class={tw.promptWrap}>{comparison.instruction}</div>
      <div class={tw.hint}>{comparison.hint}</div>
      <div class={tw.sep}></div>
    {/each}
    <div class={tw.promptWrap}>{ui.alInstruction}</div>
    <StepList steps={ui.alSteps} />
  </div>
</div>

<div class={tw.card}>
  <div class={tw.cardTitle}>{ui.ruleTitle}</div>
  <div class={tw.widthRuleGrid}>
    {#each ui.rules as rule (rule.register)}
      <div class={tw.widthRuleCard}>
        <b class="font-mono text-base">{rule.register}</b>
        <span class="text-[11px] text-ink-muted">{rule.width}</span>
        <code class="font-mono text-ok-ink">{rule.bytes}</code>
        <small class="text-[10px] text-ink-dim">{rule.range}</small>
      </div>
    {/each}
  </div>
  <div class={tw.hint}>{ui.ruleHint}</div>
</div>

<div class={tw.card}>
  <div class={tw.cardTitle}>{ui.testerTitle}</div>
  <div class={tw.row3}>
    <SelectField
      id="assessment-memory-register"
      label={ui.registerLabel}
      bind:value={register}
      options={registerOptions}
    />
    <Field id="assessment-memory-address" label={ui.addressLabel}>
      <input id="assessment-memory-address" bind:value={address} />
    </Field>
    <Field id="assessment-memory-bytes" label={ui.bytesLabel} {error}>
      <input id="assessment-memory-bytes" bind:value={bytes} />
    </Field>
  </div>
  <div class={tw.btnRow}><PrimaryButton label={ui.run} onclick={run} /></div>
  <VisualizationPane
    title="Visualization"
    steps={result?.steps ?? []}
    open={result !== null}
    idleHint="Run to visualize the memory-width read."
  />
</div>
