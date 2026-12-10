<script lang="ts">
  import Card from "@lib/ui/Card.svelte";
  import DataTable from "@lib/ui/DataTable.svelte";
  import PaneHint from "@lib/ui/PaneHint.svelte";

  import { hardwareTaxonomy } from "@lib/registries/hardware";
</script>

<Card title={hardwareTaxonomy.title}>
  <DataTable headers={hardwareTaxonomy.headers} wide data={hardwareTaxonomy.rows.map((r) => [r.term, r.meaning, r.infrastructureAnalogy, r.example])} />
  <PaneHint>{hardwareTaxonomy.hint}</PaneHint>
</Card>
