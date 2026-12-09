import { describe, expect, it } from "vitest";
import {
  formatQueueLine,
  mergeRunSegments,
  simulateStates,
  toQueueRecords,
  type StateSegment,
  type StateSimulatorConfig,
  type TaskSpec,
} from "./state-simulator";
import { formatTicks, fromTicks, toTicks } from "./ticks";

/** Compact row notation used by the fixtures: "r0-1 s1-4.3 e3-9". */
function describeRow(segments: readonly StateSegment[], row: string): string {
  return segments
    .filter((segment) => segment.row === row)
    .map((segment) => `${segment.type[0]}${formatTicks(segment.start)}-${formatTicks(segment.end)}`)
    .join(" ");
}

function describeRows(segments: readonly StateSegment[], rows: readonly string[]): Record<string, string> {
  return Object.fromEntries(rows.map((row) => [row, describeRow(segments, row)]));
}

function queueLine(t: number, queue: string): string {
  return `T = ${t}, Q = ${queue}`;
}

function linesAt(lines: readonly string[], ticks: readonly number[]): Map<number, string> {
  return new Map(ticks.map((tick, index) => [tick, lines[index] ?? ""]));
}

interface PdfCase {
  readonly name: string;
  readonly tasks: readonly TaskSpec[];
  readonly config: StateSimulatorConfig;
  readonly rows: Record<string, string>;
  /** Queue lines printed in the official solution, as [T, "P1, P2"] pairs. */
  readonly pdfQueue?: readonly (readonly [number, string])[];
  /** True when the solution prints a line for every box start. */
  readonly pdfQueueComplete?: boolean;
  /** Lines where the solution's printed queue disagrees with its own diagram; value is what the simulator gives. */
  readonly queueDiscrepancies?: Readonly<Record<number, string>>;
}

const sys = (atUnit: number) => ({ kind: "syscall", atUnit }) as const;
const evt = (atUnit: number, waitFor: string, untilUnits: number) => ({ kind: "event", atUnit, waitFor, untilUnits }) as const;

const processRr = (units: number, syscallDuration: number): StateSimulatorConfig => ({
  level: "process",
  syscallDuration,
  quantum: { kind: "fixed", units },
  dispatch: { kind: "fifo" },
});
const processRatio = (units: number, syscallDuration: number): StateSimulatorConfig => ({
  level: "process",
  syscallDuration,
  quantum: { kind: "fixed", units },
  dispatch: { kind: "priority-ratio", high: 2, low: 1 },
});
const threads = (level: "user-level-threads" | "kernel-level-threads", units: number, syscallDuration: number): StateSimulatorConfig => ({
  level,
  syscallDuration,
  quantum: { kind: "fixed", units },
  dispatch: { kind: "fifo" },
});

