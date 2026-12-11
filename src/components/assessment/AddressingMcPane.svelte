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
  import Button from "@lib/ui/Button.svelte";
  import ButtonRow from "@lib/ui/ButtonRow.svelte";
  import Callout from "@lib/ui/Callout.svelte";
  import Card from "@lib/ui/Card.svelte";
  import ErrorText from "@lib/ui/ErrorText.svelte";
  import Grid from "@lib/ui/Grid.svelte";
  import McChoiceList from "@lib/ui/McChoiceList.svelte";
  import Metric from "@lib/ui/Metric.svelte";
  import PaneHint from "@lib/ui/PaneHint.svelte";
  import TextField from "@lib/ui/TextField.svelte";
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
  let editing = $state(false);
  let showFamily = $state(false);

  const modeChoices = addressingModeChoices.filter((item) => item.value !== "").map((item) => ({ id: String(item.value), label: item.label }));
  const selectedLabel = $derived(modeChoices.find((item) => item.id === selectedMode)?.label ?? "");
  const correctLabel = $derived(modeChoices.find((item) => item.id === question?.mode)?.label ?? "");
  const grade = $derived<"idle" | "ok" | "bad">(result === null ? "idle" : result.grade.tone);

  const destinationChange = $derived.by(() => {
    if (result === null || question === null) return null;
    const part = result.registerParts.find((candidate) => candidate.name === question?.destination);
    if (!part) throw new Error(`Destination ${question.destination} missing from register result`);
    return part;
  });

  function generate(): void {
    question = factory.create();
    selectedMode = "";
    result = null;
    error = "";
  }

  function pick(label: string): void {
    selectedMode = (modeChoices.find((item) => item.label === label)?.id ?? "") as AddressingMode | "";
  }

  function run(): void {
    if (!question) throw new Error("Check requires a generated question");
    for (const [label, value] of [[ui.fields.rax, rax], ["BX", bx], ["DI", di], ["DS", ds]] as const) {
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
  <PaneHint>{ui.intro}</PaneHint>
</Card>

<Card title={ui.questionTitle} class="mb-4">
  <div class="mb-1 text-[13px] text-ink-muted">{ui.stepInstruction}</div>
  <Callout variant="prompt">{question?.instruction ?? ui.emptyInstruction}</Callout>

  <div class="mb-1 mt-4 flex items-center justify-between gap-2">
    <div class="text-[13px] font-semibold text-ink">{ui.givenTitle}</div>
    <button type="button" class="min-h-9 cursor-pointer text-[13px] text-accent hover:underline" aria-expanded={editing} onclick={() => (editing = !editing)}>
      {editing ? ui.doneEditing : ui.editGiven}
    </button>
  </div>
  {#if editing}
    <div class={tw.row2}>
      <TextField id="assessment-rax" label={ui.fields.rax} bind:value={rax} />
      <TextField id="assessment-bx" label={ui.fields.bx} bind:value={bx} />
      <TextField id="assessment-di" label={ui.fields.di} bind:value={di} />
      <TextField id="assessment-ds" label={ui.fields.ds} bind:value={ds} error={error} />
    </div>
  {:else}
    <div class="grid grid-cols-2 gap-2 study:grid-cols-4">
      <Metric label={ui.fields.rax} value={rax} />
      <Metric label={ui.fields.bx} value={bx} />
      <Metric label={ui.fields.di} value={di} />
      <Metric label={ui.fields.ds} value={ds} />
    </div>
    <ErrorText {error} />
  {/if}

  <div class="mb-2 mt-5 text-[13px] font-semibold text-ink">{ui.choiceLabel}</div>
  <McChoiceList
    choices={modeChoices}
    selected={selectedLabel}
    {grade}
    isCorrect={(label) => label === correctLabel}
    onSelect={pick}
    ariaLabel={ui.choiceLabel}
  />
  <ButtonRow>
    <button type="button" class="{tw.btn} {tw.btnPrimary} disabled:cursor-not-allowed disabled:opacity-50" disabled={question === null} onclick={run}>{ui.run}</button>
    <Button label={ui.generate} onclick={generate} />
  </ButtonRow>
</Card>

{#if result}
  <div class="{tw.mcBanner} {result.grade.tone === 'ok' ? tw.mcOk : tw.mcBad} mb-4">{result.grade.message}</div>
  <Grid>
    <VisualizationPane title={ui.executionTitle} steps={result.steps} open={true} />
    <Card title={ui.registerTitle}>
      {#if destinationChange}
        <Callout variant="prompt">{ui.destinationTransition(destinationChange.name, destinationChange.before, destinationChange.after)}</Callout>
      {/if}
      <div class={tw.widthMap}>
        {#each result.registerParts as part (part.name)}
          <div class={tw.widthCell}>
            <div class="text-xs text-ink-muted">{ui.partName(part.name, part.width)}</div>
            <div class="font-mono text-xs font-bold">{ui.valueTransition(part.before, part.after)}</div>
          </div>
        {/each}
      </div>
      <PaneHint>{ui.gradeHint}</PaneHint>
    </Card>
  </Grid>
{/if}

<Card title={ui.familyTitle} class="mt-4">
  <button type="button" class="min-h-9 cursor-pointer text-[13px] text-accent hover:underline" aria-expanded={showFamily} onclick={() => (showFamily = !showFamily)}>
    {showFamily ? ui.hideFamily : ui.showFamily}
  </button>
  {#if showFamily}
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
    <Callout>{ui.familyHint}</Callout>
  {/if}
</Card>
