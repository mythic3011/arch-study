<script lang="ts">
  import { tw } from "@lib/ui/tw";

  interface Props {
    title: string;
    intro: string;
  }

  let { title, intro }: Props = $props();
</script>

<div class="{tw.card} mb-4">
  <div class={tw.cardTitle}>{title}</div>
  <div class={tw.hint}>{intro}</div>
</div>
