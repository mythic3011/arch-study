<script lang="ts">
  import type { Snippet } from "svelte";
  import { tw } from "@lib/ui/tw";

  let { children }: { children: Snippet } = $props();
</script>

<div class={tw.btnRow}>{@render children()}</div>
