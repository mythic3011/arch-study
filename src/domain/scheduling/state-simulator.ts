/**
 * Process / thread state-transition simulator for the EIE3343 "timing diagram"
 * questions (Test 2A/2B Q2-Q3, Tutorial 5). Pure and deterministic: no DOM,
 * no randomness, integer ticks only (see ./ticks).
 *
 * Model
 * - A "kernel entity" (KE) is what the kernel dispatcher schedules:
 *   - level 'process': one KE per process (a process is a single-thread task);
 *   - level 'kernel-level-threads': one KE per thread;
 *   - level 'user-level-threads': one KE per process, holding all its threads.
 * - A KE runs for a slot of up to `quantum` units. Inside a slot, each unit is
 *   given to one ready thread of the KE in rotation order (only matters for
 *   user-level threads; every other KE has exactly one thread).
 * - Request "at unit N" fires after the thread has executed N units.
 *   - syscall: blocks the whole KE for `syscallDuration` (a user-level syscall
 *     blocks the whole process; a kernel-level syscall blocks only its thread).
 *   - event: blocks only the calling thread until `waitFor` has executed
 *     `untilUnits` units. If that is already true, there is no block.
 *
 * Tie-break rules (derived from the official solutions; each is one named rule)
 * - READY_BEFORE_TIMEOUT: at a decision instant T, every entity that becomes
 *   ready at T (or earlier during the slot) from outside the CPU - arrival,
 *   syscall return, event release - is enqueued before the entity whose slot
 *   just expired. Evidence: Test 2A Q5 RR "At t=2, ready queue = B, C, A" with
 *   C arriving as A times out; Test 2A Q2a T1 diagram (P2 runs 1-2, not P1).
 *   Matches runRoundRobin in ./uniprocessor. No solution contains an exact tie
 *   between a syscall return and a timeout; the same rule is applied.
 * - SIMULTANEOUS_EXTERNALS_BY_DECLARATION: externals are enqueued in
 *   (tick, declaration index) order.
 * - PRIORITY_RATIO_COUNTER: in 'priority-ratio' dispatch, the dispatcher takes
 *   `high` consecutive high-priority picks, then `low` low-priority picks. If
 *   the wanted queue is empty, it takes the other queue. A low pick made during
 *   the high turn counts towards the low turn. A high pick made during the low
 *   turn (low queue empty) does not end the low turn. The solutions never show
 *   an empty low queue at a low turn, so that branch is undocumented there.
 * - ULT_ROTATION: a user-level thread library gives each unit to the next
 *   ready thread after the one that last ran (declaration order, cyclic).
 *   A thread finishing or blocking on an event mid-slot hands the rest of the
 *   slot to the next ready thread; the slot ends early only on a syscall or
 *   when the process has no ready thread.
 * - BOX_PER_UNIT_FOR_MULTI_THREAD_ULT: in the diagrams a user-level process
 *   that declares more than one thread is drawn one box per unit; every other
 *   KE is drawn one box per slot (Test 2A Q3a: P1-T1 0-2 is one box, P2-T2
 *   5-6 | 6-7 are two boxes).
 *
 * Queue snapshots (the "T = x, Q = ..." lines) are taken at the start of every
 * box and once more at completion ("Q = Nil"). The running entity is listed
 * first. Queued entities are listed in the order the dispatcher will pick them
 * (for priority-ratio this is a projection of PRIORITY_RATIO_COUNTER). For a
 * user-level process the line lists threads: the running process's ready
 * threads that fit in the rest of its slot (rotation order), then each queued
 * process's ready threads (rotation order), then the running process's
 * remaining ready threads. No snapshot is taken when the CPU goes idle.
 */
import { formatTicks, fromTicks, TICKS_PER_UNIT, toTicks } from "./ticks";

export type TaskPriority = "high" | "low";

export type TaskRequest =
  | { readonly kind: "syscall"; readonly atUnit: number }
  | { readonly kind: "event"; readonly atUnit: number; readonly waitFor: string; readonly untilUnits: number };

