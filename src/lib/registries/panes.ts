import type { Component } from "svelte";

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
}

export const paneDefinitions: readonly PaneDefinition[] = Object.freeze([
  { id: "p-unit", label: "Unit conversion" },
  { id: "p-base", label: "Number bases" },
  { id: "p-addr", label: "8086 addressing" },
  { id: "p-286", label: "80286 descriptor" },
  { id: "p-pag", label: "x86 paging" },
  { id: "p-cache", label: "Cache" },
  { id: "p-bank", label: "Banker's algo" },
  { id: "p-pipe", label: "Pipeline" },
  { id: "p-rts", label: "Real-time sched" },
  { id: "p-regx", label: "Register explorer" },
  { id: "p-movlab", label: "MOV lab" },
  { id: "p-memlab", label: "Memory/IP lab" },
  { id: "p-realmode", label: "Real mode" },
  { id: "p-prot", label: "Real vs Protected" },
  { id: "p-hwtax", label: "Hardware taxonomy" },
  { id: "p-bitread", label: "Bit reader" },
  { id: "p-addrmc", label: "Addressing MC" },
  { id: "p-memwidth", label: "Memory width rule" },
  { id: "p-endianfake", label: "Endian fake-out" },
]);

export const paneLabels: Readonly<Record<PaneId, string>> = Object.freeze(
  Object.fromEntries(paneDefinitions.map((pane) => [pane.id, pane.label])),
) as Readonly<Record<PaneId, string>>;
