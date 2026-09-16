<script lang="ts">
  import { tw } from "@lib/ui/tw";

  import { hardwareTaxonomy } from "@lib/registries/hardware";
</script>

<div class={tw.card}>
  <div class={tw.cardTitle}>{hardwareTaxonomy.title}</div>
  <div class={tw.scrollX}>
    <table class={tw.tableData}>
      <thead>
        <tr>{#each hardwareTaxonomy.headers as header (header)}<th class={tw.tableHead}>{header}</th>{/each}</tr>
      </thead>
      <tbody>
        {#each hardwareTaxonomy.rows as row (row.term)}
          <tr>
            <td class={tw.tableCell}>{row.term}</td><td class={tw.tableCell}>{row.meaning}</td><td class={tw.tableCell}>{row.infrastructureAnalogy}</td><td class={tw.tableCell}>{row.example}</td>
          </tr>
        {/each}
      </tbody>
    </table>
  </div>
  <div class={tw.hint}>{hardwareTaxonomy.hint}</div>
</div>
