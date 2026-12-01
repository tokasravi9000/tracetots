import "server-only";
import { ensureShaper } from "@/lib/sheets/devanagari";
import { loadHindiData, type Letter, type Word } from "@/lib/hindi/data";
import { loadArt, type Art } from "@/lib/art/library";
import { drawArt } from "@/lib/art/draw";
import { INK, type SheetDoc } from "@/lib/sheets/doc";
import type { AgeGroup } from "./types";

/** Shared bits for the Hindi generators. */
export const HINDI = { language: "hi" as const, prepare: async () => { await ensureShaper(); await loadHindiData(); } };

/**
 * ASCII slug part for a letter's roman name. Case marks retroflex letters in the data
 * (ट "Ta" vs त "ta"), so an upper-case first letter is doubled to keep slugs unique.
 */
export const romanSlug = (roman: string) => (/^[A-Z]/.test(roman) ? roman[0]!.toLowerCase() + roman.toLowerCase() : roman.toLowerCase()).replace(/[^a-z0-9]+/g, "-");
export const romanSlugOf = (l: Letter) => romanSlug(l.roman);

/** Picture for a word (null when the word "needs art" or the file is missing). */
export function artFor(word: Word | undefined): Art | null {
  if (!word?.art) return null;
  return loadArt().find((a) => a.id === word.art && a.vector) ?? null;
}

/** Words that have a picture. */
export const withArt = (words: Word[]) => words.filter((w) => artFor(w));

export function picture(doc: SheetDoc, word: Word, x: number, y: number, size: number) {
  const art = artFor(word);
  if (art) drawArt(doc, art, x, y, size);
  else doc.items.push({ type: "rect", x, y, w: size, h: size, radius: 10, stroke: INK.ruling, width: 1, dash: [4, 4] });
}

export const AGE_NAME: Record<AgeGroup, string> = { "3-4": "Nursery", "4-5": "LKG", "5-6": "UKG" };
