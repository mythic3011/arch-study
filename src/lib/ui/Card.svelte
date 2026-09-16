<script lang="ts">
  interface Props {
    title: string;
    children?: import("svelte").Snippet;
  }

  let { title, children }: Props = $props();
</script>

<div class="card min-w-0 rounded-xl border border-line bg-surface px-5 py-4 max-study:rounded-[10px] max-study:p-3.5">
  <div class="mb-3 text-[11px] uppercase tracking-[0.06em] text-ink-dim">{title}</div>
  {@render children?.()}
</div>
