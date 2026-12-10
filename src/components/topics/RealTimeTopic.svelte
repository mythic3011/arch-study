<script lang="ts">
  import RealTimeDrawPane from "@components/assessment/RealTimeDrawPane.svelte";
  import RealTimeSchedulingPane from "@components/scheduling/RealTimeSchedulingPane.svelte";
  import TopicTabs from "@lib/ui/TopicTabs.svelte";

  const views = [
    { id: "study", label: "Study", component: RealTimeSchedulingPane },
    { id: "draw", label: "Draw", component: RealTimeDrawPane },
  ] as const;
</script>

<TopicTabs {views} />
