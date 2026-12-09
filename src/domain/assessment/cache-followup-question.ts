/**
 * Cache-from-figure question (past-paper Q2b): a figure shows what every set
 * of a set-associative cache currently holds (tags and data bytes). The
 * student reads an access (hit or miss, value), says which set and tag a miss
 * updates, and lists every memory address whose data sits in one set.
 * Fully generated from the injected RandomSource; pure.
 */
import type { RandomSource } from "@domain/shared/numbers";
import { hexOf, type CalcField, type CalcQuestion } from "./calc-question";

const log2 = (n: number): number => Math.round(Math.log2(n));

export function createCacheFollowupQuestion(random: RandomSource): CalcQuestion {
  const ways = [1, 2, 2, 4][random.int(0, 3)] as number;
  const sets = [4, 8][random.int(0, 1)] as number;
  const byteBits = random.int(1, 2);
  const blockBytes = 2 ** byteBits;
  const setBits = log2(sets);
  const addressBits = random.int(setBits + byteBits + 3, setBits + byteBits + 6);
  const tagBits = addressBits - setBits - byteBits;
  const tagCount = 2 ** tagBits;

  // resident tags per set (distinct within a set) and data bytes per block
  const tags: number[][] = [];
  const data: number[][][] = [];
  for (let s = 0; s < sets; s += 1) {
    const pool = Array.from({ length: tagCount }, (_, t) => t);
    const row: number[] = [];
    for (let w = 0; w < ways; w += 1) row.push(pool.splice(random.int(0, pool.length - 1), 1)[0] as number);
    tags.push(row);
    data.push(row.map(() => Array.from({ length: blockBytes }, () => random.int(0, 255))));
  }

  const compose = (tag: number, set: number, byte: number): number => (tag * sets + set) * blockBytes + byte;
  const width = Math.ceil(addressBits / 4);
  const hit = random.int(0, 1) === 0;
  const accessSet = random.int(0, sets - 1);
  const accessByte = random.int(0, blockBytes - 1);
  const way = random.int(0, ways - 1);
  let accessTag: number;
  if (hit) {
    accessTag = tags[accessSet]?.[way] as number;
  } else {
    const absent = Array.from({ length: tagCount }, (_, t) => t).filter((t) => !(tags[accessSet] ?? []).includes(t));
    if (absent.length === 0) throw new Error("A set holds every possible tag; the cache would never miss");
    accessTag = absent[random.int(0, absent.length - 1)] as number;
  }
  const accessAddress = compose(accessTag, accessSet, accessByte);
  const value = hit ? (data[accessSet]?.[way]?.[accessByte] as number) : null;

  const listSet = random.int(0, sets - 1);
  const inSet = (tags[listSet] ?? []).flatMap((tag) => Array.from({ length: blockBytes }, (_, b) => compose(tag, listSet, b)));

  const fields: CalcField[] = [
    { key: "result", label: `Access 0x${hexOf(accessAddress, width)}: hit or miss?`, match: { kind: "choice", value: hit ? "Hit" : "Miss", options: ["Hit", "Miss"] }, display: hit ? "Hit" : "Miss" },
    { key: "value", label: "Byte read (hex; - if miss)", match: { kind: "hexOrNone", value }, display: value === null ? "-" : `${hexOf(value, 2)}H` },
    { key: "setUpdated", label: "Set updated on a miss (- if hit)", match: { kind: "intOrNone", value: hit ? null : accessSet }, display: hit ? "-" : String(accessSet) },
    { key: "tagUpdated", label: "Tag loaded on a miss (hex; - if hit)", match: { kind: "hexOrNone", value: hit ? null : accessTag }, display: hit ? "-" : `${hexOf(accessTag)}H` },
    {
      key: "inSet",
      label: `All addresses whose data is in Set ${listSet} (hex, separated by commas)`,
      match: { kind: "hexList", values: inSet },
      display: inSet.map((a) => hexOf(a, width)).join(", "),
    },
  ];

  const head = ["Set", ...Array.from({ length: ways }, (_, w) => [`Tag ${w}`, `Data ${w} (bytes 0..${blockBytes - 1})`]).flat()];
  const rows = tags.map((row, s) => [String(s), ...row.flatMap((tag, w) => [`${hexOf(tag)}H`, (data[s]?.[w] ?? []).map((b) => hexOf(b, 2)).join(" ")])]);
  const mapping = ways === 1 ? "direct-mapped" : `${ways}-way set associative`;
  return {
    kind: "cache-followup",
    prompt: `A ${mapping} cache has ${sets} sets and ${blockBytes}-byte blocks; the memory address is ${addressBits} bits (tag ${tagBits} | set ${setBits} | byte ${byteBits}). The figure shows the current contents of the cache. (1) The CPU reads address 0x${hexOf(accessAddress, width)}: is it a hit or a miss, and what byte is returned? (2) If it is a miss, which set and which tag are updated? (3) List all memory addresses whose data is currently held in Set ${listSet}.`,
    blocks: [{ type: "table", head, rows }],
    fields,
  };
}
