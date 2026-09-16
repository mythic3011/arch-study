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

<StudyHeader />
<PaneNavigation panes={paneDefinitions} activePane={activePane} onSelect={selectPane} />

<div class="content">
  {#each paneDefinitions as pane (pane.id)}
    <ContentPane id={pane.id} active={activePane === pane.id}>
      <pane.component />
    </ContentPane>
  {/each}
</div>

<BackToTopButton />
