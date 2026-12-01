import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { createHash } from "node:crypto";
import { db } from "@/lib/db";
import { ageRangeLabel, type WorksheetCard } from "@/lib/worksheets/queries";

/** ISO week key, e.g. "2026-W47": picks change every Monday. */
export function weekKey(d = new Date()) {
  const t = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  const day = t.getUTCDay() || 7;
  t.setUTCDate(t.getUTCDate() + 4 - day);
  const year = t.getUTCFullYear();
  const week = Math.ceil(((t.getTime() - Date.UTC(year, 0, 1)) / 86_400_000 + 1) / 7);
  return `${year}-W${String(week).padStart(2, "0")}`;
}

async function candidates(gradeSlug: string) {
  "use cache";
  cacheLife("hours");
  cacheTag("worksheets");
  return db.worksheet.findMany({
    where: { status: "PUBLISHED", grades: { some: { slug: gradeSlug } } },
    select: {
      id: true, slug: true, title: true, subtitle: true, language: true, previewImageKey: true, previewWidth: true, previewHeight: true, publishedAt: true, isPremium: true,
      category: { select: { slug: true, name: true, tint: true } }, section: { select: { name: true } }, grades: { select: { minAge: true, maxAge: true } },
    },
  });
}

/** Four sheets for this child this week: one per activity where possible, skipping ones already downloaded. */
/** `languages`: content languages to pick from (Hindi only for visitors in India). */
export async function weeklyPicks(userId: string, childId: string, gradeSlug: string, count = 4, languages?: string[]): Promise<WorksheetCard[]> {
  const [all, done] = await Promise.all([
    candidates(gradeSlug),
    db.download.findMany({ where: { userId, worksheetId: { not: null } }, select: { worksheetId: true } }),
  ]);
  const seen = new Set(done.map((d) => d.worksheetId));
  const week = weekKey();
  const score = (id: string) => createHash("sha1").update(`${week}:${childId}:${id}`).digest("hex");
  const pool = all.filter((w) => !seen.has(w.id) && (!languages || languages.includes(w.language))).sort((a, b) => score(a.id).localeCompare(score(b.id)));
  const picked: typeof pool = [];
  for (const w of pool) if (picked.length < count && !picked.some((p) => p.category.slug === w.category.slug)) picked.push(w);
  for (const w of pool) if (picked.length < count && !picked.includes(w)) picked.push(w);
  return picked.map((r) => ({
    id: r.id, slug: r.slug, title: r.title, subtitle: r.subtitle, language: r.language, categorySlug: r.category.slug, categoryName: r.category.name, tint: r.category.tint,
    ageLabel: ageRangeLabel(r.grades), previewKey: r.previewImageKey, previewWidth: r.previewWidth, previewHeight: r.previewHeight,
    publishedAt: r.publishedAt?.toISOString() ?? null, isNew: false, isPremium: r.isPremium, sectionName: r.section?.name ?? null,
  }));
}
