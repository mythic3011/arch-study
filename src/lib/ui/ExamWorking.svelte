<script lang="ts">
  import type { WrongAnswer } from "@domain/assessment/exam-session";
  import { tw } from "./tw";

  let { wrong }: { wrong: readonly WrongAnswer[] } = $props();
</script>

<div class={tw.hint} role="note" aria-label="Review of wrong answers">
  <p class="mb-1.5 font-semibold text-bad-ink">Review ({wrong.length} wrong)</p>
  <ul class="flex flex-col gap-1.5">
    {#each wrong as w (w.label)}
      <li class="[overflow-wrap:anywhere]">
        <span class="text-ink">{w.label}</span>:
        your answer <span class="font-mono text-bad-ink">{w.given}</span>, expected
        <span class="font-mono font-semibold text-ok-ink">{w.expected}</span>
      </li>
    {/each}
  </ul>
</div>
