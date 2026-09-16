<script lang="ts">
  import type { ResultContract } from "@lib/contracts/presentation";

  interface Props {
    result: ResultContract | null;
  }

  let { result }: Props = $props();
</script>

{#if result}
  <div
    class="animate-result-in motion-reduce:animate-none mt-3 rounded-md border px-3.5 py-2.5 {result.tone === 'bad' ? 'border-bad bg-bad' : 'border-ok-strong bg-ok'}"
  >
    <div class="text-[11px] {result.tone === 'bad' ? 'text-bad-ink' : 'text-ok-ink'}">{result.label}</div>
    <div class="font-mono text-[15px] font-semibold [overflow-wrap:anywhere] {result.tone === 'bad' ? 'text-bad-ink' : 'text-ok-ink'}">
      {result.value}
    </div>
    {#if result.note}
      <div class="mt-0.5 font-mono text-[11px] [overflow-wrap:anywhere] {result.tone === 'bad' ? 'text-bad-ink' : 'text-[#81c784]'}">
        {result.note}
      </div>
    {/if}
  </div>
{/if}
