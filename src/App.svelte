<script lang="ts">
  import {
    paneDefinitions,
    paneGroupCatalog,
    paneLabels,
    type PaneId,
  } from "@lib/registries/panes";
  import BackToTopButton from "@lib/ui/BackToTopButton.svelte";
  import ContentPane from "@lib/ui/ContentPane.svelte";
  import PaneNavigation from "@lib/ui/PaneNavigation.svelte";
  import StudyHeader from "@lib/ui/StudyHeader.svelte";

  let activePane = $state<PaneId>("p-unit");
  const activeLabel = $derived(paneLabels[activePane]);
  const activeGroupLabel = $derived(
    paneGroupCatalog.find(
      (group) =>
        paneDefinitions.find((pane) => pane.id === activePane)?.group === group.id,
    )?.label ?? "",
  );

  function selectPane(id: PaneId): void {
    activePane = id;
  }
</script>

<div class="min-h-dvh bg-canvas">
  <div class="sticky top-0 z-30">
    <StudyHeader {activeLabel} />
  </div>

  <div class="study:grid study:grid-cols-[17.5rem_minmax(0,1fr)]">
    <div class="study:sticky study:top-14 study:self-start">
      <PaneNavigation panes={paneDefinitions} activePane={activePane} onSelect={selectPane} />
    </div>

    <main class="mx-auto w-full max-w-[1180px] px-5 py-5 max-study:px-3 max-study:py-3 narrow:px-2.5">
      <div class="mb-5 hidden items-end justify-between gap-3 border-b border-line/60 pb-3 study:flex">
        <h2 class="text-lg font-semibold tracking-tight text-ink">{activeLabel}</h2>
        <span class="rounded-full border border-accent/30 bg-accent-soft px-2.5 py-1 text-[11px] uppercase tracking-[0.08em] text-accent">
          {activeGroupLabel}
        </span>
      </div>

      {#each paneDefinitions as pane (pane.id)}
        <ContentPane id={pane.id} active={activePane === pane.id}>
          <pane.component />
        </ContentPane>
      {/each}
    </main>
  </div>
</div>

<BackToTopButton />
