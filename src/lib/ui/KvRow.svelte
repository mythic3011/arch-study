<script lang="ts">
  import Metric, { type MetricTone } from "@lib/ui/Metric.svelte";

  interface Props {
    label: string;
    value: string;
    tone?: MetricTone;
  }

  let { label, value, tone = "ink" }: Props = $props();
</script>

<Metric {label} {value} {tone} compact />
