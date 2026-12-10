<script lang="ts">
  import type { Snippet } from "svelte";
  import { tw } from "@lib/ui/tw";

  interface Props {
    /** Plain-text label; use `children` for richer content. */
    label?: string;
    variant?: "default" | "primary";
    disabled?: boolean;
    onclick?: (event: MouseEvent) => void;
    children?: Snippet;
  }

  let { label, variant = "default", disabled = false, onclick, children }: Props = $props();
</script>

<button
  type="button"
  class="{tw.btn} {variant === 'primary' ? tw.btnPrimary : tw.btnDefault}"
  {disabled}
  {onclick}
>
  {#if children}{@render children()}{:else}{label}{/if}
</button>
