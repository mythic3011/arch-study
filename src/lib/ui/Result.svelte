<script lang="ts">
  import type { ResultContract } from "@lib/contracts/presentation";

  interface Props {
    result: ResultContract | null;
  }

  let { result }: Props = $props();
</script>

{#if result}
  <div class="result motion-result" class:err={result.tone === "bad"}>
    <div class="result-l">{result.label}</div>
    <div class="result-v">{result.value}</div>
    {#if result.note}
      <div class="result-n">{result.note}</div>
    {/if}
  </div>
{/if}
