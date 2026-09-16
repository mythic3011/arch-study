<script lang="ts">
  interface Props {
    active?: boolean;
    label: string;
    onclick: () => void;
  }

  let { active = false, label, onclick }: Props = $props();
</script>

<button
  type="button"
  class="nav-btn"
  class:on={active}
  aria-pressed={active}
  aria-current={active ? "page" : undefined}
  {onclick}
>
  {label}
</button>
