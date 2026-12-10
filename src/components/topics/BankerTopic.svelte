<script lang="ts">
  import BankerDrawPane from "@components/assessment/BankerDrawPane.svelte";
  import BankerPane from "@components/scheduling/BankerPane.svelte";
  import TopicTabs from "@lib/ui/TopicTabs.svelte";

  const views = [
    { id: "study", label: "Study", component: BankerPane },
    { id: "draw", label: "Safe sequence quiz", component: BankerDrawPane },
  ] as const;
</script>

<TopicTabs {views} />
