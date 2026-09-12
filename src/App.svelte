<script lang="ts">
  import { paneDefinitions, type PaneId } from "./lib/registries/panes";
  import NavButton from "./lib/ui/NavButton.svelte";
  import ContentPane from "./lib/ui/ContentPane.svelte";

  import UnitConversionPane from "./components/measurement/UnitConversionPane.svelte";
  import NumberBasesPane from "./components/measurement/NumberBasesPane.svelte";
  import Addressing8086Pane from "./components/x86-memory/Addressing8086Pane.svelte";
  import Descriptor80286Pane from "./components/x86-descriptors/Descriptor80286Pane.svelte";
  import PagingPane from "./components/x86-descriptors/PagingPane.svelte";
  import CachePane from "./components/cache/CachePane.svelte";
  import BankerPane from "./components/scheduling/BankerPane.svelte";
  import PipelinePane from "./components/scheduling/PipelinePane.svelte";
  import RealTimeSchedulingPane from "./components/scheduling/RealTimeSchedulingPane.svelte";
  import RegisterExplorerPane from "./components/registers/RegisterExplorerPane.svelte";
  import MovLabPane from "./components/registers/MovLabPane.svelte";
  import MemoryIpLabPane from "./components/registers/MemoryIpLabPane.svelte";
  import RealModePane from "./components/registers/RealModePane.svelte";
  import ModeComparisonPane from "./components/registers/ModeComparisonPane.svelte";
  import HardwareTaxonomyPane from "./components/static/HardwareTaxonomyPane.svelte";
  import BitReaderPane from "./components/bitreader/BitReaderPane.svelte";
  import AddressingMcPane from "./components/assessment/AddressingMcPane.svelte";
  import MemoryWidthRulePane from "./components/assessment/MemoryWidthRulePane.svelte";
  import EndianFakeOutPane from "./components/endian/EndianFakeOutPane.svelte";

  let activePane = $state<PaneId>("p-unit");
  let showBackToTop = $state(false);

  function selectPane(id: PaneId): void {
    activePane = id;
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  $effect(() => {
    const onScroll = () => { showBackToTop = window.scrollY > 500; };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  });
</script>

<header>
  <h1>EIE3343 Study Tool</h1>
  <span>Computer Systems Principles</span>
  <span>PolyU EIE</span>
</header>

<div class="nav">
  {#each paneDefinitions as pane (pane.id)}
    <NavButton label={pane.label} active={activePane === pane.id} onclick={() => selectPane(pane.id)} />
  {/each}
</div>

<div class="content">
  <ContentPane id="p-unit" active={activePane === "p-unit"}><UnitConversionPane /></ContentPane>
  <ContentPane id="p-base" active={activePane === "p-base"}><NumberBasesPane /></ContentPane>
  <ContentPane id="p-addr" active={activePane === "p-addr"}><Addressing8086Pane /></ContentPane>
  <ContentPane id="p-286" active={activePane === "p-286"}><Descriptor80286Pane /></ContentPane>
  <ContentPane id="p-pag" active={activePane === "p-pag"}><PagingPane /></ContentPane>
  <ContentPane id="p-cache" active={activePane === "p-cache"}><CachePane /></ContentPane>
  <ContentPane id="p-bank" active={activePane === "p-bank"}><BankerPane /></ContentPane>
  <ContentPane id="p-pipe" active={activePane === "p-pipe"}><PipelinePane /></ContentPane>
  <ContentPane id="p-rts" active={activePane === "p-rts"}><RealTimeSchedulingPane /></ContentPane>
  <ContentPane id="p-regx" active={activePane === "p-regx"}><RegisterExplorerPane /></ContentPane>
  <ContentPane id="p-movlab" active={activePane === "p-movlab"}><MovLabPane /></ContentPane>
  <ContentPane id="p-memlab" active={activePane === "p-memlab"}><MemoryIpLabPane /></ContentPane>
  <ContentPane id="p-realmode" active={activePane === "p-realmode"}><RealModePane /></ContentPane>
  <ContentPane id="p-prot" active={activePane === "p-prot"}><ModeComparisonPane /></ContentPane>
  <ContentPane id="p-hwtax" active={activePane === "p-hwtax"}><HardwareTaxonomyPane /></ContentPane>
  <ContentPane id="p-bitread" active={activePane === "p-bitread"}><BitReaderPane /></ContentPane>
  <ContentPane id="p-addrmc" active={activePane === "p-addrmc"}><AddressingMcPane /></ContentPane>
  <ContentPane id="p-memwidth" active={activePane === "p-memwidth"}><MemoryWidthRulePane /></ContentPane>
  <ContentPane id="p-endianfake" active={activePane === "p-endianfake"}><EndianFakeOutPane /></ContentPane>
</div>

<button id="mobileTopBtn" class:show={showBackToTop} aria-label="Back to top" title="Back to top"
  onclick={() => window.scrollTo({ top: 0, behavior: "smooth" })}>↑</button>
