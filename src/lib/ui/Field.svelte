<script lang="ts">
  import { tw } from "@lib/ui/tw";

  interface Props {
    id: string;
    label: string;
    error?: string;
    children: import("svelte").Snippet;
  }

  let { id, label, error = "", children }: Props = $props();
</script>

<div class={tw.field}>
  <label for={id}>{label}</label>
  {@render children()}
  {#if error}<p class={tw.err}>{error}</p>{/if}
</div>
