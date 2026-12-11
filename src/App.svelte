<script lang="ts">
  import {
    paneDefinitions,
    paneGroupCatalog,
    type PaneId,
  } from "@lib/registries/panes";
  import { loadLastPane, saveLastPane } from "@lib/last-pane";
  import ContentPane from "@lib/ui/ContentPane.svelte";
  import StudyShell from "@lib/ui/StudyShell.svelte";

  const storage = typeof localStorage === "undefined" ? undefined : localStorage;
  let activePane = $state<PaneId>(
    loadLastPane(storage, paneDefinitions.map((pane) => pane.id), "p-unit"),
  );

  const activeDefinition = $derived(
    paneDefinitions.find((pane) => pane.id === activePane) ?? paneDefinitions[0],
  );
  const activeLabel = $derived(activeDefinition.label);
  const activeGroupLabel = $derived(
    paneGroupCatalog.find((group) => group.id === activeDefinition.group)?.label ?? "",
  );
  const ActiveComponent = $derived(activeDefinition.component);

  function selectPane(id: PaneId): void {
    activePane = id;
    saveLastPane(storage, id);
  }
</script>

<StudyShell
  panes={paneDefinitions}
  {activePane}
  {activeLabel}
  {activeGroupLabel}
  onSelect={selectPane}
>
  {#key activePane}
    <ContentPane id={activePane}>
      <ActiveComponent />
    </ContentPane>
  {/key}
</StudyShell>
