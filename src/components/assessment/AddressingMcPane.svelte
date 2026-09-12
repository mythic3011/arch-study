<script lang="ts">
  import { AddressingAssessmentService, AddressingQuestionFactory } from "@domain/assessment/addressing";
  import { RandomSource } from "@domain/shared/numbers";
  import type { AddressingMode, AddressingQuestion, AddressingResult } from "@domain/assessment/types";
  import { addressingCopy, addressingModeChoices, addressingQuestionDefinitions, assessmentUi } from "@lib/registries/assessment";
  import StepList from "@lib/ui/StepList.svelte";

  interface Props { random?: () => number }
  let { random = Math.random }: Props = $props();

  const ui = assessmentUi.addressing;
  const family = ui.family.map((register) => ({ transition: undefined, ...register }));
  const randomSource = new RandomSource(() => random());
  const factory = new AddressingQuestionFactory(addressingQuestionDefinitions, randomSource);
  const service = new AddressingAssessmentService(addressingCopy);

  let question = $state<AddressingQuestion | null>(null);
  let selectedMode = $state<AddressingMode | "">("");
  let rax = $state(ui.defaults.rax);
  let bx = $state(ui.defaults.bx);
  let di = $state(ui.defaults.di);
  let ds = $state(ui.defaults.ds);
  let result = $state<AddressingResult | null>(null);
  let error = $state("");

  function generate(): void {
    question = factory.create();
    selectedMode = "";
    result = null;
    error = "";
  }

  function run(): void {
    if (!question) { generate(); return; }
    const answer = service.answer(question, { selectedMode, rax, bx, di, ds });
    if ("error" in answer) { error = answer.error; result = null; return; }
    error = "";
    result = answer;
  }
</script>

<div class="card" style="margin-bottom:1rem">
  <div class="card-title">{ui.title}</div>
  <div class="hint">{ui.intro}</div>
</div>

<div class="grid2">
  <div class="card">
    <div class="card-title">{ui.questionTitle}</div>
    <div class="instr-display">{question?.instruction ?? ui.emptyInstruction}</div>
    <div class="field">
      <label for="assessment-addressing-choice">{ui.choiceLabel}</label>
      <select id="assessment-addressing-choice" bind:value={selectedMode}>
        {#each addressingModeChoices as choice (choice.value)}<option value={choice.value}>{choice.label}</option>{/each}
      </select>
    </div>
    <div class="btn-row">
      <button class="btn primary" onclick={generate}>{ui.generate}</button>
      <button class="btn" onclick={run}>{ui.run}</button>
    </div>
    <div class="sep"></div>
    <div class="card-title">{ui.cpuTitle}</div>
    <div class="row2">
      <div class="field"><label for="assessment-rax">{ui.fields.rax}</label><input id="assessment-rax" bind:value={rax} /></div>
      <div class="field"><label for="assessment-bx">{ui.fields.bx}</label><input id="assessment-bx" bind:value={bx} /></div>
      <div class="field"><label for="assessment-di">{ui.fields.di}</label><input id="assessment-di" bind:value={di} /></div>
      <div class="field"><label for="assessment-ds">{ui.fields.ds}</label><input id="assessment-ds" bind:value={ds} /></div>
    </div>
    {#if error}<div class="err">{error}</div>{/if}
  </div>

  <div class="card">
    <div class="card-title">{ui.familyTitle}</div>
    <div class="reg-family">
      {#each family.slice(0, 3) as register (register.name)}
        {#if register.transition}<div class="reg-down">{register.transition}</div>{/if}
        <div class="reg-layer"><span>{register.name}</span><b>{register.width}</b><small>{register.note}</small></div>
      {/each}
      <div class="reg-split">
        {#each family.slice(3) as register (register.name)}
          <div class="reg-layer"><span>{register.name}</span><b>{register.width}</b><small>{register.note}</small></div>
        {/each}
      </div>
    </div>
    <div class="hint">{ui.familyHint}</div>
  </div>
</div>

<div class="grid2" style="margin-top:1rem">
  <div class="card">
    <div class="card-title">{ui.mcTitle}</div>
    {#if result}
      <div class="mc-banner {result.grade.tone}">{result.grade.message}</div>
      <div class="hint">{ui.gradeHint}</div>
    {/if}
  </div>
  <div class="card">
    <div class="card-title">{ui.executionTitle}</div>
    {#if result}<StepList steps={result.steps} />{/if}
  </div>
</div>

<div class="card" style="margin-top:1rem">
  <div class="card-title">{ui.registerTitle}</div>
  {#if result}
    <div class="instr-display">{ui.raxTransition(result.beforeRax, result.afterRax)}</div>
    <div class="width-map">
      {#each result.registerParts as part (part.name)}
        <div class="width-cell"><div class="wn">{ui.partName(part.name, part.width)}</div><div class="wv">{ui.valueTransition(part.before, part.after)}</div></div>
      {/each}
    </div>
  {/if}
</div>