export interface TaskSpec {
  /** Row label, e.g. "P1" at process level or "P1-T2" at thread level. */
  readonly id: string;
  readonly processId: string;
  /** Service time in whole units. */
  readonly service: number;
  /** Arrival time in units (0.01 resolution). */
  readonly arrival: number;
  readonly priority?: TaskPriority;
  readonly request?: TaskRequest;
}

export type SchedulingLevel = "process" | "user-level-threads" | "kernel-level-threads";

export type QuantumRule =
  | { readonly kind: "fixed"; readonly units: number }
  | { readonly kind: "by-priority"; readonly high: number; readonly low: number };

export type DispatchRule =
  | { readonly kind: "fifo" }
  | { readonly kind: "priority-ratio"; readonly high: number; readonly low: number };

export interface StateSimulatorConfig {
  readonly level: SchedulingLevel;
  /** Syscall blocking duration in units (0.01 resolution). */
  readonly syscallDuration: number;
  readonly quantum: QuantumRule;
  readonly dispatch: DispatchRule;
}

export type StateSegmentType = "run" | "syscall" | "event";

/** One drawn bar. Times are integer ticks (see TICKS_PER_UNIT). */
export interface StateSegment {
  readonly row: string;
  readonly type: StateSegmentType;
  readonly start: number;
  readonly end: number;
}

/** Ready-queue contents at a decision instant; `tick` is integer ticks. */
export interface QueueSnapshot {
  readonly tick: number;
  readonly queue: readonly string[];
}

/** Queue snapshot in units, the shape students answer with. */
export interface QueueRecord {
  readonly t: number;
  readonly queue: readonly string[];
}

export interface StateSimulationResult {
  readonly rows: readonly string[];
  readonly segments: readonly StateSegment[];
  readonly snapshots: readonly QueueSnapshot[];
  /** Completion tick per row. */
  readonly completions: Readonly<Record<string, number>>;
}

type ThreadStatus = "pending" | "ready" | "syscall" | "event" | "done";

interface ThreadState {
  readonly spec: TaskSpec;
  readonly index: number;
  readonly arrivalTick: number;
  executed: number;
  status: ThreadStatus;
  blockStart: number;
}

interface KernelEntity {
  readonly threads: ThreadState[];
  readonly priority: TaskPriority | undefined;
  readonly boxPerUnit: boolean;
  lastRun: number;
  queued: boolean;
  syscallBlocked: boolean;
}

interface External {
  readonly tick: number;
  readonly thread: ThreadState;
}

interface RatioState {
  highCount: number;
  lowCount: number;
}

