<script lang="ts">
  import { tw } from "@lib/ui/tw";

  interface Props {
    title: string;
    /** Extra classes on the card shell (e.g. mb-4). */
    class?: string;
    children?: import("svelte").Snippet;
  }

  let { title, class: className = "", children }: Props = $props();
</script>

<div class="{tw.card} {className}">
  <div class="{tw.cardTitle} border-b border-line/70 pb-2">{title}</div>
  {@render children?.()}
</div>
