<script lang="ts">
  import { tw } from "@lib/ui/tw";

  interface Props {
    children: import("svelte").Snippet;
  }

  let { children }: Props = $props();
</script>

<div class={tw.hint}>{@render children()}</div>
