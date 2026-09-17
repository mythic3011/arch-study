<script lang="ts">
  import { mcBannerClass, mcBannerText, type McGrade } from "@lib/ui/mc";

  interface Props {
    grade: Exclude<McGrade, "idle">;
    expected?: string;
    class?: string;
  }

  let { grade, expected, class: className = "" }: Props = $props();
</script>

<div class="{className} {mcBannerClass(grade)}">{mcBannerText(grade, expected)}</div>
