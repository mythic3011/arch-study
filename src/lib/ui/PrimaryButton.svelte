<script lang="ts">
  import { tw } from "@lib/ui/tw";

  interface Props {
    label: string;
    onclick: () => void;
  }

  let { label, onclick }: Props = $props();
</script>

<button type="button" class="{tw.btn} {tw.btnPrimary}" {onclick}>{label}</button>