export function simulateStates(tasks: readonly TaskSpec[], config: StateSimulatorConfig): StateSimulationResult {
  validate(tasks, config);
  const threads: ThreadState[] = tasks.map((spec, index) => ({
    spec,
    index,
    arrivalTick: toTicks(spec.arrival),
    executed: 0,
    status: "pending",
    blockStart: 0,
  }));
  const entities = buildEntities(threads, config.level);
  const entityOf = new Map<ThreadState, KernelEntity>();
  for (const entity of entities) for (const thread of entity.threads) entityOf.set(thread, entity);
  const byId = new Map(threads.map((thread) => [thread.spec.id, thread]));
  const syscallTicks = toTicks(config.syscallDuration);

  const segments: StateSegment[] = [];
  const snapshots: QueueSnapshot[] = [];
  const completions: Record<string, number> = {};
  const queue: KernelEntity[] = [];
  const ratio: RatioState = { highCount: 0, lowCount: 0 };
  let pending: External[] = threads.map((thread) => ({ tick: thread.arrivalTick, thread }));
  let running: KernelEntity | null = null;
  let time = 0;

  const isReady = (entity: KernelEntity) =>
    !entity.syscallBlocked && entity.threads.some((thread) => thread.status === "ready");

  // SIMULTANEOUS_EXTERNALS_BY_DECLARATION + the "outside the CPU" half of READY_BEFORE_TIMEOUT.
  const processExternals = (now: number) => {
    const due = pending
      .filter((external) => external.tick <= now)
      .sort((a, b) => a.tick - b.tick || a.thread.index - b.thread.index);
    if (due.length === 0) return;
    pending = pending.filter((external) => external.tick > now);
    for (const { thread } of due) {
      const entity = requireEntity(entityOf, thread);
      if (thread.status === "syscall") entity.syscallBlocked = false;
      thread.status = "ready";
      if (entity !== running && !entity.queued && isReady(entity)) {
        entity.queued = true;
        queue.push(entity);
      }
    }
  };

  const allDone = () => threads.every((thread) => thread.status === "done");

  while (!allDone()) {
    processExternals(time);
    if (queue.length === 0) {
      const next = pending.reduce<number | null>((min, external) => (min === null || external.tick < min ? external.tick : min), null);
      if (next === null) {
        const stuck = threads.filter((thread) => thread.status !== "done").map((thread) => thread.spec.id);
        throw new Error(`Deadlock: no runnable or pending entity, still waiting: ${stuck.join(", ")}`);
      }
      time = Math.max(time, next);
      continue;
    }

    const entity = pickNext(queue, ratio, config.dispatch);
    entity.queued = false;
    running = entity;
    let unitsLeft = quantumFor(entity, config.quantum);
    const slotStart = time;
    let slotRow: string | null = null;

    while (true) {
      const thread = nextInRotation(entity);
      if (thread === null) throw new Error("Internal error: dispatched entity has no ready thread");
      if (entity.boxPerUnit || slotRow === null) {
        snapshots.push({ tick: time, queue: describeQueue(entity, unitsLeft, queue, ratio, config.dispatch) });
      }
      slotRow = thread.spec.id;
      const unitStart = time;
      time += TICKS_PER_UNIT;
      unitsLeft -= 1;
      thread.executed += 1;
      entity.lastRun = entity.threads.indexOf(thread);
      if (entity.boxPerUnit) segments.push({ row: thread.spec.id, type: "run", start: unitStart, end: time });

      const request = thread.spec.request;
      if (thread.executed === thread.spec.service) {
        thread.status = "done";
        completions[thread.spec.id] = time;
      } else if (request !== undefined && thread.executed === request.atUnit) {
        if (request.kind === "syscall") {
          thread.status = "syscall";
          entity.syscallBlocked = true;
          segments.push({ row: thread.spec.id, type: "syscall", start: time, end: time + syscallTicks });
          pending.push({ tick: time + syscallTicks, thread });
        } else {
          const target = requireThread(byId, request.waitFor);
          if (target.executed < request.untilUnits) {
            thread.status = "event";
            thread.blockStart = time;
          }
        }
      }
      releaseWaiters(threads, thread, time, segments, pending);
      processExternals(time);

      if (unitsLeft > 0 && isReady(entity)) continue;
      if (!entity.boxPerUnit) segments.push({ row: slotRow, type: "run", start: slotStart, end: time });
      running = null;
      // READY_BEFORE_TIMEOUT: the expired entity goes behind everything processed above.
      if (isReady(entity)) {
        entity.queued = true;
        queue.push(entity);
      }
      break;
    }
  }
  snapshots.push({ tick: time, queue: [] });

  const rows = tasks.map((task) => task.id);
  const rowOrder = new Map(rows.map((row, index) => [row, index]));
  segments.sort((a, b) => (rowOrder.get(a.row) ?? 0) - (rowOrder.get(b.row) ?? 0) || a.start - b.start);
  return { rows, segments, snapshots, completions };
}

function buildEntities(threads: ThreadState[], level: SchedulingLevel): KernelEntity[] {
  if (level !== "user-level-threads") {
    return threads.map((thread) => makeEntity([thread], false));
  }
  const groups = new Map<string, ThreadState[]>();
  for (const thread of threads) {
    const group = groups.get(thread.spec.processId);
    if (group === undefined) groups.set(thread.spec.processId, [thread]);
    else group.push(thread);
  }
  return [...groups.values()].map((group) => makeEntity(group, group.length > 1));
}

function makeEntity(threads: ThreadState[], boxPerUnit: boolean): KernelEntity {
  return { threads, priority: threads[0]?.spec.priority, boxPerUnit, lastRun: -1, queued: false, syscallBlocked: false };
}

function requireEntity(map: Map<ThreadState, KernelEntity>, thread: ThreadState): KernelEntity {
  const entity = map.get(thread);
  if (entity === undefined) throw new Error(`Internal error: thread ${thread.spec.id} has no kernel entity`);
  return entity;
}

