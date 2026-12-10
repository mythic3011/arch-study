<script lang="ts">
  import type { Snippet } from "svelte";
  import { tw } from "@lib/ui/tw";

  interface Props {
    rail: Snippet;
    primary: Snippet;
  }

  let { rail, primary }: Props = $props();
</script>

<div class={tw.workspace}>
  <div class={tw.rail}>{@render rail()}</div>
  <div class={tw.primary}>{@render primary()}</div>
</div>
