<script lang="ts">
  import type { Snippet } from "svelte";
  import { tw } from "@lib/ui/tw";
  import { studyShell } from "@lib/registries/studyShell";

  interface Props {
    title: string;
    subtitle: string;
    /** Quick-rules body; omit to hide the toggle. */
    rules?: Snippet;
  }

  let { title, subtitle, rules }: Props = $props();
  let open = $state(false);
  const panelId = $props.id();
</script>

<header class={tw.pageHeader}>
  <h2 class={tw.pageTitle}>{title}</h2>
  <p class={tw.pageSubtitle}>{subtitle}</p>
  {#if rules}
    <div>
      <button
        type="button"
        class="min-h-11 cursor-pointer text-[13px] text-accent hover:underline"
        aria-expanded={open}
        aria-controls={panelId}
        onclick={() => (open = !open)}
      >
        {open ? studyShell.rules.hide : studyShell.rules.show}
      </button>
      {#if open}
        <div id={panelId} class={tw.pageRules}>{@render rules()}</div>
      {/if}
    </div>
  {/if}
</header>
