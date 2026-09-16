<script lang="ts">
  interface Props {
    label: string;
    value: string;
    tone?: "ink" | "ok";
  }

  let { label, value, tone = "ink" }: Props = $props();
</script>

<div class="flex justify-between rounded border border-line bg-raised px-2 py-1">
  <span class="text-xs text-ink-dim">{label}</span>
  <span class="font-mono text-[13px] font-semibold {tone === 'ok' ? 'text-ok-ink' : 'text-ink'}">{value}</span>
</div>
