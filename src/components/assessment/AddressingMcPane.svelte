<script lang="ts">
  import { tw } from "@lib/ui/tw";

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

<div class="{tw.card} mb-4">
  <div class={tw.cardTitle}>{ui.title}</div>
  <div class={tw.hint}>{ui.intro}</div>
</div>

<div class={tw.grid2}>
  <div class={tw.card}>
    <div class={tw.cardTitle}>{ui.questionTitle}</div>
    <div class={tw.instr}>{question?.instruction ?? ui.emptyInstruction}</div>
    <div class={tw.field}>
      <label for="assessment-addressing-choice">{ui.choiceLabel}</label>
      <select id="assessment-addressing-choice" bind:value={selectedMode}>
        {#each addressingModeChoices as choice (choice.value)}<option value={choice.value}>{choice.label}</option>{/each}
      </select>
    </div>
    <div class={tw.btnRow}>
      <button class="{tw.btn} {tw.btnPrimary}" onclick={generate}>{ui.generate}</button>
      <button class={tw.btn} onclick={run}>{ui.run}</button>
    </div>
    <div class={tw.sep}></div>
    <div class={tw.cardTitle}>{ui.cpuTitle}</div>
    <div class={tw.row2}>
      <div class={tw.field}><label for="assessment-rax">{ui.fields.rax}</label><input id="assessment-rax" bind:value={rax} /></div>
      <div class={tw.field}><label for="assessment-bx">{ui.fields.bx}</label><input id="assessment-bx" bind:value={bx} /></div>
      <div class={tw.field}><label for="assessment-di">{ui.fields.di}</label><input id="assessment-di" bind:value={di} /></div>
      <div class={tw.field}><label for="assessment-ds">{ui.fields.ds}</label><input id="assessment-ds" bind:value={ds} /></div>
    </div>
    {#if error}<div class={tw.err}>{error}</div>{/if}
  </div>

  <div class={tw.card}>
    <div class={tw.cardTitle}>{ui.familyTitle}</div>
    <div class={tw.regFamily}>
      {#each family.slice(0, 3) as register (register.name)}
        {#if register.transition}<div class={tw.regDown}>{register.transition}</div>{/if}
        <div class={tw.regLayer}><span class="font-mono font-bold">{register.name}</span><b class="font-mono text-[11px] text-ok-ink">{register.width}</b><small class="text-[10px] text-ink-dim">{register.note}</small></div>
      {/each}
      <div class={tw.regSplit}>
        {#each family.slice(3) as register (register.name)}
          <div class={tw.regLayer}><span class="font-mono font-bold">{register.name}</span><b class="font-mono text-[11px] text-ok-ink">{register.width}</b><small class="text-[10px] text-ink-dim">{register.note}</small></div>
        {/each}
      </div>
    </div>
    <div class={tw.hint}>{ui.familyHint}</div>
  </div>
</div>

<div class={tw.grid2}>
  <div class={tw.card}>
    <div class={tw.cardTitle}>{ui.mcTitle}</div>
    {#if result}
      <div class="{tw.mcBanner} {result.grade.tone === 'ok' ? tw.mcOk : tw.mcBad}">{result.grade.message}</div>
      <div class={tw.hint}>{ui.gradeHint}</div>
    {/if}
  </div>
  <div class={tw.card}>
    <div class={tw.cardTitle}>{ui.executionTitle}</div>
    {#if result}<StepList steps={result.steps} />{/if}
  </div>
</div>

<div class={tw.card}>
  <div class={tw.cardTitle}>{ui.registerTitle}</div>
  {#if result}
    <div class={tw.instr}>{ui.raxTransition(result.beforeRax, result.afterRax)}</div>
    <div class={tw.widthMap}>
      {#each result.registerParts as part (part.name)}
        <div class={tw.widthCell}><div class="text-[10px] text-ink-dim">{ui.partName(part.name, part.width)}</div><div class="font-mono text-xs font-bold">{ui.valueTransition(part.before, part.after)}</div></div>
      {/each}
    </div>
  {/if}
</div>
