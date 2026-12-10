<script lang="ts">
  import InterruptPane from "@components/assessment/InterruptPane.svelte";
  import InterruptQuizPane from "@components/assessment/InterruptQuizPane.svelte";
  import InterruptIvtPane from "@components/interrupts/InterruptIvtPane.svelte";
  import TopicTabs from "@lib/ui/TopicTabs.svelte";

  const views = [
    { id: "study", label: "Study", component: InterruptIvtPane },
    { id: "quiz", label: "IVT quiz", component: InterruptQuizPane },
    { id: "vector", label: "Vector lookup", component: InterruptPane },
  ] as const;
</script>

<TopicTabs {views} />