const test2aProcesses: TaskSpec[] = [
  { id: "P1", processId: "P1", service: 4, arrival: 0, priority: "high", request: sys(2) },
  { id: "P2", processId: "P2", service: 3, arrival: 0.1, priority: "low", request: sys(1) },
  { id: "P3", processId: "P3", service: 4, arrival: 0.2, priority: "high", request: sys(2) },
  { id: "P4", processId: "P4", service: 5, arrival: 0.3, priority: "low" },
];
const test2bProcesses: TaskSpec[] = [
  { id: "P1", processId: "P1", service: 3, arrival: 0, priority: "high", request: sys(1) },
  { id: "P2", processId: "P2", service: 4, arrival: 0.1, priority: "low", request: sys(2) },
  { id: "P3", processId: "P3", service: 3, arrival: 0.2, priority: "high", request: sys(1) },
  { id: "P4", processId: "P4", service: 5, arrival: 0.3, priority: "low" },
];
const tut05Processes: TaskSpec[] = [
  { id: "P1", processId: "P1", service: 8, arrival: 0, priority: "high", request: sys(3) },
  { id: "P2", processId: "P2", service: 5, arrival: 0.6, priority: "low", request: sys(1) },
  { id: "P3", processId: "P3", service: 10, arrival: 1.3, priority: "high" },
  { id: "P4", processId: "P4", service: 7, arrival: 1.6, priority: "low", request: sys(3) },
];
const test2aThreads: TaskSpec[] = [
  { id: "P1-T1", processId: "P1", service: 3, arrival: 0, request: sys(2) },
  { id: "P2-T1", processId: "P2", service: 2, arrival: 0.1, request: evt(1, "P2-T2", 4) },
  { id: "P2-T2", processId: "P2", service: 4, arrival: 0.2 },
  { id: "P3-T1", processId: "P3", service: 2, arrival: 0.3, request: sys(1) },
];
const test2bThreads: TaskSpec[] = [
  { id: "P1-T1", processId: "P1", service: 3, arrival: 0, request: sys(2) },
  { id: "P2-T1", processId: "P2", service: 3, arrival: 0.1, request: evt(2, "P2-T2", 3) },
  { id: "P2-T2", processId: "P2", service: 4, arrival: 0.2 },
  { id: "P3-T1", processId: "P3", service: 2, arrival: 0.3, request: sys(1) },
];
const tut05Q2Threads: TaskSpec[] = [
  { id: "P1-T1", processId: "P1", service: 4, arrival: 0, request: sys(2) },
  { id: "P1-T2", processId: "P1", service: 4, arrival: 0.01 },
  { id: "P2-T1", processId: "P2", service: 4, arrival: 0.02, request: sys(1) },
  { id: "P3-T1", processId: "P3", service: 8, arrival: 0.03 },
];
const tut05Q3Threads: TaskSpec[] = [
  { id: "P1-T1", processId: "P1", service: 4, arrival: 0, request: evt(2, "P1-T2", 2) },
  { id: "P1-T2", processId: "P1", service: 4, arrival: 0.01 },
  { id: "P2-T1", processId: "P2", service: 4, arrival: 0.02, request: sys(1) },
  { id: "P3-T1", processId: "P3", service: 8, arrival: 0.03 },
];

