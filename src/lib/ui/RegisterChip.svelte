<script lang="ts">
  interface Props {
    name: string;
    role: string;
    value: string;
    active?: boolean;
    changed?: boolean;
  }

  let { name, role, value, active = false, changed = false }: Props = $props();
</script>

<div
  class="min-w-[6.5rem] rounded-lg border px-3 py-2 text-center transition duration-150 ease-study {active ? 'border-accent bg-accent-soft shadow-chip' : 'border-line bg-raised'} {changed ? 'border-ok-strong' : ''}"
>
  <div class="text-[10px] uppercase tracking-[0.04em] text-ink-dim">{role}</div>
  <div class="font-mono text-xs font-bold text-ink">{name}</div>
  <div class="mt-0.5 font-mono text-lg font-semibold {changed ? 'animate-result-in text-ok-ink' : 'text-ink'}">{value}H</div>
</div>
