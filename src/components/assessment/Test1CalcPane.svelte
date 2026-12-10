<script lang="ts">
  import { test1CalcCopy, test1KindGroups, test1Kinds } from "@lib/registries/assessment";
  import CalcPractice from "./CalcPractice.svelte";
</script>

<CalcPractice kinds={test1Kinds} groups={test1KindGroups} copy={test1CalcCopy} />
