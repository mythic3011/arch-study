<script lang="ts">
  import { tw } from "@lib/ui/tw";

  interface Props {
    title: string;
    children?: import("svelte").Snippet;
  }

  let { title, children }: Props = $props();
</script>

<div class={tw.card}>
  <div class={tw.cardTitle}>{title}</div>
  {@render children?.()}
</div>
