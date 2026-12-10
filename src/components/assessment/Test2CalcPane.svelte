<script lang="ts">
  import { TEST2_KINDS } from "@domain/assessment/test2-questions";
  import { test2CalcCopy } from "@lib/registries/assessment";
  import CalcPractice from "./CalcPractice.svelte";
</script>

<CalcPractice kinds={TEST2_KINDS} copy={test2CalcCopy} />
