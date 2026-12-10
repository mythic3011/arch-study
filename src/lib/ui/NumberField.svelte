<script lang="ts">
  import Field from "@lib/ui/Field.svelte";

  interface Props {
    id: string;
    label: string;
    value: number;
    min?: number | string;
    max?: number | string;
    step?: number | string;
    placeholder?: string;
    mono?: boolean;
    disabled?: boolean;
    error?: string;
    oninput?: (event: Event & { currentTarget: HTMLInputElement }) => void;
    onchange?: (event: Event & { currentTarget: HTMLInputElement }) => void;
  }

  let {
    id,
    label,
    value = $bindable(),
    min,
    max,
    step,
    placeholder,
    mono = false,
    disabled = false,
    error = "",
    oninput,
    onchange,
  }: Props = $props();
</script>

<Field {id} {label} {error}>
  <input {id} type="number" class={mono ? "font-mono" : undefined} {min} {max} {step} {placeholder} {disabled} bind:value {oninput} {onchange} />
</Field>