function requireThread(map: Map<string, ThreadState>, id: string): ThreadState {
  const thread = map.get(id);
  if (thread === undefined) throw new Error(`Unknown thread ${id}`);
  return thread;
}

function releaseWaiters(
  threads: readonly ThreadState[],
  target: ThreadState,
  now: number,
  segments: StateSegment[],
  pending: External[],
): void {
  for (const waiter of threads) {
    const request = waiter.spec.request;
    if (waiter.status !== "event" || request?.kind !== "event" || request.waitFor !== target.spec.id) continue;
    if (target.executed < request.untilUnits) continue;
    segments.push({ row: waiter.spec.id, type: "event", start: waiter.blockStart, end: now });
    // Becomes ready through the external path so READY_BEFORE_TIMEOUT applies.
    waiter.status = "pending";
    pending.push({ tick: now, thread: waiter });
  }
}

/** ULT_ROTATION: ready threads starting after the one that ran last. */
function rotationOrder(entity: KernelEntity): ThreadState[] {
  const count = entity.threads.length;
  const ordered: ThreadState[] = [];
  for (let offset = 1; offset <= count; offset += 1) {
    const thread = entity.threads[(entity.lastRun + offset + count) % count];
    if (thread !== undefined && thread.status === "ready") ordered.push(thread);
  }
  return ordered;
}

function nextInRotation(entity: KernelEntity): ThreadState | null {
  return rotationOrder(entity)[0] ?? null;
}

function quantumFor(entity: KernelEntity, rule: QuantumRule): number {
  if (rule.kind === "fixed") return rule.units;
  if (entity.priority === undefined) throw new Error("By-priority quantum needs a priority on every task");
  return entity.priority === "high" ? rule.high : rule.low;
}

/** PRIORITY_RATIO_COUNTER (or FIFO): removes the next entity from `queue` and updates `ratio`. */
function pickNext(queue: KernelEntity[], ratio: RatioState, rule: DispatchRule): KernelEntity {
  if (rule.kind === "fifo") {
    const head = queue.shift();
    if (head === undefined) throw new Error("Internal error: pick from empty queue");
    return head;
  }
  const highIndex = queue.findIndex((entity) => entity.priority === "high");
  const lowIndex = queue.findIndex((entity) => entity.priority === "low");
  const highTurn = ratio.highCount < rule.high;
  let takeHigh: boolean;
  if (highTurn) takeHigh = highIndex >= 0;
  else takeHigh = lowIndex < 0;
  const index = takeHigh ? highIndex : lowIndex;
  if (index < 0) throw new Error("Internal error: pick from empty queue");
  const [picked] = queue.splice(index, 1);
  if (picked === undefined) throw new Error("Internal error: pick from empty queue");
  if (takeHigh) {
    ratio.highCount += 1;
  } else {
    ratio.lowCount += 1;
    if (ratio.lowCount >= rule.low) {
      ratio.highCount = 0;
      ratio.lowCount = 0;
    }
  }
  return picked;
}

function projectedOrder(queue: readonly KernelEntity[], ratio: RatioState, rule: DispatchRule): KernelEntity[] {
  const copy = [...queue];
  const state: RatioState = { ...ratio };
  const order: KernelEntity[] = [];
  while (copy.length > 0) order.push(pickNext(copy, state, rule));
  return order;
}

function describeQueue(
  running: KernelEntity,
  unitsLeft: number,
  queue: readonly KernelEntity[],
  ratio: RatioState,
  rule: DispatchRule,
): string[] {
  const own = rotationOrder(running).map((thread) => thread.spec.id);
  const now = own.slice(0, unitsLeft);
  const later = own.slice(unitsLeft);
  const queued = projectedOrder(queue, ratio, rule).flatMap((entity) => rotationOrder(entity).map((thread) => thread.spec.id));
  return [...now, ...queued, ...later];
}

