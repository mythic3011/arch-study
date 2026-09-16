<script lang="ts">
  import { paneDefinitions, type PaneId } from "@lib/registries/panes";
  import BackToTopButton from "@lib/ui/BackToTopButton.svelte";
  import ContentPane from "@lib/ui/ContentPane.svelte";
  import PaneNavigation from "@lib/ui/PaneNavigation.svelte";
  import StudyHeader from "@lib/ui/StudyHeader.svelte";

  let activePane = $state<PaneId>("p-unit");

  function selectPane(id: PaneId): void {
    activePane = id;
  }
</script>

<div class="sticky top-0 z-30">
  <StudyHeader />
  <PaneNavigation panes={paneDefinitions} activePane={activePane} onSelect={selectPane} />
</div>

<main class="mx-auto w-full max-w-[1180px] px-6 py-5 max-study:px-3 max-study:py-3 narrow:px-2.5">
  {#each paneDefinitions as pane (pane.id)}
    <ContentPane id={pane.id} active={activePane === pane.id}>
      <pane.component />
    </ContentPane>
  {/each}
</main>

<BackToTopButton />
