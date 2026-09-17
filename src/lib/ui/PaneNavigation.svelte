<script lang="ts">
  import { groupedPaneDefinitions, type PaneDefinition, type PaneId } from "@lib/registries/panes";
  import { studyShell } from "@lib/registries/studyShell";
  import NavButton from "./NavButton.svelte";

  interface Props {
    panes: readonly PaneDefinition[];
    activePane: PaneId;
    onSelect: (id: PaneId) => void;
  }

  let { panes, activePane, onSelect }: Props = $props();
  const groups = $derived(groupedPaneDefinitions(panes));

  const groupTone = [
    "text-accent",
    "text-secondary",
    "text-tertiary",
    "text-info",
    "text-ok-ink",
    "text-warn-ink",
    "text-bit-3-ink",
  ] as const;
</script>

<nav class="flex h-full min-h-0 flex-col" aria-label={studyShell.navigationLabel}>
  <div class="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 py-4">
    <div class="flex flex-col gap-4">
      {#each groups as group, index (group.id)}
        <section>
          <h2 class="mb-1.5 px-2 text-[10px] font-semibold uppercase tracking-[0.12em] {groupTone[index % groupTone.length]}">
            {group.label}
          </h2>
          <div class="flex flex-col gap-1">
            {#each group.panes as pane (pane.id)}
              <NavButton label={pane.label} active={activePane === pane.id} onclick={() => onSelect(pane.id)} />
            {/each}
          </div>
        </section>
      {/each}
    </div>
  </div>
</nav>
