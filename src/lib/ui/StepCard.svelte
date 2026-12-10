<script lang="ts">
  import { tw } from "@lib/ui/tw";

  interface Props {
    label: string;
    value: string;
    note?: string;
    tone?: "ink" | "bad";
  }

  let { label, value, note, tone = "ink" }: Props = $props();
</script>

<div class={tw.step}>
  <div class={tw.stepL}>{label}</div>
  <div class="{tw.stepV} {tone === 'bad' ? 'text-bad-ink' : 'text-ink'}">{value}</div>
  {#if note}<div class={tw.stepNote}>{note}</div>{/if}
</div>