function validate(tasks: readonly TaskSpec[], config: StateSimulatorConfig): void {
  if (tasks.length === 0) throw new RangeError("At least one task is required");
  const ids = new Set<string>();
  for (const task of tasks) {
    if (task.id.trim() === "") throw new RangeError("Task id must not be empty");
    if (ids.has(task.id)) throw new RangeError(`Duplicate task id ${task.id}`);
    ids.add(task.id);
    requirePositiveInteger(task.service, `${task.id} service`);
    if (task.arrival < 0) throw new RangeError(`${task.id} arrival must not be negative`);
    toTicks(task.arrival);
  }
  const byId = new Map(tasks.map((task) => [task.id, task]));
  for (const task of tasks) {
    const request = task.request;
    if (request === undefined) continue;
    requirePositiveInteger(request.atUnit, `${task.id} request unit`);
    if (request.atUnit >= task.service) throw new RangeError(`${task.id} request unit must be below its service time`);
    if (request.kind === "event") {
      const target = byId.get(request.waitFor);
      if (target === undefined) throw new RangeError(`${task.id} waits for unknown task ${request.waitFor}`);
      if (target.id === task.id) throw new RangeError(`${task.id} cannot wait for itself`);
      requirePositiveInteger(request.untilUnits, `${task.id} event target units`);
      if (request.untilUnits > target.service) throw new RangeError(`${task.id} waits for more units than ${target.id} has`);
    }
  }
  if (tasks.some((task) => task.request?.kind === "syscall")) {
    if (!(config.syscallDuration > 0)) throw new RangeError("Syscall duration must be positive");
  }
  toTicks(config.syscallDuration);

  if (config.level === "process") {
    const seen = new Set<string>();
    for (const task of tasks) {
      if (seen.has(task.processId)) throw new RangeError(`Process level allows one task per process (${task.processId})`);
      seen.add(task.processId);
    }
  }
  if (config.level === "user-level-threads") {
    const priorities = new Map<string, TaskPriority | undefined>();
    for (const task of tasks) {
      if (priorities.has(task.processId) && priorities.get(task.processId) !== task.priority) {
        throw new RangeError(`Threads of ${task.processId} must share one priority under user-level threads`);
      }
      priorities.set(task.processId, task.priority);
    }
  }

  if (config.quantum.kind === "fixed") {
    requirePositiveInteger(config.quantum.units, "quantum");
  } else {
    requirePositiveInteger(config.quantum.high, "high quantum");
    requirePositiveInteger(config.quantum.low, "low quantum");
  }
  if (config.dispatch.kind === "priority-ratio") {
    requirePositiveInteger(config.dispatch.high, "high dispatch ratio");
    requirePositiveInteger(config.dispatch.low, "low dispatch ratio");
  }
  const needsPriority = config.quantum.kind === "by-priority" || config.dispatch.kind === "priority-ratio";
  if (needsPriority) {
    const missing = tasks.filter((task) => task.priority === undefined).map((task) => task.id);
    if (missing.length > 0) throw new RangeError(`Priority required for: ${missing.join(", ")}`);
  }
}

function requirePositiveInteger(value: number, label: string): void {
  if (!Number.isInteger(value) || value < 1) throw new RangeError(`${label} must be a positive integer, got ${value}`);
}

/** "T = 4, Q = P3-T1, P2-T1" or "T = 16, Q = Nil". */
export function formatQueueLine(snapshot: QueueSnapshot): string {
  const queue = snapshot.queue.length === 0 ? "Nil" : snapshot.queue.join(", ");
  return `T = ${formatTicks(snapshot.tick)}, Q = ${queue}`;
}

/** Snapshots converted to units, for answer grading. */
export function toQueueRecords(snapshots: readonly QueueSnapshot[]): QueueRecord[] {
  return snapshots.map((snapshot) => ({ t: fromTicks(snapshot.tick), queue: [...snapshot.queue] }));
}

/** Merges touching run segments of the same row (for comparing against diagrams that split or join boxes). */
export function mergeRunSegments(segments: readonly StateSegment[]): StateSegment[] {
  const merged: StateSegment[] = [];
  for (const segment of segments) {
    const last = merged[merged.length - 1];
    if (last !== undefined && segment.type === "run" && last.type === "run" && last.row === segment.row && last.end === segment.start) {
      merged[merged.length - 1] = { ...last, end: segment.end };
    } else {
      merged.push(segment);
    }
  }
  return merged;
}
