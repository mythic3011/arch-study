<script lang="ts">
  import { tw } from "@lib/ui/tw";
  import MemoryCell from "@lib/ui/MemoryCell.svelte";
  import StepCard from "@lib/ui/StepCard.svelte";

  import { RandomSource } from "@domain/shared/numbers";
  import { EndianFakeOutService, type EndianAnswerResult, type EndianQuestion } from "@domain/endian/EndianFakeOutService";
  import { endianContent as content, endianMessages, endianQuestionRanges, endianQuestionStrategies } from "@lib/registries/endian";
  import Button from "@lib/ui/Button.svelte";
  import ButtonRow from "@lib/ui/ButtonRow.svelte";
  import Callout from "@lib/ui/Callout.svelte";
  import Card from "@lib/ui/Card.svelte";
  import Grid from "@lib/ui/Grid.svelte";
  import PaneHint from "@lib/ui/PaneHint.svelte";
  import RegisterLayer from "@lib/ui/RegisterLayer.svelte";

  const service = new EndianFakeOutService(new RandomSource(), endianQuestionStrategies, endianQuestionRanges, endianMessages);
  let question = $state<EndianQuestion | null>(null);
  let selected = $state("");
  let result = $state<EndianAnswerResult | null>(null);

  function generate(): void { question = service.createQuestion(); selected = ""; result = null; }
  function check(): void { if (!question) { generate(); return; } result = service.answer(question, selected === "" ? null : Number(selected)); }
  $effect(() => { generate(); });
</script>

<Card title={content.introTitle} class="mb-4">
  <PaneHint>{content.intro}</PaneHint>
</Card>
<Grid>
  <Card title={content.quizTitle}>
    <Callout variant="code">{question?.prompt ?? endianMessages.emptyQuestion}</Callout>
    {#if question?.visual.kind === "memory"}<div class={tw.fakeGrid}>{#each question.visual.cells as cell (cell.address)}<MemoryCell plain address={cell.address} value={cell.value} />{/each}</div>
    {:else if question?.visual.kind === "hint"}{@const hint = question.visual.text}<PaneHint>{hint}</PaneHint>{/if}
    <div class={tw.field}><label for="ef-answer">{content.answerLabel}</label><select id="ef-answer" bind:value={selected}><option value="">{endianMessages.emptyAnswer}</option>{#each question?.options ?? [] as answer, index (answer.label + ":" + (answer.correct ? "correct" : "option") + ":" + index)}<option value={index}>{answer.label}</option>{/each}</select></div>
    <ButtonRow><Button variant="primary" label={content.generate} onclick={generate} /><Button label={content.check} onclick={check} /></ButtonRow>
  </Card>
  <Card title={content.visualTitle}>
    <Callout variant="code">{content.visualHeading}</Callout>
    <div class={tw.memoryLane}>{#each content.coreCells as cell, index (cell.address)}<MemoryCell address={cell.address} value={cell.value} role={cell.role} />{#if index === 0}<div class={tw.memArrow}>+</div>{/if}{/each}</div>
    <div class={tw.flowArrow}>{content.flow}</div><div class="{tw.regSplit}">{#each content.registerBytes as byte (byte.name)}<RegisterLayer name={byte.name} width={byte.value} note={byte.role} minHeight={true} />{/each}</div>
    <div class={tw.result}><div class={tw.resultL}>{content.result.label}</div><div class={tw.resultV}>{content.result.value}</div></div>
  </Card>
</Grid>
<Card title={content.whyTitle}><Grid cols={3}>{#each content.traps as trap (trap.label)}<StepCard label={trap.label} value={trap.value} note={trap.note} tone={trap.bad ? "bad" : "ink"} />{/each}</Grid></Card>
<Card title={content.comparisonTitle}><Grid>{#each content.comparisons as comparison (comparison.title)}<Card title={comparison.title}><Callout variant="terminal">{comparison.text}</Callout></Card>{/each}</Grid></Card>
<Card title={content.explanationTitle}>{#if result}<div class="{tw.mcBanner} {result.status === 'correct' ? tw.mcOk : tw.mcBad}">{result.banner}</div>{#if result.explanation}<div class="{tw.hint} whitespace-pre-line">{result.explanation}</div>{/if}{/if}</Card>
