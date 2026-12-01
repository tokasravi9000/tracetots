"use server";

import { updateTag } from "next/cache";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth/dal";
import { db } from "@/lib/db";
import { HINDI_LISTS, dbKey, loadHindiData, type HindiListKey } from "./data";

type R = { ok: boolean; message?: string };
const admin = async () => {
  const u = await getCurrentUser();
  return u?.role === "ADMIN" ? u : null;
};
const FORBIDDEN: R = { ok: false, message: "Admins only." };
const isListKey = (k: unknown): k is HindiListKey => typeof k === "string" && k in HINDI_LISTS;

/**
 * A list lost its review (un-marked or edited): sheets made from it go back to the review queue.
 * Returns how many were unpublished.
 */
async function unpublishSheetsUsing(key: HindiListKey) {
  const live = await db.worksheet.findMany({ where: { language: "hi", status: "PUBLISHED" }, select: { id: true, generationParams: true } });
  const ids = live.filter((w) => ((w.generationParams as { reviewLists?: string[] })?.reviewLists ?? []).includes(key)).map((w) => w.id);
  if (ids.length) await db.worksheet.updateMany({ where: { id: { in: ids } }, data: { status: "PENDING_REVIEW" } });
  updateTag("worksheets");
  updateTag("taxonomy");
  return ids.length;
}

// ───────── Schemas: what each list must look like ─────────

const DEVA = /^[ऀ-ॿ◌‌‍ ]+$/; // Devanagari only (no Latin or Urdu letters inside Hindi text)
const deva = z.string().trim().min(1).max(40).regex(DEVA, "Use Devanagari letters only.");
const word = z.object({ word: deva, meaning: z.string().trim().min(1).max(60), art: z.string().regex(/^[a-z-]+\/[a-z0-9-]+$/).nullable() });
const letter = z.object({ letter: deva, roman: z.string().trim().min(1).max(12), flag: z.enum(["ri", "anusvara-visarga", "conjunct"]).optional() });
const SCHEMAS: Record<HindiListKey, z.ZodType> = {
  swar: z.array(letter).min(1),
  vyanjan: z.array(letter).min(1),
  matras: z.array(z.object({ matra: deva, vowel: deva, name: z.string().min(1), nameHi: deva, flag: z.enum(["ri", "anusvara-visarga"]).optional() })).min(1),
  "words.byLetter": z.record(deva, z.array(word)),
  "words.noMatra2": z.array(word).min(5),
  "words.noMatra3": z.array(word).min(5),
  // Every word under a matra must really contain that matra sign (उल्लू is not a ु word: its उ is the vowel letter).
  "words.byMatra": z.record(deva, z.array(word)).superRefine((lists, ctx) => {
    for (const [matra, words] of Object.entries(lists))
      for (const w of words) if (!w.word.includes(matra)) ctx.addIssue({ code: "custom", path: [matra], message: `“${w.word}” has no ${matra} matra.` });
  }),
  numbers: z.array(z.object({ n: z.number().int().min(1).max(100), numeral: z.string().regex(/^[०-९]+$/), name: deva })).length(100),
};

/** Mark a list reviewed by a native Hindi speaker (or take the mark away). */
export async function setListReviewedAction(input: unknown): Promise<R> {
  const me = await admin();
  if (!me) return FORBIDDEN;
  const p = z.object({ key: z.string(), reviewed: z.boolean(), reviewer: z.string().trim().max(80).optional() }).safeParse(input);
  if (!p.success || !isListKey(p.data.key)) return { ok: false, message: "Unknown list." };
  if (p.data.reviewed && !p.data.reviewer) return { ok: false, message: "Enter the name of the native Hindi speaker who checked it." };
  const current = (await loadHindiData(true))[p.data.key];
  const data = { reviewed: p.data.reviewed, reviewedBy: p.data.reviewed ? p.data.reviewer! : null, reviewedAt: p.data.reviewed ? new Date() : null };
  await db.contentList.upsert({ where: { key: dbKey(p.data.key) }, update: data, create: { key: dbKey(p.data.key), data: current.items as object, ...data } });
  await loadHindiData(true);
  if (p.data.reviewed) return { ok: true, message: `Marked reviewed by ${p.data.reviewer}.` };
  const n = await unpublishSheetsUsing(p.data.key);
  return { ok: true, message: `Marked as not reviewed.${n ? ` ${n} published sheets using it went back to the review queue.` : ""}` };
}

