<script lang="ts">
  interface Props {
    active?: boolean;
    id: string;
    children?: import("svelte").Snippet;
  }

  let { active = false, id, children }: Props = $props();
</script>

<div class="pane" class:on={active} {id}>
  {@render children?.()}
</div>
