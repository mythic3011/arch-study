<script lang="ts">
  import { tw } from "@lib/ui/tw";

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

<div class="{tw.card} mb-4">
  <div class={tw.cardTitle}>{ui.title}</div>
  <div class={tw.hint}>{ui.intro}</div>
</div>

<div class={tw.grid2}>
  <div class={tw.card}>
    <div class={tw.cardTitle}>{ui.exampleTitle}</div>
    <div class={tw.instr}>{ui.exampleInstruction}</div>
    <div class={tw.memoryLane}>
      {#each ui.exampleMemory as cell, index (cell.address)}
        {#if index > 0}<div class={tw.memArrow}>{ui.memoryArrow}</div>{/if}
        <div class={tw.memCell}><div class={tw.memAddr}>{cell.address}</div><div class={tw.memByte}>{cell.byte}</div><div class={tw.memRole}>{cell.role}</div></div>
      {/each}
    </div>
    <div class={tw.sep}></div>
    <StepList steps={ui.exampleSteps} />
  </div>

  <div class={tw.card}>
    <div class={tw.cardTitle}>{ui.comparisonTitle}</div>
    {#each ui.comparisons as comparison (comparison.instruction)}
      <div class={tw.instr}>{comparison.instruction}</div>
      <div class={tw.hint}>{comparison.hint}</div>
      <div class={tw.sep}></div>
    {/each}
    <div class={tw.instr}>{ui.alInstruction}</div>
    <StepList steps={ui.alSteps} />
  </div>
</div>

<div class={tw.card}>
  <div class={tw.cardTitle}>{ui.ruleTitle}</div>
  <div class={tw.widthRuleGrid}>
    {#each ui.rules as rule (rule.register)}
      <div class={tw.widthRuleCard}><b class="font-mono text-base">{rule.register}</b><span class="text-[11px] text-ink-muted">{rule.width}</span><code class="font-mono text-ok-ink">{rule.bytes}</code><small class="text-[10px] text-ink-dim">{rule.range}</small></div>
    {/each}
  </div>
  <div class={tw.hint}>{ui.ruleHint}</div>
</div>

<div class={tw.card}>
  <div class={tw.cardTitle}>{ui.testerTitle}</div>
  <div class={tw.row3}>
    <div class={tw.field}>
      <label for="assessment-memory-register">{ui.registerLabel}</label>
      <select id="assessment-memory-register" bind:value={register}>
        {#each registers as name (name)}<option value={name}>{ui.registerOption(name, memoryWidthStrategies[name].bytes * 8)}</option>{/each}
      </select>
    </div>
    <div class={tw.field}><label for="assessment-memory-address">{ui.addressLabel}</label><input id="assessment-memory-address" bind:value={address} /></div>
    <div class={tw.field}><label for="assessment-memory-bytes">{ui.bytesLabel}</label><input id="assessment-memory-bytes" bind:value={bytes} /></div>
  </div>
  <div class={tw.btnRow}><button class="{tw.btn} {tw.btnPrimary}" onclick={run}>{ui.run}</button></div>
  {#if error}<div class={tw.err}>{error}</div>{/if}
  {#if result}<StepList steps={result.steps} />{/if}
</div>
