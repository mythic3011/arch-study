<script lang="ts">
  import GanttDrawPane from "@components/assessment/GanttDrawPane.svelte";
  import SchedulingGanttQuizPane from "@components/assessment/SchedulingGanttQuizPane.svelte";
  import UniprocessorSchedulingPane from "@components/scheduling/UniprocessorSchedulingPane.svelte";
  import TopicTabs from "@lib/ui/TopicTabs.svelte";

  const views = [
    { id: "study", label: "Study", component: UniprocessorSchedulingPane },
    { id: "quiz", label: "Gantt quiz", component: SchedulingGanttQuizPane },
    { id: "draw", label: "Gantt draw", component: GanttDrawPane },
  ] as const;
</script>

<TopicTabs {views} />
