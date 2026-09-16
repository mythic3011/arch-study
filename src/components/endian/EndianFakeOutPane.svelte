<script lang="ts">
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

<div class="card" style="margin-bottom:1rem">
  <div class="card-title">{content.introTitle}</div><div class="hint">{content.intro}</div>
</div>
<div class="grid2">
  <div class="card">
    <div class="card-title">{content.quizTitle}</div>
    <div class="instr-display">{question?.prompt ?? endianMessages.emptyQuestion}</div>
    {#if question?.visual.kind === "memory"}<div class="fake-memory-grid">{#each question.visual.cells as cell (cell.address)}<div class="fake-memory-box"><div class="a">{cell.address}</div><div class="v">{cell.value}</div></div>{/each}</div>
    {:else if question?.visual.kind === "hint"}<div class="hint">{question.visual.text}</div>{/if}
    <div class="field" style="margin-top:.75rem"><label for="ef-answer">{content.answerLabel}</label><select id="ef-answer" bind:value={selected}><option value="">{endianMessages.emptyAnswer}</option>{#each question?.options ?? [] as answer, index (answer.label + ":" + (answer.correct ? "correct" : "option") + ":" + index)}<option value={index}>{answer.label}</option>{/each}</select></div>
    <div class="btn-row"><button class="btn primary" onclick={generate}>{content.generate}</button><button class="btn" onclick={check}>{content.check}</button></div>
  </div>
  <div class="card">
    <div class="card-title">{content.visualTitle}</div><div class="instr-display">{content.visualHeading}</div>
    <div class="memory-lane">{#each content.coreCells as cell, index (cell.address)}<div class="mem-cell"><div class="mem-addr">{cell.address}</div><div class="mem-byte">{cell.value}</div><div class="mem-role">{cell.role}</div></div>{#if index === 0}<div class="mem-arrow">+</div>{/if}{/each}</div>
    <div class="flow-arrow">{content.flow}</div><div class="reg-split endian-reg">{#each content.registerBytes as byte (byte.name)}<div class="reg-layer"><span>{byte.name}</span><b>{byte.value}</b><small>{byte.role}</small></div>{/each}</div>
    <div class="result" style="margin-top:.75rem"><div class="result-l">{content.result.label}</div><div class="result-v">{content.result.value}</div></div>
  </div>
</div>
<div class="card" style="margin-top:1rem"><div class="card-title">{content.whyTitle}</div><div class="grid3">{#each content.traps as trap (trap.label)}<div class="step done"><div class="step-l">{trap.label}</div><div class:bad={trap.bad} class="step-v">{trap.value}</div><div class="step-note">{trap.note}</div></div>{/each}</div></div>
<div class="card" style="margin-top:1rem"><div class="card-title">{content.comparisonTitle}</div><div class="grid2">{#each content.comparisons as comparison (comparison.title)}<div class="card"><div class="card-title">{comparison.title}</div><div class="terminal-box">{comparison.text}</div></div>{/each}</div></div>
<div class="card" style="margin-top:1rem"><div class="card-title">{content.explanationTitle}</div>{#if result}<div class="mc-banner" class:ok={result.status === "correct"} class:bad={result.status !== "correct"}>{result.banner}</div>{#if result.explanation}<div class="hint" style="white-space:pre-line">{result.explanation}</div>{/if}{/if}</div>
