import type { Component } from "svelte";

import AddressingTopic from "@components/topics/AddressingTopic.svelte";
import BankerTopic from "@components/topics/BankerTopic.svelte";
import CpuSchedulingTopic from "@components/topics/CpuSchedulingTopic.svelte";
import InterruptTopic from "@components/topics/InterruptTopic.svelte";
import RealTimeTopic from "@components/topics/RealTimeTopic.svelte";
import MemoryWidthRulePane from "@components/assessment/MemoryWidthRulePane.svelte";
import BitReaderPane from "@components/bitreader/BitReaderPane.svelte";
import CachePane from "@components/cache/CachePane.svelte";
import EndianFakeOutPane from "@components/endian/EndianFakeOutPane.svelte";
import NumberBasesPane from "@components/measurement/NumberBasesPane.svelte";
import UnitConversionPane from "@components/measurement/UnitConversionPane.svelte";
import PipelinePane from "@components/scheduling/PipelinePane.svelte";
import HardwareTaxonomyPane from "@components/static/HardwareTaxonomyPane.svelte";
import MemoryIpLabPane from "@components/registers/MemoryIpLabPane.svelte";
import ModeComparisonPane from "@components/registers/ModeComparisonPane.svelte";
import MovLabPane from "@components/registers/MovLabPane.svelte";
import Descriptor80286Pane from "@components/x86-descriptors/Descriptor80286Pane.svelte";
import PagingPane from "@components/x86-descriptors/PagingPane.svelte";
import PageReplacementPane from "@components/memory/PageReplacementPane.svelte";
import ProcessTimingPane from "@components/assessment/ProcessTimingPane.svelte";
import ThreadTimingPane from "@components/assessment/ThreadTimingPane.svelte";
import RagDrawPane from "@components/assessment/RagDrawPane.svelte";
import InitiationDenialPane from "@components/assessment/InitiationDenialPane.svelte";
import ExamPane from "@components/assessment/ExamPane.svelte";
import Test2CalcPane from "@components/assessment/Test2CalcPane.svelte";
import Test1CalcPane from "@components/assessment/Test1CalcPane.svelte";
import StackQuizPane from "@components/assessment/StackQuizPane.svelte";
import MixedMcPane from "@components/assessment/MixedMcPane.svelte";
import FillBlankPane from "@components/assessment/FillBlankPane.svelte";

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
  | "p-memlab"
  | "p-prot"
  | "p-hwtax"
  | "p-bitread"
  | "p-memwidth"
  | "p-endianfake"
  | "p-ivt"
  | "p-upsched"
  | "p-proctiming"
  | "p-threadtiming"
  | "p-ragdraw"
  | "p-initdenial"
  | "p-test1calc"
  | "p-test2calc"
  | "p-exam"
  | "p-stackquiz"
  | "p-pagerepl"
  | "p-mixedmc"
  | "p-fillblank";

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
  ["p-addr", "8086 addressing", "x86", AddressingTopic],
  ["p-286", "Segment descriptor", "x86", Descriptor80286Pane],
  ["p-pag", "x86 paging", "x86", PagingPane],
  ["p-ivt", "Interrupts", "x86", InterruptTopic],
  ["p-cache", "Cache", "cache", CachePane],
  ["p-bank", "Banker's algorithm", "scheduling", BankerTopic],
  ["p-pipe", "Pipeline", "scheduling", PipelinePane],
  ["p-rts", "Real-time scheduling", "scheduling", RealTimeTopic],
  ["p-upsched", "CPU scheduling", "scheduling", CpuSchedulingTopic],
  ["p-pagerepl", "Page replacement", "x86", PageReplacementPane],
  ["p-regx", "MOV / registers", "registers", MovLabPane],
  ["p-memlab", "Memory/IP lab", "registers", MemoryIpLabPane],
  ["p-prot", "CPU modes", "registers", ModeComparisonPane],
  ["p-hwtax", "Hardware taxonomy", "hardware", HardwareTaxonomyPane],
  ["p-bitread", "Bit reader", "hardware", BitReaderPane],
  ["p-memwidth", "Memory width rule", "assessment", MemoryWidthRulePane],
  ["p-endianfake", "Endian fake-out", "assessment", EndianFakeOutPane],
  ["p-proctiming", "Process timing (draw)", "assessment", ProcessTimingPane],
  ["p-threadtiming", "Thread timing (draw)", "assessment", ThreadTimingPane],
  ["p-ragdraw", "Resource graph (draw)", "assessment", RagDrawPane],
  ["p-initdenial", "Initiation denial", "assessment", InitiationDenialPane],
  ["p-test1calc", "Test 1 calculations", "assessment", Test1CalcPane],
  ["p-test2calc", "Test 2 calculations", "assessment", Test2CalcPane],
  ["p-exam", "Exam mode", "assessment", ExamPane],
  ["p-stackquiz", "Stack assessment", "assessment", StackQuizPane],
  ["p-mixedmc", "Mixed MC", "assessment", MixedMcPane],
  ["p-fillblank", "Fill in the blank", "assessment", FillBlankPane],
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
