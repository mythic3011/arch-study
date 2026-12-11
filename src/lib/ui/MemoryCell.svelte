<script lang="ts">
  import { tw } from "@lib/ui/tw";

  interface Props {
    address: string;
    value: string;
    role?: string;
    /** Plain cell for quiz grids; default is the highlighted lane cell. */
    plain?: boolean;
  }

  let { address, value, role, plain = false }: Props = $props();
</script>

{#if plain}
  <div class={tw.fakeBox}>
    <div class="font-mono text-[13px] text-ink-muted">{address}</div>
    <div class="mt-1 font-mono text-xl font-bold">{value}</div>
  </div>
{:else}
  <div class={tw.memCell}>
    <div class={tw.memAddr}>{address}</div>
    <div class={tw.memByte}>{value}</div>
    {#if role}<div class={tw.memRole}>{role}</div>{/if}
  </div>
{/if}
