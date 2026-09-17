<script lang="ts">
  interface Props {
    id: string;
    children?: import("svelte").Snippet;
  }

  let { id, children }: Props = $props();
</script>

<section class="animate-pane-in motion-reduce:animate-none" {id}>
  {@render children?.()}
</section>
