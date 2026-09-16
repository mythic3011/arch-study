<script lang="ts">
  import { tw } from "@lib/ui/tw";

  interface Props {
    label: string;
    value: string | number;
    tone?: "ink" | "ok" | "warn";
  }

  let { label, value, tone = "ink" }: Props = $props();
  const toneClass = {
    ink: "text-ink",
    ok: "text-ok-ink",
    warn: "text-warn-ink",
  } as const;
</script>

<div class={tw.metric}>
  <div class={tw.metricL}>{label}</div>
  <div class="{tw.metricV} {toneClass[tone]}">{value}</div>
</div>
