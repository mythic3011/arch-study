<script lang="ts">
  import AddressingMcPane from "@components/assessment/AddressingMcPane.svelte";
  import Addressing8086Pane from "@components/x86-memory/Addressing8086Pane.svelte";
  import TopicTabs from "@lib/ui/TopicTabs.svelte";

  const views = [
    { id: "study", label: "Study", component: Addressing8086Pane },
    { id: "quiz", label: "Addressing quiz", component: AddressingMcPane },
  ] as const;
</script>

<TopicTabs {views} />