const cases: PdfCase[] = [
  {
    name: "Test 2A Q2a (RR, quantum 1)",
    tasks: test2aProcesses,
    config: processRr(1, 3.3),
    rows: {
      P1: "r0-1 r4-5 s5-8.3 r10-11 r13-14",
      P2: "r1-2 s2-5.3 r7-8 r9-10",
      P3: "r2-3 r5-6 s6-9.3 r12-13 r15-16",
      P4: "r3-4 r6-7 r8-9 r11-12 r14-15",
    },
    pdfQueue: [
      [0, "P1"], [1, "P1, P2, P3, P4"], [2, "P3, P4, P1"], [3, "P4, P1, P3"], [4, "P1, P3, P4"], [5, "P3, P4"],
      [6, "P4, P2"], [7, "P2, P4"], [8, "P4, P2"], [9, "P2, P1, P4"], [10, "P1, P4, P3"], [11, "P4, P3, P1"],
      [12, "P3, P1, P4"], [13, "P1, P4, P3"], [14, "P4, P3"], [15, "P3"], [16, "Nil"],
    ],
    pdfQueueComplete: true,
    // The solution's own diagram runs P2 in 1-2, so P1 cannot be at the head at T = 1.
    queueDiscrepancies: { 1: "P2, P3, P4, P1" },
  },
  {
    name: "Test 2A Q2b (2 high : 1 low, quantum 1)",
    tasks: test2aProcesses,
    config: processRatio(1, 3.3),
    rows: {
      P1: "r0-1 r3-4 s4-7.3 r8-9 r11-12",
      P2: "r2-3 s3-6.3 r7-8 r13-14",
      P3: "r1-2 r4-5 s5-8.3 r9-10 r12-13",
      P4: "r5-6 r6-7 r10-11 r14-15 r15-16",
    },
    pdfQueue: [
      [0, "P1"], [1, "P3, P2, P1, P4"], [2, "P2, P1, P3, P4"], [3, "P1, P3, P4"], [4, "P3, P4"], [5, "P4"],
      [6, "P4"], [7, "P2, P4"], [8, "P1, P4, P2"], [9, "P3, P2, P1, P4"], [10, "P2, P1, P3, P4"],
      [11, "P1, P3, P4, P2"], [12, "P3, P4, P2"], [13, "P4, P2"], [14, "P4"], [15, "P4"], [16, "Nil"],
    ],
    pdfQueueComplete: true,
    // From T = 9 the printed lines swap the low queue (T = 8 prints low [P4, P2], T = 9 prints [P2, P4]);
    // the solution's diagram (P4 at 10-11, P2 at 13-14) follows the simulator's order.
    queueDiscrepancies: {
      9: "P3, P4, P1, P2",
      10: "P4, P1, P3, P2",
      11: "P1, P3, P2, P4",
      12: "P3, P2, P4",
      13: "P2, P4",
    },
  },
  {
    name: "Test 2A Q3a (user-level threads, slot 2)",
    tasks: test2aThreads,
    config: threads("user-level-threads", 2, 3.2),
    rows: {
      "P1-T1": "r0-2 s2-5.2 r7-8",
      "P2-T1": "r2-3 e3-9 r9-10",
      "P2-T2": "r3-4 r5-6 r6-7 r8-9",
      "P3-T1": "r4-5 s5-8.2 r10-11",
    },
    pdfQueue: [
      [0, "P1-T1"], [2, "P2-T1, P2-T2, P3-T1"], [3, "P2-T2, P3-T1"], [4, "P3-T1, P2-T2"], [5, "P2-T2"],
      [6, "P2-T2, P1-T1"], [7, "P1-T1, P2-T2"], [8, "P2-T2"], [9, "P2-T1, P3-T1"], [10, "P3-T1"], [11, "Nil"],
    ],
    pdfQueueComplete: true,
  },
  {
    name: "Test 2A Q3b (kernel-level threads, slot 2)",
    tasks: test2aThreads,
    config: threads("kernel-level-threads", 2, 3.2),
    rows: {
      "P1-T1": "r0-2 s2-5.2 r8-9",
      "P2-T1": "r2-3 e3-8 r9-10",
      "P2-T2": "r3-5 r6-8",
      "P3-T1": "r5-6 s6-9.2 r10-11",
    },
    pdfQueue: [
      [0, "P1-T1"], [2, "P2-T1, P2-T2, P3-T1"], [3, "P2-T2, P3-T1"], [5, "P3-T1, P2-T2"], [6, "P2-T2, P1-T1"],
      [8, "P1-T1, P2-T1"], [9, "P2-T1"], [10, "P3-T1"], [11, "Nil"],
    ],
    pdfQueueComplete: true,
  },
  {
    name: "Test 2B Q2a (RR, quantum 1)",
    tasks: test2bProcesses,
    config: processRr(1, 3.3),
    rows: {
      P1: "r0-1 s1-4.3 r6-7 r9-10",
      P2: "r1-2 r4-5 s5-8.3 r11-12 r14-15",
      P3: "r2-3 s3-6.3 r8-9 r12-13",
      P4: "r3-4 r5-6 r7-8 r10-11 r13-14",
    },
    pdfQueue: [
      [0, "P1"], [1, "P2, P3, P4"], [2, "P3, P4, P2"], [3, "P4, P2"], [4, "P2, P4"], [5, "P4, P1"], [6, "P1, P4"],
      [7, "P4, P3, P1"], [8, "P3, P1, P4"], [9, "P1, P4, P2, P3"], [10, "P4, P2, P3"], [11, "P2, P3, P4"],
      [12, "P3, P4, P2"], [13, "P4, P2"], [14, "P2"], [15, "Nil"],
    ],
    pdfQueueComplete: true,
  },
  {
    name: "Test 2B Q2b (2 high : 1 low, quantum 1)",
    tasks: test2bProcesses,
    config: processRatio(1, 3.3),
    rows: {
      P1: "r0-1 s1-4.3 r5-6 r8-9",
      P2: "r2-3 r4-5 s5-8.3 r11-12 r13-14",
      P3: "r1-2 s2-5.3 r6-7 r9-10",
      P4: "r3-4 r7-8 r10-11 r12-13 r14-15",
    },
    pdfQueue: [
      [0, "P1"], [1, "P3, P2, P4"], [2, "P2, P4"], [3, "P4, P2"], [4, "P2, P4"], [5, "P1, P4"], [6, "P3, P4, P1"],
      [7, "P4, P1, P3"], [8, "P1, P3, P4"], [9, "P3, P4, P2"], [10, "P4, P2"], [11, "P2, P4"], [12, "P4, P2"],
      [13, "P2, P4"], [14, "P4"], [15, "Nil"],
    ],
    pdfQueueComplete: true,
  },
  {
    name: "Test 2B Q3a (user-level threads, slot 2)",
    tasks: test2bThreads,
    config: threads("user-level-threads", 2, 3.2),
    rows: {
      "P1-T1": "r0-2 s2-5.2 r7-8",
      "P2-T1": "r2-3 r5-6 e6-9 r9-10",
      "P2-T2": "r3-4 r6-7 r8-9 r11-12",
      "P3-T1": "r4-5 s5-8.2 r10-11",
    },
    pdfQueue: [
      [0, "P1-T1"], [2, "P2-T1, P2-T2, P3-T1"], [3, "P2-T2, P3-T1, P2-T1"], [4, "P3-T1, P2-T1, P2-T2"],
      [5, "P2-T1, P2-T2"], [6, "P2-T2, P1-T1"], [7, "P1-T1, P2-T2"], [8, "P2-T2"], [9, "P2-T1, P3-T1, P2-T2"],
      [10, "P3-T1, P2-T2"], [11, "P2-T2"], [12, "Nil"],
    ],
    pdfQueueComplete: true,
  },
  {
    name: "Test 2B Q3b (kernel-level threads, slot 2)",
    tasks: test2bThreads,
    config: threads("kernel-level-threads", 2, 3.2),
    // The solution draws P2-T2 8-10 as two boxes (8-9 | 9-10), split where P2-T1's event is released.
    // That split is presentational: the same slot is drawn unsplit elsewhere (Tut05 Q3b P1-T2 2-6).
    rows: {
      "P1-T1": "r0-2 s2-5.2 r7-8",
      "P2-T1": "r2-4 e4-9 r10-11",
      "P2-T2": "r4-6 r8-10",
      "P3-T1": "r6-7 s7-10.2 r11-12",
    },
    pdfQueue: [
      [0, "P1-T1"], [2, "P2-T1, P2-T2, P3-T1"], [4, "P2-T2, P3-T1"], [6, "P3-T1, P1-T1, P2-T2"], [7, "P1-T1, P2-T2"],
      [8, "P2-T2"], [10, "P2-T1"], [11, "P3-T1"], [12, "Nil"],
    ],
    pdfQueueComplete: true,
  },
  {
    name: "Tutorial 5 Q1a (RR, quantum 2)",
    tasks: tut05Processes,
    config: processRr(2, 4.6),
    rows: {
      P1: "r0-2 r7-8 s8-12.6 r15-17 r23-25 r29-30",
      P2: "r2-3 s3-7.6 r11-13 r17-19",
      P3: "r3-5 r8-10 r13-15 r19-21 r25-27",
      P4: "r5-7 r10-11 s11-15.6 r21-23 r27-29",
    },
  },
  {
    name: "Tutorial 5 Q1b (quantum high 3 / low 2)",
    tasks: tut05Processes,
    config: { level: "process", syscallDuration: 4.6, quantum: { kind: "by-priority", high: 3, low: 2 }, dispatch: { kind: "fifo" } },
    rows: {
      P1: "r0-3 s3-7.6 r12-15 r21-23",
      P2: "r3-4 s4-8.6 r15-17 r23-25",
      P3: "r4-7 r9-12 r18-21 r25-26",
      P4: "r7-9 r17-18 s18-22.6 r26-28 r28-30",
    },
  },
  {
    name: "Tutorial 5 Q1c (2 high : 1 low, quantum 2)",
    tasks: tut05Processes,
    config: processRatio(2, 4.6),
    rows: {
      P1: "r0-2 r5-6 s6-10.6 r12-14 r18-20 r23-24",
      P2: "r4-5 s5-9.6 r14-16 r24-26",
      P3: "r2-4 r6-8 r10-12 r16-18 r21-23",
      P4: "r8-10 r20-21 s21-25.6 r26-28 r28-30",
    },
  },
  {
    name: "Tutorial 5 Q2a (user-level threads, slot 4)",
    tasks: tut05Q2Threads,
    config: threads("user-level-threads", 4, 7),
    rows: {
      "P1-T1": "r0-1 r2-3 s3-10 r13-14 r15-16",
      "P1-T2": "r1-2 r12-13 r14-15 r19-20",
      "P2-T1": "r3-4 s4-11 r16-19",
      "P3-T1": "r4-8 r8-12",
    },
    // The solution prints only some instants.
    pdfQueue: [
      [0, "P1-T1"], [1, "P1-T2, P1-T1, P2-T1, P3-T1"], [2, "P1-T1, P1-T2, P2-T1, P3-T1"], [3, "P2-T1, P3-T1"],
      [4, "P3-T1"], [12, "P1-T2, P1-T1, P2-T1"], [16, "P2-T1, P1-T2"], [19, "P1-T2"], [20, "Nil"],
    ],
  },
  {
    name: "Tutorial 5 Q2b (kernel-level threads, slot 4)",
    tasks: tut05Q2Threads,
    config: threads("kernel-level-threads", 4, 7),
    rows: {
      "P1-T1": "r0-2 s2-9 r11-13",
      "P1-T2": "r2-6",
      "P2-T1": "r6-7 s7-14 r17-20",
      "P3-T1": "r7-11 r13-17",
    },
    pdfQueue: [
      [0, "P1-T1"], [2, "P1-T2, P2-T1, P3-T1"], [6, "P2-T1, P3-T1"], [7, "P3-T1"], [11, "P1-T1, P3-T1"],
      [13, "P3-T1"], [17, "P2-T1"], [20, "Nil"],
    ],
    pdfQueueComplete: true,
  },
  {
    name: "Tutorial 5 Q3a (user-level threads with event, slot 4)",
    tasks: tut05Q3Threads,
    config: threads("user-level-threads", 4, 7),
    rows: {
      "P1-T1": "r0-1 r2-3 e3-4 r9-10 r11-12",
      "P1-T2": "r1-2 r3-4 r10-11 r12-13",
      "P2-T1": "r4-5 s5-12 r17-20",
      "P3-T1": "r5-9 r13-17",
    },
    // The solution prints only some instants.
    pdfQueue: [
      [0, "P1-T1"], [1, "P1-T2, P1-T1, P2-T1, P3-T1"], [3, "P1-T2, P2-T1, P3-T1"], [4, "P2-T1, P3-T1, P1-T1, P1-T2"],
      [5, "P3-T1, P1-T1, P1-T2"], [9, "P1-T1, P1-T2, P3-T1"], [13, "P3-T1, P2-T1"], [17, "P2-T1"], [20, "Nil"],
    ],
  },
  {
    name: "Tutorial 5 Q3b (kernel-level threads with event, slot 4)",
    tasks: tut05Q3Threads,
    config: threads("kernel-level-threads", 4, 7),
    rows: {
      "P1-T1": "r0-2 e2-4 r11-13",
      "P1-T2": "r2-6",
      "P2-T1": "r6-7 s7-14 r17-20",
      "P3-T1": "r7-11 r13-17",
    },
    pdfQueue: [
      [0, "P1-T1"], [2, "P1-T2, P2-T1, P3-T1"], [6, "P2-T1, P3-T1, P1-T1"], [7, "P3-T1, P1-T1"], [11, "P1-T1, P3-T1"],
      [13, "P3-T1, P2-T1"], [17, "P2-T1"], [20, "Nil"],
    ],
    pdfQueueComplete: true,
    // P2-T1's syscall (7 units from T = 7) returns at 14, so it cannot be queued at T = 13.
    queueDiscrepancies: { 13: "P3-T1" },
  },
];

