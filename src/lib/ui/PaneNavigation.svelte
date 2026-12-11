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

  /** Groups the user has toggled by hand; the active pane's group is always open. */
  let manual = $state<Record<string, boolean>>({});
  const activeGroupId = $derived(groups.find((g) => g.panes.some((p) => p.id === activePane))?.id);

  const hiddenKey = "arch-study.nav-hidden-groups";

  function readHidden(): string[] {
    try {
      const raw = localStorage.getItem(hiddenKey);
      const parsed: unknown = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed.filter((v): v is string => typeof v === "string") : [];
    } catch {
      return [];
    }
  }

  let hidden = $state<string[]>(readHidden());

  function setHidden(next: string[]): void {
    hidden = next;
    try {
      localStorage.setItem(hiddenKey, JSON.stringify(next));
    } catch {
      /* ignore quota / private mode */
    }
  }

  const visibleGroups = $derived(groups.filter((g) => !hidden.includes(g.id) || g.id === activeGroupId));
  const hiddenGroups = $derived(groups.filter((g) => hidden.includes(g.id) && g.id !== activeGroupId));

  let query = $state("");
  let cursor = $state(0);

  const matches = $derived.by(() => {
    const q = query.trim().toLowerCase();
    if (q === "") return [];
    const terms = q.split(/\s+/);
    return groups
      .flatMap((g) => g.panes.map((pane) => ({ pane, groupLabel: g.label })))
      .filter(({ pane, groupLabel }) => {
        const hay = `${pane.label} ${groupLabel}`.toLowerCase();
        return terms.every((t) => hay.includes(t));
      })
      .sort((a, b) => {
        const as = a.pane.label.toLowerCase().startsWith(q) ? 0 : 1;
        const bs = b.pane.label.toLowerCase().startsWith(q) ? 0 : 1;
        return as - bs;
      });
  });

  function choose(id: PaneId): void {
    query = "";
    cursor = 0;
    onSelect(id);
  }

  function onSearchKeydown(event: KeyboardEvent): void {
    if (event.key === "ArrowDown" && matches.length > 0) {
      event.preventDefault();
      cursor = (cursor + 1) % matches.length;
    } else if (event.key === "ArrowUp" && matches.length > 0) {
      event.preventDefault();
      cursor = (cursor - 1 + matches.length) % matches.length;
    } else if (event.key === "Enter" && matches[cursor]) {
      event.preventDefault();
      choose(matches[cursor].pane.id);
    } else if (event.key === "Escape" && query !== "") {
      event.preventDefault();
      event.stopPropagation();
      query = "";
    }
  }

  function isOpen(id: string): boolean {
    return manual[id] ?? id === activeGroupId;
  }
</script>

<nav class="flex h-full min-h-0 flex-col" aria-label={studyShell.navigationLabel}>
  <div class="relative shrink-0 border-b border-line-soft px-3 py-2.5">
    <label class="sr-only" for="pane-search">Search topics</label>
    <input
      id="pane-search"
      type="search"
      role="combobox"
      autocomplete="off"
      placeholder="Search topics…"
      aria-expanded={query.trim() !== ""}
      aria-controls="pane-search-results"
      aria-activedescendant={matches[cursor] ? `pane-search-opt-${matches[cursor].pane.id}` : undefined}
      bind:value={query}
      oninput={() => (cursor = 0)}
      onkeydown={onSearchKeydown}
    />
    {#if query.trim() !== ""}
      <ul
        id="pane-search-results"
        role="listbox"
        aria-label="Matching topics"
        class="card-lit absolute inset-x-3 top-full z-50 mt-1 max-h-72 overflow-y-auto rounded-lg border p-1 shadow-float"
      >
        {#each matches as m, i (m.pane.id)}
          <li
            id="pane-search-opt-{m.pane.id}"
            role="option"
            aria-selected={i === cursor}
          >
            <button
              type="button"
              tabindex="-1"
              class="flex w-full cursor-pointer flex-col rounded-md px-2.5 py-1.5 text-left text-xs hover:bg-raised {i === cursor ? 'bg-accent-soft' : ''}"
              onmouseenter={() => (cursor = i)}
              onclick={() => choose(m.pane.id)}
            >
              <span class="font-medium text-ink">{m.pane.label}</span>
              <span class="text-ink-dim">{m.groupLabel}</span>
            </button>
          </li>
        {:else}
          <li class="px-2.5 py-2 text-[13px] text-ink-muted" role="presentation">No matching topics</li>
        {/each}
      </ul>
    {/if}
  </div>
  <div class="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 py-4">
    <div class="flex flex-col gap-2">
      {#each visibleGroups as group (group.id)}
        {@const index = groups.findIndex((g) => g.id === group.id)}
        <section class="rounded-lg border border-line-soft bg-surface">
          <div class="flex items-center">
            <button
              type="button"
              class="flex min-h-9 min-w-0 flex-1 cursor-pointer items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs font-semibold hover:bg-raised {groupTone[index % groupTone.length]}"
              aria-expanded={isOpen(group.id)}
              aria-controls="nav-group-{group.id}"
              onclick={() => (manual[group.id] = !isOpen(group.id))}
            >
              <span>{group.label}</span>
              <span class="text-ink-dim" aria-hidden="true">{isOpen(group.id) ? "−" : "+"}</span>
            </button>
            {#if group.id !== activeGroupId}
              <button
                type="button"
                class="mr-1 inline-flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-md text-ink-dim hover:bg-raised hover:text-ink"
                aria-label="Hide {group.label}"
                title="Hide group"
                onclick={() => setHidden([...hidden, group.id])}
              >×</button>
            {/if}
          </div>
          {#if isOpen(group.id)}
            <div id="nav-group-{group.id}" class="flex flex-col gap-1 border-t border-line-soft p-1.5">
              {#each group.panes as pane (pane.id)}
                <NavButton label={pane.label} active={activePane === pane.id} onclick={() => onSelect(pane.id)} />
              {/each}
            </div>
          {/if}
        </section>
      {/each}
    </div>
    {#if hiddenGroups.length > 0}
      <div class="mt-3 border-t border-line-soft pt-3">
        <p class="mb-1.5 px-2 text-[13px] font-semibold text-ink-muted">Hidden groups</p>
        <div class="flex flex-col gap-1">
          {#each hiddenGroups as group (group.id)}
            <button
              type="button"
              class="flex min-h-9 w-full cursor-pointer items-center justify-between rounded-md px-2.5 py-1.5 text-left text-xs text-ink-muted hover:bg-raised"
              aria-label="Show {group.label}"
              onclick={() => setHidden(hidden.filter((id) => id !== group.id))}
            >
              <span>{group.label}</span>
              <span aria-hidden="true">Show</span>
            </button>
          {/each}
        </div>
      </div>
    {/if}
  </div>
</nav>
