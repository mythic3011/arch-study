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
  }

  let { id, label, value = $bindable(), options, error = "" }: Props = $props();

  function optionValue(option: Option): string | number {
    return option.value ?? option.id ?? "";
  }
</script>

<Field {id} {label} {error}>
  <select {id} bind:value>
    {#each options as option (optionValue(option))}
      <option value={optionValue(option)}>{option.label}</option>
    {/each}
  </select>
</Field>
