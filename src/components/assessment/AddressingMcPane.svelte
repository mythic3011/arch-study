<script lang="ts">
  import { tw } from "@lib/ui/tw";

  import { AddressingAssessmentService, AddressingQuestionFactory } from "@domain/assessment/addressing";
  import { RandomSource } from "@domain/shared/numbers";
  import type { AddressingMode, AddressingQuestion, AddressingResult } from "@domain/assessment/types";
  import {
    addressingCopy,
    addressingModeChoices,
    addressingQuestionDefinitions,
    assessmentUi,
  } from "@lib/registries/assessment";
  import Card from "@lib/ui/Card.svelte";
  import ErrorText from "@lib/ui/ErrorText.svelte";
  import Field from "@lib/ui/Field.svelte";
  import PrimaryButton from "@lib/ui/PrimaryButton.svelte";
  import SelectField from "@lib/ui/SelectField.svelte";
  import RegisterLayer from "@lib/ui/RegisterLayer.svelte";
  import VisualizationPane from "@lib/ui/visualization/VisualizationPane.svelte";
  import { hexString, parseWith } from "@lib/validation";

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
    for (const [label, value] of [["RAX", rax], ["BX", bx], ["DI", di], ["DS", ds]] as const) {
      const parsed = parseWith(hexString, value);
      if (!parsed.ok) {
        error = `${label}: ${parsed.error}`;
        result = null;
        return;
      }
    }
    const answer = service.answer(question, { selectedMode, rax, bx, di, ds });
    if ("error" in answer) { error = answer.error; result = null; return; }
    error = "";
    result = answer;
  }
</script>

<Card title={ui.title} class="mb-4">
  <div class={tw.hint}>{ui.intro}</div>
</Card>

<div class={tw.grid2}>
  <div class={tw.card}>
    <div class={tw.cardTitle}>{ui.questionTitle}</div>
    <div class={tw.promptWrap}>{question?.instruction ?? ui.emptyInstruction}</div>
    <SelectField
      id="assessment-addressing-choice"
      label={ui.choiceLabel}
      bind:value={selectedMode}
      options={addressingModeChoices}
    />
    <div class={tw.btnRow}>
      <PrimaryButton label={ui.generate} onclick={generate} />
      <button type="button" class={tw.btn} onclick={run}>{ui.run}</button>
    </div>
    <div class={tw.sep}></div>
    <div class={tw.cardTitle}>{ui.cpuTitle}</div>
    <div class={tw.row2}>
      <Field id="assessment-rax" label={ui.fields.rax}><input id="assessment-rax" bind:value={rax} /></Field>
      <Field id="assessment-bx" label={ui.fields.bx}><input id="assessment-bx" bind:value={bx} /></Field>
      <Field id="assessment-di" label={ui.fields.di}><input id="assessment-di" bind:value={di} /></Field>
      <Field id="assessment-ds" label={ui.fields.ds} error={error}>
        <input id="assessment-ds" bind:value={ds} />
      </Field>
    </div>
  </div>

  <div class={tw.card}>
    <div class={tw.cardTitle}>{ui.familyTitle}</div>
    <div class={tw.regFamily}>
      {#each family.slice(0, 3) as register (register.name)}
        {#if register.transition}<div class={tw.regDown}>{register.transition}</div>{/if}
        <RegisterLayer name={register.name} width={register.width} note={register.note} />
      {/each}
      <div class={tw.regSplit}>
        {#each family.slice(3) as register (register.name)}
          <RegisterLayer name={register.name} width={register.width} note={register.note} />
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
      <div
        class="{tw.mcBanner} {result.grade.tone === 'ok' ? tw.mcOk : tw.mcBad}"
      >{result.grade.message}</div>
      <div class={tw.hint}>{ui.gradeHint}</div>
    {/if}
  </div>
  <VisualizationPane
    title={ui.executionTitle}
    steps={result?.steps ?? []}
    open={result !== null}
    idleHint="Run to visualize the addressing steps."
  />
</div>

<div class={tw.card}>
  <div class={tw.cardTitle}>{ui.registerTitle}</div>
  {#if result}
    <div class={tw.promptWrap}>{ui.raxTransition(result.beforeRax, result.afterRax)}</div>
    <div class={tw.widthMap}>
      {#each result.registerParts as part (part.name)}
        <div class={tw.widthCell}>
          <div class="text-[10px] text-ink-dim">
            {ui.partName(part.name, part.width)}
          </div>
          <div class="font-mono text-xs font-bold">
            {ui.valueTransition(part.before, part.after)}
          </div>
        </div>
      {/each}
    </div>
  {/if}
</div>
