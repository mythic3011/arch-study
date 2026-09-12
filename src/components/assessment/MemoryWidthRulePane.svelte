<script lang="ts">
  import { MemoryWidthAssessmentService } from "@domain/assessment/memory-width";
  import type { MemoryRegister, MemoryWidthAnswer } from "@domain/assessment/types";
  import { assessmentUi, memoryWidthCopy, memoryWidthStrategies } from "@lib/registries/assessment";
  import StepList from "@lib/ui/StepList.svelte";

  const ui = assessmentUi.memory;
  const service = new MemoryWidthAssessmentService(memoryWidthStrategies, memoryWidthCopy);
  const registers = Object.keys(memoryWidthStrategies) as MemoryRegister[];

  let register = $state<MemoryRegister>(ui.defaults.register);
  let address = $state(ui.defaults.address);
  let bytes = $state(ui.defaults.bytes);
  let result = $state<MemoryWidthAnswer | null>(null);
  let error = $state("");

  function run(): void {
    const answer = service.answer({ register, startAddress: address, memoryBytes: bytes });
    if ("error" in answer) { error = answer.error; result = null; return; }
    error = "";
    result = answer;
  }

  $effect(run);
</script>

<div class="card" style="margin-bottom:1rem">
  <div class="card-title">{ui.title}</div>
  <div class="hint">{ui.intro}</div>
</div>

<div class="grid2">
  <div class="card">
    <div class="card-title">{ui.exampleTitle}</div>
    <div class="instr-display">{ui.exampleInstruction}</div>
    <div class="memory-lane">
      {#each ui.exampleMemory as cell, index (cell.address)}
        {#if index > 0}<div class="mem-arrow">{ui.memoryArrow}</div>{/if}
        <div class="mem-cell"><div class="mem-addr">{cell.address}</div><div class="mem-byte">{cell.byte}</div><div class="mem-role">{cell.role}</div></div>
      {/each}
    </div>
    <div class="sep"></div>
    <StepList steps={ui.exampleSteps} />
  </div>

  <div class="card">
    <div class="card-title">{ui.comparisonTitle}</div>
    {#each ui.comparisons as comparison (comparison.instruction)}
      <div class="instr-display">{comparison.instruction}</div>
      <div class="hint">{comparison.hint}</div>
      <div class="sep"></div>
    {/each}
    <div class="instr-display">{ui.alInstruction}</div>
    <StepList steps={ui.alSteps} />
  </div>
</div>

<div class="card" style="margin-top:1rem">
  <div class="card-title">{ui.ruleTitle}</div>
  <div class="width-rule-grid">
    {#each ui.rules as rule (rule.register)}
      <div class="width-rule-card"><b>{rule.register}</b><span>{rule.width}</span><code>{rule.bytes}</code><small>{rule.range}</small></div>
    {/each}
  </div>
  <div class="hint" style="margin-top:.75rem">{ui.ruleHint}</div>
</div>

<div class="card" style="margin-top:1rem">
  <div class="card-title">{ui.testerTitle}</div>
  <div class="row3">
    <div class="field">
      <label for="assessment-memory-register">{ui.registerLabel}</label>
      <select id="assessment-memory-register" bind:value={register}>
        {#each registers as name (name)}<option value={name}>{ui.registerOption(name, memoryWidthStrategies[name].bytes * 8)}</option>{/each}
      </select>
    </div>
    <div class="field"><label for="assessment-memory-address">{ui.addressLabel}</label><input id="assessment-memory-address" bind:value={address} /></div>
    <div class="field"><label for="assessment-memory-bytes">{ui.bytesLabel}</label><input id="assessment-memory-bytes" bind:value={bytes} /></div>
  </div>
  <div class="btn-row"><button class="btn primary" onclick={run}>{ui.run}</button></div>
  {#if error}<div class="err">{error}</div>{/if}
  {#if result}<StepList steps={result.steps} />{/if}
</div>
