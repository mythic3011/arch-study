import type { StepContract, TimelineRow } from "@lib/contracts/presentation";
import { ganttTone } from "@domain/scheduling/timelines";

export type UniAlgorithm = "fcfs" | "spn" | "hrrn";

export interface UniProcess {
  readonly id: string;
  readonly arrival: number;
  readonly service: number;
}

export interface UniSegment {
  readonly processIndex: number;
  readonly start: number;
  readonly end: number;
}

export interface UniSchedule {
  readonly algorithm: UniAlgorithm;
  readonly processes: readonly UniProcess[];
  readonly segments: readonly UniSegment[];
  readonly metrics: readonly { id: string; finish: number; turnaround: number; waiting: number }[];
  readonly averageTurnaround: number;
  readonly averageWaiting: number;
  readonly makespan: number;
}

function run(processes: readonly UniProcess[], pick: (ready: number[], now: number) => number): UniSegment[] {
  const rem = processes.map((p) => p.service);
  const segments: UniSegment[] = [];
  let now = 0;
  let done = 0;
  while (done < processes.length) {
    const ready = processes.map((_, i) => i).filter((i) => processes[i]!.arrival <= now && rem[i]! > 0);
    if (ready.length === 0) {
      now = Math.min(...processes.filter((_, i) => rem[i]! > 0).map((p) => p.arrival));
      continue;
    }
    const chosen = pick(ready, now);
    const start = now;
    const end = start + rem[chosen]!;
    segments.push({ processIndex: chosen, start, end });
    rem[chosen] = 0;
    now = end;
    done += 1;
  }
  return segments;
}

export function scheduleUniprocessor(processes: readonly UniProcess[], algorithm: UniAlgorithm): UniSchedule {
  const segments =
    algorithm === "fcfs"
      ? run(processes, (ready) => [...ready].sort((a, b) => processes[a]!.arrival - processes[b]!.arrival || a - b)[0]!)
      : algorithm === "spn"
        ? run(processes, (ready) => [...ready].sort((a, b) => processes[a]!.service - processes[b]!.service || processes[a]!.arrival - processes[b]!.arrival || a - b)[0]!)
        : run(processes, (ready, now) => [...ready].sort((a, b) => {
            const ra = (now - processes[a]!.arrival + processes[a]!.service) / processes[a]!.service;
            const rb = (now - processes[b]!.arrival + processes[b]!.service) / processes[b]!.service;
            return rb - ra || processes[a]!.arrival - processes[b]!.arrival || a - b;
          })[0]!);

  const finish = Array.from({ length: processes.length }, () => 0);
  for (const s of segments) finish[s.processIndex] = Math.max(finish[s.processIndex]!, s.end);
  const metrics = processes.map((p, i) => {
    const f = finish[i]!;
    const tat = f - p.arrival;
    return { id: p.id, finish: f, turnaround: tat, waiting: tat - p.service };
  });
  return {
    algorithm,
    processes,
    segments,
    metrics,
    averageTurnaround: metrics.reduce((s, m) => s + m.turnaround, 0) / metrics.length,
    averageWaiting: metrics.reduce((s, m) => s + m.waiting, 0) / metrics.length,
    makespan: segments.reduce((m, s) => Math.max(m, s.end), 0),
  };
}

export function occupancyTimeline(schedule: UniSchedule): readonly (number | null)[] {
  const cells: Array<number | null> = Array.from({ length: schedule.makespan }, () => null);
  for (const s of schedule.segments) for (let t = s.start; t < s.end; t += 1) cells[t] = s.processIndex;
  return cells;
}

export function uniprocessorTimeline(schedule: UniSchedule): readonly TimelineRow[] {
  const occ = occupancyTimeline(schedule);
  return schedule.processes.map((p, i) => ({
    label: p.id,
    cells: occ.map((o) => (o === i ? p.id : null)),
    tones: occ.map((o) => (o === i ? ganttTone(i) : null)),
  }));
}

export function gradeOccupancy(expected: readonly (number | null)[], actual: readonly (number | null)[]) {
  const n = Math.max(expected.length, actual.length);
  const mismatches: number[] = [];
  let matched = 0;
  for (let t = 0; t < n; t += 1) {
    if ((expected[t] ?? null) === (actual[t] ?? null)) matched += 1;
    else mismatches.push(t);
  }
  return { correct: mismatches.length === 0, mismatches, matched };
}

export function formatUniSteps(schedule: UniSchedule): readonly StepContract[] {
  const order = schedule.segments.map((s) => schedule.processes[s.processIndex]!.id).join(" → ");
  return [
    { label: `Algorithm (${schedule.algorithm.toUpperCase()})`, value: order, tone: "accent", note: "Non-preemptive order" },
    ...schedule.metrics.map((m) => ({ label: `${m.id} finish / TAT / wait`, value: `${m.finish} / ${m.turnaround} / ${m.waiting}` })),
    { label: "Average turnaround", value: schedule.averageTurnaround.toFixed(2), tone: "ok" },
    { label: "Average waiting", value: schedule.averageWaiting.toFixed(2), tone: "ok" },
  ];
}
