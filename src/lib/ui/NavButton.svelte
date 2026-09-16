<script lang="ts">
  interface Props {
    active?: boolean;
    label: string;
    onclick: () => void;
  }

  let { active = false, label, onclick }: Props = $props();

  const baseClass =
    "inline-flex min-h-9 w-auto shrink-0 items-center justify-center rounded-lg border border-line bg-raised px-3 py-2 text-[13px] text-ink-muted transition duration-150 ease-study touch-manipulation hover:border-line-strong hover:bg-raised-2 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent study:w-full study:justify-start study:text-left max-study:rounded-full max-study:text-xs motion-reduce:transform-none";
  const activeClass =
    "border-accent bg-accent-fill text-accent-ink shadow-[0_4px_12px_rgba(0,0,0,0.18)] hover:border-accent hover:bg-accent-fill hover:text-accent-ink";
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
