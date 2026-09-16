<script lang="ts">
  import { studyShell } from "@lib/registries/studyShell";
</script>

<header class="flex items-center gap-4 border-b border-line bg-surface/90 px-6 py-3 backdrop-blur-md max-study:flex-wrap max-study:gap-2 max-study:px-3.5 max-study:py-2.5">
  <h1 class="text-base font-semibold text-ink max-study:w-full max-study:text-[17px]">{studyShell.title}</h1>
  <span class="rounded border border-line bg-raised px-2 py-0.5 text-xs text-ink-dim max-study:text-[10px]">{studyShell.subtitle}</span>
</header>
