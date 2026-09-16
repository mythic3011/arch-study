<script lang="ts">
  import { groupedPaneDefinitions, type PaneDefinition, type PaneId } from "@lib/registries/panes";
  import { studyShell } from "@lib/registries/studyShell";
  import { scrollToPageTop } from "./motion";
  import NavButton from "./NavButton.svelte";

  interface Props {
    panes: readonly PaneDefinition[];
    activePane: PaneId;
    onSelect: (id: PaneId) => void;
  }

  let { panes, activePane, onSelect }: Props = $props();
  const groups = $derived(groupedPaneDefinitions(panes));

  function activatePane(id: PaneId): void {
    onSelect(id);
    scrollToPageTop();
  }
</script>

<nav
  class="border-b border-line bg-surface/90 px-6 py-2 backdrop-blur-md max-study:px-2.5 max-study:py-2"
  aria-label={studyShell.navigationLabel}
>
  <div class="flex flex-col gap-2">
    {#each groups as group (group.id)}
      <div class="flex min-w-0 flex-wrap items-center gap-2">
        <h2 class="w-[6.5rem] shrink-0 text-[10px] font-semibold uppercase tracking-[0.08em] text-ink-dim">
          {group.label}
        </h2>
        <div class="flex min-w-0 flex-wrap gap-0.5">
          {#each group.panes as pane (pane.id)}
            <NavButton label={pane.label} active={activePane === pane.id} onclick={() => activatePane(pane.id)} />
          {/each}
        </div>
      </div>
    {/each}
  </div>
</nav>