describe("state simulator reproduces the official solutions", () => {
  for (const pdf of cases) {
    describe(pdf.name, () => {
      const result = simulateStates(pdf.tasks, pdf.config);

      it("draws the same bars", () => {
        expect(describeRows(result.segments, Object.keys(pdf.rows))).toEqual(pdf.rows);
      });

      const pdfQueue = pdf.pdfQueue;
      if (pdfQueue === undefined) return;
      const discrepancies = pdf.queueDiscrepancies ?? {};
      const simLines = linesAt(result.snapshots.map(formatQueueLine), result.snapshots.map((snapshot) => fromTicks(snapshot.tick)));

      it("prints the solution's queue lines", () => {
        const agreed = pdfQueue.filter(([t]) => discrepancies[t] === undefined);
        expect(agreed.map(([t]) => simLines.get(t))).toEqual(agreed.map(([t, queue]) => queueLine(t, queue)));
      });

      if (pdf.pdfQueueComplete === true) {
        it("prints a line at exactly the solution's instants", () => {
          expect([...simLines.keys()]).toEqual(pdfQueue.map(([t]) => t));
        });
      }

      for (const [t, simulated] of Object.entries(discrepancies)) {
        it(`differs from the printed solution at T = ${t} (documented discrepancy)`, () => {
          const printed = pdfQueue.find(([pdfT]) => pdfT === Number(t));
          expect(printed).toBeDefined();
          expect(simLines.get(Number(t))).toBe(queueLine(Number(t), simulated));
          expect(simLines.get(Number(t))).not.toBe(queueLine(Number(t), printed?.[1] ?? ""));
        });
      }
    });
  }
});

