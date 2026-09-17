<script lang="ts">
  import { tw } from "@lib/ui/tw";

  interface Props {
    topic?: string;
    prompt: string;
  }

  let { topic, prompt }: Props = $props();
</script>

{#if topic}
  <div class={tw.topicChip}>{topic}</div>
{/if}
<div class={tw.promptWrap}>{prompt}</div>
