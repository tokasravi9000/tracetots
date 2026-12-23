import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { FESTIVALS, festivalBySlug, showingFestivals, type Festival, type FestivalLink } from "@/config/festivals";
import { getTaggedCounts, getTaggedSheets, type WorksheetCard } from "@/lib/worksheets/queries";

export type FestivalSummary = {
  slug: string;
  counts: { total: number; byCategory: Record<string, number> };
  /** A few sheets to show: the most downloaded one from each collection first. */
  sheets: WorksheetCard[];
};

async function summary(f: Festival, limit: number): Promise<FestivalSummary> {
  const [counts, top, ...firsts] = await Promise.all([
    getTaggedCounts(f.tags),
    getTaggedSheets(f.tags, { limit }),
    ...f.collections.map((c) => getTaggedSheets(f.tags, { category: c.category, limit: 1 })),
  ]);
  const picked = new Map<string, WorksheetCard>();
  for (const s of [...firsts.flat(), ...top]) if (picked.size < limit && !picked.has(s.id)) picked.set(s.id, s);
  return { slug: f.slug, counts, sheets: [...picked.values()] };
}

/**
 * Festivals to show on the home page today that have published sheets. Cached for an hour,
 * so a festival appears and disappears within an hour of its window opening or closing.
 */
export async function getShowingFestivals(): Promise<FestivalSummary[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("worksheets");
  const list = await Promise.all(showingFestivals(new Date()).map((f) => summary(f, 4)));
  return list.filter((s) => s.counts.total > 0);
}

/** Counts for every festival (the /festivals index). */
export async function getFestivalCounts() {
  const counts = await Promise.all(FESTIVALS.map((f) => getTaggedCounts(f.tags)));
  return Object.fromEntries(FESTIVALS.map((f, i) => [f.slug, counts[i]!])) as Record<string, FestivalSummary["counts"]>;
}

/** Festivals on now, as plain data for the header, menus and banner. */
export async function getFestivalLinks(): Promise<FestivalLink[]> {
  const showing = await getShowingFestivals();
  return showing.flatMap((s) => {
    const f = festivalBySlug(s.slug);
    return f
      ? [
          {
            slug: f.slug,
            label: f.navLabel,
            href: `/festivals/${f.slug}`,
            banner: f.banner,
            icon: `/art/${f.pictures[0]}.svg`,
            total: s.counts.total,
          },
        ]
      : [];
  });
}