describe("state simulator details", () => {
  it("keeps per-slot boxes and can merge touching runs", () => {
    const merged = mergeRunSegments([
      { row: "A", type: "run", start: 0, end: 100 },
      { row: "A", type: "run", start: 100, end: 200 },
      { row: "A", type: "syscall", start: 200, end: 300 },
      { row: "A", type: "run", start: 300, end: 400 },
    ]);
    expect(merged).toEqual([
      { row: "A", type: "run", start: 0, end: 200 },
      { row: "A", type: "syscall", start: 200, end: 300 },
      { row: "A", type: "run", start: 300, end: 400 },
    ]);
  });

  it("exposes queue snapshots as unit records", () => {
    const result = simulateStates(test2bProcesses, processRr(1, 3.3));
    const records = toQueueRecords(result.snapshots);
    expect(records[0]).toEqual({ t: 0, queue: ["P1"] });
    expect(records.at(-1)).toEqual({ t: 15, queue: [] });
  });

  it("formats queue lines like the solutions", () => {
    expect(formatQueueLine({ tick: toTicks(4), queue: ["P3-T1", "P2-T1"] })).toBe("T = 4, Q = P3-T1, P2-T1");
    expect(formatQueueLine({ tick: toTicks(5.3), queue: [] })).toBe("T = 5.3, Q = Nil");
  });

  it("does not block on an event whose target has already progressed", () => {
    const result = simulateStates(
      [
        { id: "A-T1", processId: "A", service: 3, arrival: 0 },
        { id: "A-T2", processId: "A", service: 2, arrival: 0, request: evt(1, "A-T1", 1) },
      ],
      threads("kernel-level-threads", 1, 1),
    );
    expect(result.segments.some((segment) => segment.type === "event")).toBe(false);
  });

  it("idles until the next arrival", () => {
    const result = simulateStates(
      [
        { id: "P1", processId: "P1", service: 1, arrival: 0 },
        { id: "P2", processId: "P2", service: 1, arrival: 2.5 },
      ],
      processRr(1, 1),
    );
    expect(describeRows(result.segments, ["P1", "P2"])).toEqual({ P1: "r0-1", P2: "r2.5-3.5" });
  });

  it("rejects invalid input loudly", () => {
    const base: TaskSpec = { id: "P1", processId: "P1", service: 2, arrival: 0 };
    expect(() => simulateStates([], processRr(1, 1))).toThrow(RangeError);
    expect(() => simulateStates([{ ...base, service: 1.5 }], processRr(1, 1))).toThrow(RangeError);
    expect(() => simulateStates([{ ...base, arrival: 0.001 }], processRr(1, 1))).toThrow(RangeError);
    expect(() => simulateStates([{ ...base, request: sys(2) }], processRr(1, 1))).toThrow(RangeError);
    expect(() => simulateStates([{ ...base, request: evt(1, "P9", 1) }], processRr(1, 1))).toThrow(RangeError);
    expect(() => simulateStates([base, { ...base, id: "P2" }], processRr(1, 1))).toThrow(RangeError);
    expect(() => simulateStates([base], processRatio(1, 1))).toThrow(RangeError);
  });

  it("fails loudly on an event that can never be released", () => {
    expect(() =>
      simulateStates(
        [
          { id: "A-T1", processId: "A", service: 3, arrival: 0, request: evt(1, "A-T2", 2) },
          { id: "A-T2", processId: "A", service: 3, arrival: 0, request: evt(1, "A-T1", 2) },
        ],
        threads("kernel-level-threads", 1, 1),
      ),
    ).toThrow(/Deadlock/);
  });
});

