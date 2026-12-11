<script lang="ts">
  import { tw } from "@lib/ui/tw";

  interface Props {
    name: string;
    width: string;
    note: string;
    minHeight?: boolean;
  }

  let { name, width, note, minHeight = false }: Props = $props();
</script>

<div class="{tw.regLayer} {minHeight ? 'min-h-[72px]' : ''}">
  <span class="font-mono font-bold">{name}</span>
  <b class="font-mono text-[11px] text-ok-ink">{width}</b>
  <small class="text-[13px] text-ink-muted">{note}</small>
</div>
