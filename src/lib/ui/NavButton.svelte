<script lang="ts">
  interface Props {
    active?: boolean;
    label: string;
    onclick: () => void;
  }

  let { active = false, label, onclick }: Props = $props();

  const baseClass =
    "inline-flex min-h-10 w-full items-center justify-start rounded-lg border border-transparent bg-transparent px-3 py-2 text-left text-[13px] text-ink-muted transition duration-150 ease-study touch-manipulation hover:border-line hover:bg-raised hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent motion-reduce:transform-none";
  const activeClass =
    "border-accent/70 bg-accent-fill text-accent-ink shadow-chip ring-1 ring-secondary/30 hover:border-accent hover:bg-accent-fill hover:text-accent-ink";
</script>

<button
  type="button"
  class="{baseClass} {active ? activeClass : ''}"
  aria-pressed={active}
  aria-current={active ? "page" : undefined}
  {onclick}
>
  {label}
</button>
