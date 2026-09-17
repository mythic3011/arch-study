<script lang="ts">
  import { tw } from "@lib/ui/tw";

  export type MetricTone = "ink" | "ok" | "warn" | "bad" | "accent" | "secondary" | "tertiary" | "info";

  interface Props {
    label: string;
    value: string | number;
    tone?: MetricTone;
    /** Compact inline row (replaces KvRow). */
    compact?: boolean;
  }

  let { label, value, tone = "ink", compact = false }: Props = $props();

  const toneClass: Record<MetricTone, string> = {
    ink: tw.toneInk,
    ok: tw.toneOk,
    warn: tw.toneWarn,
    bad: tw.toneBad,
    accent: tw.toneAccent,
    secondary: tw.toneSecondary,
    tertiary: tw.toneTertiary,
    info: tw.toneInfo,
  };
</script>

{#if compact}
  <div class={tw.kv}>
    <span class={tw.kvLabel}>{label}</span>
    <span class="{tw.kvValue} {toneClass[tone]}">{value}</span>
  </div>
{:else}
  <div class={tw.metric}>
    <div class={tw.metricL}>{label}</div>
    <div class="{tw.metricV} {toneClass[tone]}">{value}</div>
  </div>
{/if}
