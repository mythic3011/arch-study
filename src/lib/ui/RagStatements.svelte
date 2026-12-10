<script lang="ts">
  interface Props {
    statements: readonly string[];
    title?: string;
  }

  let { statements, title = "Given — draw exactly this" }: Props = $props();

  type Kind = "resource" | "hold" | "wait";
  const groups: { kind: Kind; heading: string; edge: string }[] = [
    { kind: "resource", heading: "Resources", edge: "border-l-line-strong" },
    { kind: "hold", heading: "Holds  (resource → process)", edge: "border-l-ok-strong" },
    { kind: "wait", heading: "Waiting for  (process → resource)", edge: "border-l-warn-strong" },
  ];

  const kindOf = (line: string): Kind => (line.includes(" holds ") ? "hold" : line.includes(" waiting ") ? "wait" : "resource");
  const parts = (line: string): string[] => line.split(/\b([PR]\d+)\b/).filter((part) => part !== "");
  const isId = (part: string): boolean => /^[PR]\d+$/.test(part);
</script>

<div class="mb-4" aria-label={title}>
  <div class="mb-2 text-[13px] font-semibold text-ink">{title}</div>
  <div class="grid grid-cols-1 gap-2 study:grid-cols-3">
    {#each groups as group (group.kind)}
      {@const lines = statements.filter((line) => kindOf(line) === group.kind)}
      {#if lines.length > 0}
        <div class="step-lit rounded-r-md border border-l-4 border-line/80 px-3 py-2 {group.edge}">
          <div class="mb-1 text-xs font-semibold text-ink-muted">{group.heading}</div>
          <ul class="flex flex-col gap-1 text-sm text-ink">
            {#each lines as line (line)}
              <li>
                {#each parts(line) as part, i (i)}
                  {#if isId(part)}
                    <span class="rounded-sm bg-accent-soft px-1 font-mono text-[13px] font-bold">{part}</span>
                  {:else}{part}{/if}
                {/each}
              </li>
            {/each}
          </ul>
        </div>
      {/if}
    {/each}
  </div>
</div>