describe("PRIORITY_RATIO_COUNTER edge case (2 high : 1 low)", () => {
  /*
   * Chosen reading: a low pick, even one forced because no high is ready,
   * completes the cycle and resets the high counter. Here H1 runs (1 of 2
   * highs), the high queue is empty so L1 is taken instead, and the cycle
   * restarts: H2 and H3 then both run before L2. The alternative reading
   * (the cycle keeps its one used high slot, so only H2 runs before L2) is
   * not supported by any official solution; the printed 2A Q2b / 2B Q2b
   * diagrams do not reach this situation.
   */
  it("restarts the cycle after a forced low pick", () => {
    const result = simulateStates(
      [
        { id: "H1", processId: "H1", service: 1, arrival: 0, priority: "high" },
        { id: "L1", processId: "L1", service: 1, arrival: 0, priority: "low" },
        { id: "L2", processId: "L2", service: 1, arrival: 0, priority: "low" },
        { id: "H2", processId: "H2", service: 1, arrival: 1.5, priority: "high" },
        { id: "H3", processId: "H3", service: 1, arrival: 1.5, priority: "high" },
      ],
      processRatio(1, 1),
    );
    const order = result.segments
      .filter((segment) => segment.type === "run")
      .sort((a, b) => a.start - b.start)
      .map((segment) => segment.row);
    expect(order).toEqual(["H1", "L1", "H2", "H3", "L2"]);
  });
});

describe("ticks", () => {
  it("converts units to integer ticks without float drift", () => {
    expect(toTicks(0.1) + toTicks(0.2)).toBe(toTicks(0.3));
    expect(toTicks(4.6)).toBe(460);
    expect(toTicks(4)).toBe(toTicks(4.0));
    expect(fromTicks(530)).toBe(5.3);
    expect(formatTicks(1)).toBe("0.01");
  });

  it("rejects values finer than the resolution or non-finite", () => {
    expect(() => toTicks(0.005)).toThrow(RangeError);
    expect(() => toTicks(Number.NaN)).toThrow(RangeError);
    expect(() => fromTicks(1.5)).toThrow(RangeError);
  });
});
