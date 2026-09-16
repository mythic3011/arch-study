<script lang="ts">
  import { tw } from "@lib/ui/tw";

  import { RandomSource } from "@domain/shared/numbers";
  import { EndianFakeOutService, type EndianAnswerResult, type EndianQuestion } from "@domain/endian/EndianFakeOutService";
  import { endianContent as content, endianMessages, endianQuestionRanges, endianQuestionStrategies } from "@lib/registries/endian";

  const service = new EndianFakeOutService(new RandomSource(), endianQuestionStrategies, endianQuestionRanges, endianMessages);
  let question = $state<EndianQuestion | null>(null);
  let selected = $state("");
  let result = $state<EndianAnswerResult | null>(null);

  function generate(): void { question = service.createQuestion(); selected = ""; result = null; }
  function check(): void { if (!question) { generate(); return; } result = service.answer(question, selected === "" ? null : Number(selected)); }
  $effect(() => { generate(); });
</script>

<div class="{tw.card} mb-4">
  <div class={tw.cardTitle}>{content.introTitle}</div><div class={tw.hint}>{content.intro}</div>
</div>
<div class={tw.grid2}>
  <div class={tw.card}>
    <div class={tw.cardTitle}>{content.quizTitle}</div>
    <div class={tw.instr}>{question?.prompt ?? endianMessages.emptyQuestion}</div>
    {#if question?.visual.kind === "memory"}<div class={tw.fakeGrid}>{#each question.visual.cells as cell (cell.address)}<div class={tw.fakeBox}><div class="font-mono text-[11px] text-ink-dim">{cell.address}</div><div class="mt-1 font-mono text-xl font-bold">{cell.value}</div></div>{/each}</div>
    {:else if question?.visual.kind === "hint"}<div class={tw.hint}>{question.visual.text}</div>{/if}
    <div class={tw.field}><label for="ef-answer">{content.answerLabel}</label><select id="ef-answer" bind:value={selected}><option value="">{endianMessages.emptyAnswer}</option>{#each question?.options ?? [] as answer, index (answer.label + ":" + (answer.correct ? "correct" : "option") + ":" + index)}<option value={index}>{answer.label}</option>{/each}</select></div>
    <div class={tw.btnRow}><button class="{tw.btn} {tw.btnPrimary}" onclick={generate}>{content.generate}</button><button class={tw.btn} onclick={check}>{content.check}</button></div>
  </div>
  <div class={tw.card}>
    <div class={tw.cardTitle}>{content.visualTitle}</div><div class={tw.instr}>{content.visualHeading}</div>
    <div class={tw.memoryLane}>{#each content.coreCells as cell, index (cell.address)}<div class={tw.memCell}><div class={tw.memAddr}>{cell.address}</div><div class={tw.memByte}>{cell.value}</div><div class={tw.memRole}>{cell.role}</div></div>{#if index === 0}<div class={tw.memArrow}>+</div>{/if}{/each}</div>
    <div class={tw.flowArrow}>{content.flow}</div><div class="{tw.regSplit}">{#each content.registerBytes as byte (byte.name)}<div class="{tw.regLayer} min-h-[72px]"><span class="font-mono font-bold">{byte.name}</span><b class="font-mono text-[11px] text-ok-ink">{byte.value}</b><small class="text-[10px] text-ink-dim">{byte.role}</small></div>{/each}</div>
    <div class={tw.result}><div class={tw.resultL}>{content.result.label}</div><div class={tw.resultV}>{content.result.value}</div></div>
  </div>
</div>
<div class={tw.card}><div class={tw.cardTitle}>{content.whyTitle}</div><div class={tw.grid3}>{#each content.traps as trap (trap.label)}<div class={tw.step}><div class={tw.stepL}>{trap.label}</div><div class="{tw.stepV} {trap.bad ? 'text-bad-ink' : 'text-ink'}">{trap.value}</div><div class={tw.stepNote}>{trap.note}</div></div>{/each}</div></div>
<div class={tw.card}><div class={tw.cardTitle}>{content.comparisonTitle}</div><div class={tw.grid2}>{#each content.comparisons as comparison (comparison.title)}<div class={tw.card}><div class={tw.cardTitle}>{comparison.title}</div><div class={tw.terminal}>{comparison.text}</div></div>{/each}</div></div>
<div class={tw.card}><div class={tw.cardTitle}>{content.explanationTitle}</div>{#if result}<div class="{tw.mcBanner} {result.status === 'correct' ? tw.mcOk : tw.mcBad}">{result.banner}</div>{#if result.explanation}<div class="{tw.hint} whitespace-pre-line">{result.explanation}</div>{/if}{/if}</div>
