<script lang="ts">
  interface Props {
    active?: boolean;
    id: string;
    children?: import("svelte").Snippet;
  }

  let { active = false, id, children }: Props = $props();
</script>

<section class="pane" class:on={active} {id} aria-hidden={!active}>
  {@render children?.()}
</section>
