<script lang="ts">
  import { hardwareTaxonomy } from "@lib/registries/hardware";
</script>

<div class="card">
  <div class="card-title">{hardwareTaxonomy.title}</div>
  <div class="scroll-x">
    <table class="data">
      <thead>
        <tr>{#each hardwareTaxonomy.headers as header (header)}<th>{header}</th>{/each}</tr>
      </thead>
      <tbody>
        {#each hardwareTaxonomy.rows as row (row.term)}
          <tr>
            <td>{row.term}</td><td>{row.meaning}</td><td>{row.infrastructureAnalogy}</td><td>{row.example}</td>
          </tr>
        {/each}
      </tbody>
    </table>
  </div>
  <div class="hint">{hardwareTaxonomy.hint}</div>
</div>
