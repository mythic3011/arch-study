/**
 * Game 5: resource allocation graph (RAG) drawing question. Fully generated
 * from the injected RandomSource. Pure; no display concerns.
 *
 * Edge semantics: an assignment edge goes resource -> process (the process
 * holds one instance); a request edge goes process -> resource (the process
 * waits for one instance). A process never holds and requests the same
 * resource, so an unordered pair has at most one edge.
 *
 * Deadlock is decided by graph reduction, which is exact for multi-instance
 * resources: repeatedly let any process whose pending requests all fit in the
 * free instances finish and release what it holds; processes that can never
 * finish are deadlocked.
 */
import type { RandomSource } from "@domain/shared/numbers";

export interface RagResource {
  readonly id: string;
  readonly instances: number;
}

export interface RagEdge {
  readonly from: string;
  readonly to: string;
}

export interface RagQuestion {
  readonly processes: readonly string[];
  readonly resources: readonly RagResource[];
  readonly edges: readonly RagEdge[];
  /** Plain-language description the student draws from. */
  readonly statements: readonly string[];
  readonly deadlocked: readonly string[];
  readonly prompt: string;
}

const edgeKey = (edge: RagEdge): string => `${edge.from}>${edge.to}`;

export function detectDeadlock(
  processes: readonly string[],
  resources: readonly RagResource[],
  edges: readonly RagEdge[],
): string[] {
  const isProcess = new Set(processes);
  const free = new Map(resources.map((r) => [r.id, r.instances]));
  for (const edge of edges) if (!isProcess.has(edge.from)) free.set(edge.from, (free.get(edge.from) ?? 0) - 1);
  const remaining = new Set(processes);
  let progress = true;
  while (progress) {
    progress = false;
    for (const p of [...remaining]) {
      const requests = edges.filter((e) => e.from === p);
      if (requests.every((e) => (free.get(e.to) ?? 0) >= 1)) {
        for (const held of edges.filter((e) => e.to === p)) free.set(held.from, (free.get(held.from) ?? 0) + 1);
        remaining.delete(p);
        progress = true;
      }
    }
  }
  return processes.filter((p) => remaining.has(p));
}

export function createRagQuestion(random: RandomSource): RagQuestion {
  const processes = Array.from({ length: random.int(3, 4) }, (_, i) => `P${i + 1}`);
  const resources: RagResource[] = Array.from({ length: random.int(2, 3) }, (_, i) => ({ id: `R${i + 1}`, instances: random.int(1, 2) }));
  const edges: RagEdge[] = [];
  const holds = new Set<string>();
  for (const resource of resources) {
    const pool = [...processes];
    const held = random.int(0, resource.instances);
    for (let i = 0; i < held; i += 1) {
      const holder = pool.splice(random.int(0, pool.length - 1), 1)[0];
      if (holder === undefined) break;
      edges.push({ from: resource.id, to: holder });
      holds.add(`${holder}>${resource.id}`);
    }
  }
  for (const process of processes) {
    for (const resource of resources) {
      if (!holds.has(`${process}>${resource.id}`) && random.int(0, 2) === 0) edges.push({ from: process, to: resource.id });
    }
  }
  if (edges.length < 4 || !edges.some((e) => e.from.startsWith("P")) || !edges.some((e) => e.to.startsWith("P"))) {
    return createRagQuestion(random);
  }
  const statements = [
    ...resources.map((r) => `${r.id} has ${r.instances} instance${r.instances > 1 ? "s" : ""}.`),
    ...edges.map((e) => (e.from.startsWith("P") ? `${e.from} is waiting for ${e.to}.` : `${e.to} holds one instance of ${e.from}.`)),
  ];
  return {
    processes,
    resources,
    edges,
    statements,
    deadlocked: detectDeadlock(processes, resources, edges),
    prompt: "Draw the resource allocation graph: drag from a resource to a process for 'holds', and from a process to a resource for 'waiting for'. Then say which processes are deadlocked (none if there is no deadlock).",
  };
}

export interface RagGrade {
  readonly missing: readonly RagEdge[];
  readonly extras: readonly RagEdge[];
  readonly correctCount: number;
  readonly expectedCount: number;
  readonly perfect: boolean;
}

export function gradeRagEdges(expected: readonly RagEdge[], drawn: readonly RagEdge[]): RagGrade {
  const want = new Set(expected.map(edgeKey));
  const got = new Set(drawn.map(edgeKey));
  const missing = expected.filter((e) => !got.has(edgeKey(e)));
  const extras = drawn.filter((e, i) => !want.has(edgeKey(e)) || drawn.findIndex((o) => edgeKey(o) === edgeKey(e)) !== i);
  const correctCount = expected.length - missing.length;
  return { missing, extras, correctCount, expectedCount: expected.length, perfect: missing.length === 0 && extras.length === 0 };
}

/** Same set of deadlocked processes, order ignored. */
export function gradeDeadlockSet(expected: readonly string[], answered: readonly string[]): boolean {
  return expected.length === answered.length && [...expected].sort().join(",") === [...answered].sort().join(",");
}

export function toggleEdge(edges: readonly RagEdge[], edge: RagEdge): RagEdge[] {
  const exists = edges.some((e) => edgeKey(e) === edgeKey(edge));
  return exists ? edges.filter((e) => edgeKey(e) !== edgeKey(edge)) : [...edges, edge];
}
