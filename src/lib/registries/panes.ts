import type { Component } from "svelte";

import AddressingMcPane from "@components/assessment/AddressingMcPane.svelte";
import MemoryWidthRulePane from "@components/assessment/MemoryWidthRulePane.svelte";
import BitReaderPane from "@components/bitreader/BitReaderPane.svelte";
import CachePane from "@components/cache/CachePane.svelte";
import EndianFakeOutPane from "@components/endian/EndianFakeOutPane.svelte";
import NumberBasesPane from "@components/measurement/NumberBasesPane.svelte";
import UnitConversionPane from "@components/measurement/UnitConversionPane.svelte";
import BankerPane from "@components/scheduling/BankerPane.svelte";
import PipelinePane from "@components/scheduling/PipelinePane.svelte";
import RealTimeSchedulingPane from "@components/scheduling/RealTimeSchedulingPane.svelte";
import HardwareTaxonomyPane from "@components/static/HardwareTaxonomyPane.svelte";
import MemoryIpLabPane from "@components/registers/MemoryIpLabPane.svelte";
import ModeComparisonPane from "@components/registers/ModeComparisonPane.svelte";
import MovLabPane from "@components/registers/MovLabPane.svelte";
import RealModePane from "@components/registers/RealModePane.svelte";
import RegisterExplorerPane from "@components/registers/RegisterExplorerPane.svelte";
import Descriptor80286Pane from "@components/x86-descriptors/Descriptor80286Pane.svelte";
import PagingPane from "@components/x86-descriptors/PagingPane.svelte";
import Addressing8086Pane from "@components/x86-memory/Addressing8086Pane.svelte";

export type PaneId =
  | "p-unit"
  | "p-base"
  | "p-addr"
  | "p-286"
  | "p-pag"
  | "p-cache"
  | "p-bank"
  | "p-pipe"
  | "p-rts"
  | "p-regx"
  | "p-movlab"
  | "p-memlab"
  | "p-realmode"
  | "p-prot"
  | "p-hwtax"
  | "p-bitread"
  | "p-addrmc"
  | "p-memwidth"
  | "p-endianfake";

export interface PaneDefinition {
  id: PaneId;
  label: string;
  component: Component;
}

function createPaneDefinitions(
  entries: ReadonlyArray<readonly [PaneId, string, Component]>,
): readonly PaneDefinition[] {
  return Object.freeze(
    entries.map(([id, label, component]) => ({ id, label, component })),
  );
}

export const paneDefinitions: readonly PaneDefinition[] = createPaneDefinitions([
  ["p-unit", "Unit conversion", UnitConversionPane],
  ["p-base", "Number bases", NumberBasesPane],
  ["p-addr", "8086 addressing", Addressing8086Pane],
  ["p-286", "80286 descriptor", Descriptor80286Pane],
  ["p-pag", "x86 paging", PagingPane],
  ["p-cache", "Cache", CachePane],
  ["p-bank", "Banker's algo", BankerPane],
  ["p-pipe", "Pipeline", PipelinePane],
  ["p-rts", "Real-time sched", RealTimeSchedulingPane],
  ["p-regx", "Register explorer", RegisterExplorerPane],
  ["p-movlab", "MOV lab", MovLabPane],
  ["p-memlab", "Memory/IP lab", MemoryIpLabPane],
  ["p-realmode", "Real mode", RealModePane],
  ["p-prot", "Real vs Protected", ModeComparisonPane],
  ["p-hwtax", "Hardware taxonomy", HardwareTaxonomyPane],
  ["p-bitread", "Bit reader", BitReaderPane],
  ["p-addrmc", "Addressing MC", AddressingMcPane],
  ["p-memwidth", "Memory width rule", MemoryWidthRulePane],
  ["p-endianfake", "Endian fake-out", EndianFakeOutPane]
]);

export const paneLabels: Readonly<Record<PaneId, string>> = Object.freeze(
  Object.fromEntries(paneDefinitions.map((pane) => [pane.id, pane.label])),
) as Readonly<Record<PaneId, string>>;
