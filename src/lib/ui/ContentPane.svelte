<script lang="ts">
  interface Props {
    active?: boolean;
    id: string;
    children?: import("svelte").Snippet;
  }

  let { active = false, id, children }: Props = $props();
</script>

<section class={active ? "block animate-pane-in motion-reduce:animate-none" : "hidden"} {id} aria-hidden={!active}>
  {@render children?.()}
</section>
