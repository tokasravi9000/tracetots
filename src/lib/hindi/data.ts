import "server-only";
import { readFileSync } from "node:fs";
import path from "node:path";
import { db } from "@/lib/db";

/**
 * Hindi content data. Defaults live in /data/hindi/*.json (in git); admin edits and
 * native-speaker reviews are stored per list in the ContentList table and override the file.
 *
 * Generators are synchronous, so the data is loaded once per job with `await loadHindiData()`
 * (prepareGenerators does this) and read with the sync getters below.
 */

export type Word = { word: string; meaning: string; art: string | null };
export type Letter = { letter: string; roman: string; flag?: "ri" | "anusvara-visarga" | "conjunct" };
export type Matra = { matra: string; vowel: string; name: string; nameHi: string; flag?: "ri" | "anusvara-visarga" };
export type HindiNumber = { n: number; numeral: string; name: string };
/** Stroke order for one letter, in fractions (0..1) of the letter's ink box, y down. */
export type StrokeData = { start: [number, number] | null; strokes?: [number, number][][]; note?: string };
export type HindiConfig = { includeRi: boolean; includeAnusvaraVisarga: boolean; includeConjuncts: boolean };

/** Every editable list: key → file + path inside the file. */
export const HINDI_LISTS = {
  swar: { file: "swar.json", label: "Swar (vowels)" },
  vyanjan: { file: "vyanjan.json", label: "Vyanjan (consonants)" },
  matras: { file: "matras.json", label: "Matras" },
  "words.byLetter": { file: "words.json", part: "byLetter", label: "Picture words per letter" },
  "words.noMatra2": { file: "words.json", part: "noMatra2", label: "Two-letter words (no matra)" },
  "words.noMatra3": { file: "words.json", part: "noMatra3", label: "Three-letter words (no matra)" },
  "words.byMatra": { file: "words.json", part: "byMatra", label: "Words per matra" },
  numbers: { file: "numbers.json", label: "Hindi numbers १–१००" },
} as const;
export type HindiListKey = keyof typeof HINDI_LISTS;

type ListState<T> = { items: T; reviewed: boolean; reviewedBy: string | null; reviewedAt: string | null; edited: boolean };
type Snapshot = {
  config: HindiConfig;
  swar: ListState<Letter[]>;
  vyanjan: ListState<Letter[]>;
  matras: ListState<Matra[]>;
  "words.byLetter": ListState<Record<string, Word[]>>;
  "words.noMatra2": ListState<Word[]>;
  "words.noMatra3": ListState<Word[]>;
  "words.byMatra": ListState<Record<string, Word[]>>;
  numbers: ListState<HindiNumber[]>;
  strokes: Record<string, StrokeData>;
};

const DIR = path.join(process.cwd(), "data/hindi");
const readJson = (file: string) => JSON.parse(readFileSync(path.join(DIR, file), "utf8"));
export const dbKey = (k: string) => `hindi/${k}`;

/** The list as stored in the JSON file (defaults). */
export function fileList(key: HindiListKey) {
  const def = HINDI_LISTS[key];
  const json = readJson(def.file);
  const node = "part" in def ? json[def.part] : json;
  return { items: node.items, reviewed: Boolean(node.reviewed), reviewedBy: node.reviewedBy ?? null, reviewedAt: node.reviewedAt ?? null };
}

let snapshot: Snapshot | null = null;
let loadedAt = 0;

/**
 * Loads files + database overrides (cached for 20 s, so a job doesn't query per sheet).
 * Pass `fresh` after an admin edit.
 */
export async function loadHindiData(fresh = false): Promise<Snapshot> {
  if (snapshot && !fresh && Date.now() - loadedAt < 20_000) return snapshot;
  const rows = await db.contentList.findMany({ where: { key: { startsWith: "hindi/" } } });
  const row = (k: string) => rows.find((r) => r.key === dbKey(k));
  const lists = {} as Record<HindiListKey, ListState<unknown>>;
  for (const key of Object.keys(HINDI_LISTS) as HindiListKey[]) {
    const f = fileList(key);
    const r = row(key);
    lists[key] = r
      ? { items: r.data, reviewed: r.reviewed, reviewedBy: r.reviewedBy, reviewedAt: r.reviewedAt?.toISOString() ?? null, edited: true }
      : { ...f, edited: false };
  }
  const strokesRow = row("strokes");
  const configRow = row("config");
  snapshot = {
    ...(lists as unknown as Omit<Snapshot, "config" | "strokes">),
    config: { ...readJson("config.json"), ...((configRow?.data as object) ?? {}) },
    strokes: ((strokesRow?.data as { letters?: Record<string, StrokeData> }) ?? readJson("strokes.json")).letters ?? {},
  };
  loadedAt = Date.now();
  return snapshot;
}

export function hindi(): Snapshot {
  if (!snapshot) throw new Error("Hindi data not loaded: call `await loadHindiData()` first.");
  return snapshot;
}

// ───────── Filtered views (follow the syllabus switches in config.json) ─────────

const keep = (cfg: HindiConfig) => (x: { flag?: string }) =>
  !(x.flag === "ri" && !cfg.includeRi) && !(x.flag === "anusvara-visarga" && !cfg.includeAnusvaraVisarga) && !(x.flag === "conjunct" && !cfg.includeConjuncts);

export const swarLetters = () => hindi().swar.items.filter(keep(hindi().config));
export const vyanjanLetters = () => hindi().vyanjan.items.filter(keep(hindi().config));
/** Plain consonants only (no conjuncts), for barakhadi and sequences. */
export const simpleVyanjan = () => vyanjanLetters().filter((l) => l.flag !== "conjunct");
export const matraList = () => hindi().matras.items.filter(keep(hindi().config));
export const wordsFor = (letter: string) => hindi()["words.byLetter"].items[letter] ?? [];
export const wordsForMatra = (matra: string) => hindi()["words.byMatra"].items[matra] ?? [];
export const numbers = () => hindi().numbers.items;
/** Stroke data for a single letter. Undefined when unknown or when the data isn't loaded (e.g. the name maker): no arrows, never a guess. */
export const strokesFor = (letter: string): StrokeData | undefined => snapshot?.strokes[letter];

/** True when every list a sheet used has been reviewed by a native speaker. */
export const listsReviewed = (keys: HindiListKey[]) => keys.every((k) => hindi()[k].reviewed);

/**
 * For the publish guard: the names of content lists a sheet used that are not reviewed yet.
 * `params` is Worksheet.generationParams. Empty array = OK to publish.
 */
export async function unreviewedListsFor(params: unknown): Promise<string[]> {
  const keys = (params as { reviewLists?: string[] } | null)?.reviewLists;
  if (!keys?.length) return [];
  const data = await loadHindiData(true);
  return keys.filter((k) => k in HINDI_LISTS && !data[k as HindiListKey].reviewed).map((k) => HINDI_LISTS[k as HindiListKey].label);
}

export const reviewBlockedMessage = (lists: string[]) =>
  `Not yet: a native Hindi speaker must review ${lists.join(", ")} first (Admin → Hindi → Content data → Mark reviewed).`;
