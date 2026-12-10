<script lang="ts">
  import Field from "@lib/ui/Field.svelte";

  interface Props {
    id: string;
    label: string;
    value: string;
    placeholder?: string;
    inputmode?: "text" | "numeric" | "decimal";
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
    placeholder,
    inputmode,
    mono = false,
    disabled = false,
    error = "",
    oninput,
    onchange,
  }: Props = $props();
</script>

<Field {id} {label} {error}>
  <input {id} type="text" class={mono ? "font-mono" : undefined} {placeholder} {inputmode} {disabled} bind:value {oninput} {onchange} />
</Field>