/** Save an edited list. Any change makes it "not reviewed" again. */
export async function saveListAction(input: unknown): Promise<R> {
  if (!(await admin())) return FORBIDDEN;
  const p = z.object({ key: z.string(), json: z.string().max(200_000) }).safeParse(input);
  if (!p.success || !isListKey(p.data.key)) return { ok: false, message: "Unknown list." };
  let parsed: unknown;
  try {
    parsed = JSON.parse(p.data.json);
  } catch (e) {
    return { ok: false, message: `That isn't valid JSON: ${(e as Error).message}` };
  }
  const check = SCHEMAS[p.data.key].safeParse(parsed);
  if (!check.success) {
    const i = check.error.issues[0]!;
    return { ok: false, message: `${i.path.join(" → ") || "list"}: ${i.message}` };
  }
  await db.contentList.upsert({
    where: { key: dbKey(p.data.key) },
    update: { data: check.data as object, reviewed: false, reviewedBy: null, reviewedAt: null },
    create: { key: dbKey(p.data.key), data: check.data as object },
  });
  await loadHindiData(true);
  const n = await unpublishSheetsUsing(p.data.key);
  return { ok: true, message: `Saved. The list now needs a new review${n ? ` and ${n} published sheets went back to the review queue` : ""}. Rebuild its sheets so they use the new words (see below).` };
}

/** Syllabus switches (include ऋ / अं अः / conjuncts). */
export async function saveHindiConfigAction(input: unknown): Promise<R> {
  if (!(await admin())) return FORBIDDEN;
  const p = z.object({ includeRi: z.boolean(), includeAnusvaraVisarga: z.boolean(), includeConjuncts: z.boolean() }).safeParse(input);
  if (!p.success) return { ok: false, message: "Something went wrong." };
  await db.contentList.upsert({ where: { key: dbKey("config") }, update: { data: p.data, reviewed: true }, create: { key: dbKey("config"), data: p.data, reviewed: true } });
  await loadHindiData(true);
  return { ok: true, message: "Saved. New generation jobs follow these switches." };
}

/** Stroke order for one letter (fractions of the letter's ink box). Empty start = unknown. */
export async function saveStrokesAction(input: unknown): Promise<R> {
  if (!(await admin())) return FORBIDDEN;
  const pt = z.tuple([z.number().min(0).max(1), z.number().min(0).max(1)]);
  const p = z.object({ letter: deva, start: pt.nullable(), strokes: z.array(z.array(pt).min(2)).max(8) }).safeParse(input);
  if (!p.success) return { ok: false, message: "Invalid stroke data." };
  const data = await loadHindiData(true);
  const letters = { ...data.strokes };
  if (!p.data.start) delete letters[p.data.letter];
  else letters[p.data.letter] = { start: p.data.start, strokes: p.data.strokes };
  await db.contentList.upsert({ where: { key: dbKey("strokes") }, update: { data: { letters } }, create: { key: dbKey("strokes"), data: { letters } } });
  await loadHindiData(true);
  return { ok: true, message: p.data.start ? "Saved. Rebuild the tracing sheets to show it." : "Removed: this letter shows no start dot or arrows." };
}

/** Publishes every pending Hindi sheet whose content lists are all reviewed. */
export async function publishReadyHindiAction(): Promise<R> {
  if (!(await admin())) return FORBIDDEN;
  const data = await loadHindiData(true);
  const pending = await db.worksheet.findMany({ where: { language: "hi", status: "PENDING_REVIEW" }, select: { id: true, generationParams: true } });
  const ready = pending.filter((w) => ((w.generationParams as { reviewLists?: string[] })?.reviewLists ?? []).every((k) => isListKey(k) && data[k].reviewed));
  if (!ready.length) return { ok: false, message: "No pending Hindi sheet is ready: mark its word lists reviewed first." };
  await db.worksheet.updateMany({ where: { id: { in: ready.map((w) => w.id) } }, data: { status: "PUBLISHED", publishedAt: new Date() } });
  updateTag("worksheets");
  updateTag("taxonomy");
  return { ok: true, message: `Published ${ready.length} Hindi sheets. ${pending.length - ready.length} still wait for reviews.` };
}
