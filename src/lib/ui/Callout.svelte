<script lang="ts">
  import type { Snippet } from "svelte";
  import { tw } from "@lib/ui/tw";

  export type CalloutVariant = "hint" | "code" | "prompt" | "terminal";

  interface Props {
    /** hint = note box, code = one-line instruction/formula, prompt = question text, terminal = pre-wrapped output. */
    variant?: CalloutVariant;
    children: Snippet;
  }

  let { variant = "hint", children }: Props = $props();

  const variantClass: Record<CalloutVariant, string> = {
    hint: tw.hint,
    code: tw.instr,
    prompt: tw.promptWrap,
    terminal: tw.terminal,
  };
</script>

<div class={variantClass[variant]}>{@render children()}</div>
