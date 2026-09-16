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
  class="border-b border-line/90 bg-surface/75 px-4 py-3 shadow-shell backdrop-blur-xl study:h-[calc(100dvh-3.5rem)] study:overflow-y-auto study:border-r study:border-b-0 study:px-3 study:py-4 max-study:px-2.5 max-study:py-2.5"
  aria-label={studyShell.navigationLabel}
>
  <div class="flex flex-col gap-3 study:gap-3.5">
    {#each groups as group (group.id)}
      <section class="rounded-xl border border-line/80 bg-canvas/50 p-2.5 shadow-shell study:p-3">
        <h2 class="mb-2 px-1 text-[10px] font-semibold uppercase tracking-[0.1em] text-ink-dim">
          {group.label}
        </h2>
        <div class="flex flex-wrap gap-1.5 study:flex-col study:flex-nowrap">
          {#each group.panes as pane (pane.id)}
            <NavButton label={pane.label} active={activePane === pane.id} onclick={() => activatePane(pane.id)} />
          {/each}
        </div>
      </section>
    {/each}
  </div>
</nav>
