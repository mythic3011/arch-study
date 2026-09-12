<script lang="ts">
  interface Props {
    active?: boolean;
    label: string;
    onclick: () => void;
  }

  let { active = false, label, onclick }: Props = $props();
</script>

<button class="nav-btn" class:on={active} {onclick}>{label}</button>
