<script lang="ts">
  import { tw } from "@lib/ui/tw";

  interface Props {
    error?: string;
  }

  let { error = "" }: Props = $props();
</script>

{#if error}
  <div class={tw.err}>{error}</div>
{/if}
