<script lang="ts">
  import type { Snippet } from "svelte";
  import { tw } from "@lib/ui/tw";

  interface Props {
    cols?: 2 | 3;
    /** Extra classes, e.g. mt-4. */
    class?: string;
    children: Snippet;
  }

  let { cols = 2, class: className = "", children }: Props = $props();
</script>

<div class="{cols === 3 ? tw.grid3 : tw.grid2} {className}">{@render children()}</div>
