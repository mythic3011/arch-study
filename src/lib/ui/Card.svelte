<script lang="ts">
  interface Props {
    title: string;
    children?: import("svelte").Snippet;
  }

  let { title, children }: Props = $props();
</script>

<div class="card">
  <div class="card-title">{title}</div>
  {@render children?.()}
</div>
