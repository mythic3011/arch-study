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

export type PaneGroupId =
  | "measurement"
  | "x86"
  | "cache"
  | "scheduling"
  | "registers"
  | "hardware"
  | "assessment";

export interface PaneGroupDefinition {
  readonly id: PaneGroupId;
  readonly label: string;
}

export const paneGroupCatalog: readonly PaneGroupDefinition[] = Object.freeze([
  { id: "measurement", label: "Measurement" },
  { id: "x86", label: "x86 memory" },
  { id: "cache", label: "Cache" },
  { id: "scheduling", label: "Scheduling" },
  { id: "registers", label: "Registers" },
  { id: "hardware", label: "Hardware" },
  { id: "assessment", label: "Assessment" },
]);

export interface PaneDefinition {
  id: PaneId;
  label: string;
  group: PaneGroupId;
  component: Component;
}

function createPaneDefinitions(
  entries: ReadonlyArray<readonly [PaneId, string, PaneGroupId, Component]>,
): readonly PaneDefinition[] {
  return Object.freeze(
    entries.map(([id, label, group, component]) => ({ id, label, group, component })),
  );
}

export const paneDefinitions: readonly PaneDefinition[] = createPaneDefinitions([
  ["p-unit", "Unit conversion", "measurement", UnitConversionPane],
  ["p-base", "Number bases", "measurement", NumberBasesPane],
  ["p-addr", "8086 addressing", "x86", Addressing8086Pane],
  ["p-286", "80286 descriptor", "x86", Descriptor80286Pane],
  ["p-pag", "x86 paging", "x86", PagingPane],
  ["p-cache", "Cache", "cache", CachePane],
  ["p-bank", "Banker's algo", "scheduling", BankerPane],
  ["p-pipe", "Pipeline", "scheduling", PipelinePane],
  ["p-rts", "Real-time sched", "scheduling", RealTimeSchedulingPane],
  ["p-regx", "Register explorer", "registers", RegisterExplorerPane],
  ["p-movlab", "MOV lab", "registers", MovLabPane],
  ["p-memlab", "Memory/IP lab", "registers", MemoryIpLabPane],
  ["p-realmode", "Real mode", "registers", RealModePane],
  ["p-prot", "Real vs Protected", "registers", ModeComparisonPane],
  ["p-hwtax", "Hardware taxonomy", "hardware", HardwareTaxonomyPane],
  ["p-bitread", "Bit reader", "hardware", BitReaderPane],
  ["p-addrmc", "Addressing MC", "assessment", AddressingMcPane],
  ["p-memwidth", "Memory width rule", "assessment", MemoryWidthRulePane],
  ["p-endianfake", "Endian fake-out", "assessment", EndianFakeOutPane],
]);

export const paneLabels: Readonly<Record<PaneId, string>> = Object.freeze(
  Object.fromEntries(paneDefinitions.map((pane) => [pane.id, pane.label])),
) as Readonly<Record<PaneId, string>>;

export function groupedPaneDefinitions(
  panes: readonly PaneDefinition[] = paneDefinitions,
): readonly (PaneGroupDefinition & { readonly panes: readonly PaneDefinition[] })[] {
  return Object.freeze(
    paneGroupCatalog
      .map((group) => ({
        ...group,
        panes: Object.freeze(panes.filter((pane) => pane.group === group.id)),
      }))
      .filter((group) => group.panes.length > 0),
  );
}
