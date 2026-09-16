<script lang="ts">
  interface Props {
    active?: boolean;
    id: string;
    children?: import("svelte").Snippet;
  }

  let { active = false, id, children }: Props = $props();
</script>

<div class="pane" class:on={active} {id} aria-hidden={!active}>
  {@render children?.()}
</div>
