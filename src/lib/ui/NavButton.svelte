<script lang="ts">
  interface Props {
    active?: boolean;
    label: string;
    onclick: () => void;
  }

  let { active = false, label, onclick }: Props = $props();

  const baseClass =
    "min-h-10 shrink-0 rounded-md px-3.5 py-1.5 text-[13px] text-ink-muted transition duration-150 ease-study touch-manipulation hover:-translate-y-px hover:bg-raised hover:text-ink hover:shadow-[0_3px_10px_rgba(0,0,0,0.16)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent max-study:rounded-full max-study:border max-study:border-line max-study:bg-raised max-study:px-3 max-study:text-xs motion-reduce:transform-none";
  const activeClass =
    "-translate-y-px bg-accent-fill text-accent-ink shadow-[0_4px_12px_rgba(0,0,0,0.18)] max-study:border-accent max-study:bg-accent-fill motion-reduce:transform-none";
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
