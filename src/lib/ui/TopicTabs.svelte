<script lang="ts">
  import type { Component } from "svelte";

  import ModeToggle from "@lib/ui/ModeToggle.svelte";

  interface View {
    readonly id: string;
    readonly label: string;
    readonly component: Component;
  }

  interface Props {
    views: readonly View[];
  }

  let { views }: Props = $props();
  let activeId = $state<string | null>(null);

  const current = $derived(views.find((v) => v.id === activeId) ?? views[0]);
</script>

<ModeToggle options={views} value={current.id} onselect={(id) => (activeId = id)} />

{#key current.id}
  {@const View = current.component}
  <View />
{/key}
