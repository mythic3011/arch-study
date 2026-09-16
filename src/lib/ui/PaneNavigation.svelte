<script lang="ts">
  import type { PaneDefinition, PaneId } from "@lib/registries/panes";
  import { studyShell } from "@lib/registries/studyShell";
  import { scrollToPageTop } from "./motion";
  import NavButton from "./NavButton.svelte";

  interface Props {
    panes: readonly PaneDefinition[];
    activePane: PaneId;
    onSelect: (id: PaneId) => void;
  }

  let { panes, activePane, onSelect }: Props = $props();

  function activatePane(id: PaneId): void {
    onSelect(id);
    scrollToPageTop();
  }
</script>

<nav class="nav" aria-label={studyShell.navigationLabel}>
  {#each panes as pane (pane.id)}
    <NavButton label={pane.label} active={activePane === pane.id} onclick={() => activatePane(pane.id)} />
  {/each}
</nav>
