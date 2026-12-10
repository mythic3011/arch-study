<script lang="ts">
  import Field from "@lib/ui/Field.svelte";

  interface Option {
    readonly label: string;
    readonly value?: string | number;
    readonly id?: string | number;
  }

  interface Props {
    id: string;
    label: string;
    value: string | number;
    options: readonly Option[];
    error?: string;
    disabled?: boolean;
    onchange?: (event: Event & { currentTarget: HTMLSelectElement }) => void;
  }

  let { id, label, value = $bindable(), options, error = "", disabled = false, onchange }: Props = $props();

  function optionValue(option: Option): string | number {
    return option.value ?? option.id ?? "";
  }
</script>

<Field {id} {label} {error}>
  <select {id} {disabled} bind:value {onchange}>
    {#each options as option (optionValue(option))}
      <option value={optionValue(option)}>{option.label}</option>
    {/each}
  </select>
</Field>
