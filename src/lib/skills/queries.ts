import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { db } from "@/lib/db";
import { GENERATORS } from "@/lib/generators";
import { WORKBOOKS } from "@/lib/workbooks/definitions";
import { PREVIEW_PAGES } from "@/lib/workbooks/save";

/** Fine-motor sections in plan order, with counts, ages and a cover sheet. */
export async function getSkillSections() {
  "use cache";
  cacheLife("hours");
  cacheTag("worksheets");
  const gens = GENERATORS.filter((g) => g.category === "skills");
  const rows = await db.section.findMany({
    where: { slug: { in: gens.map((g) => g.section) } },
    select: {
      slug: true,
      _count: { select: { worksheets: { where: { status: "PUBLISHED" } } } },
      worksheets: { where: { status: "PUBLISHED" }, orderBy: { slug: "asc" }, take: 1, select: { id: true, previewWidth: true, previewHeight: true } },
    },
  });
  return gens.map((g) => {
    const r = rows.find((x) => x.slug === g.section);
    return {
      slug: g.section,
      name: g.name,
      description: g.description,
      count: r?._count.worksheets ?? 0,
      ages: [...new Set(g.combos().map((c) => c.ageGroup))].sort(),
      cover: r?.worksheets[0] ?? null,
    };
  });
}

export type WorkbookCard = Awaited<ReturnType<typeof getWorkbooks>>[number];

/** Published workbooks (pack + its multi-page sheet), in the order of WORKBOOKS. */
export async function getWorkbooks() {
  "use cache";
  cacheLife("hours");
  cacheTag("packs");
  cacheTag("worksheets");
  const packs = await db.pack.findMany({
    where: { priceTier: "workbook", published: true, slug: { in: WORKBOOKS.map((w) => w.slug) } },
    include: { items: { take: 1, include: { worksheet: { select: { id: true, slug: true, pageCount: true, previewWidth: true, previewHeight: true, status: true } } } } },
  });
  return WORKBOOKS.flatMap((w) => {
    const p = packs.find((x) => x.slug === w.slug);
    const sheet = p?.items[0]?.worksheet;
    if (!p || !sheet || sheet.status !== "PUBLISHED") return [];
    return [
      {
        packId: p.id,
        slug: w.slug,
        title: p.title,
        subtitle: w.subtitle,
        description: w.description,
        ages: w.ages,
        levels: w.levels,
        regions: w.regions ?? null,
        season: w.season ?? null,
        kind: w.slug.includes("draw") ? ("drawing" as const) : ("skills" as const),
        language: w.language,
        sheetId: sheet.id,
        sheetSlug: sheet.slug,
        pageCount: sheet.pageCount,
        previewWidth: sheet.previewWidth,
        previewHeight: sheet.previewHeight,
        previewPages: PREVIEW_PAGES,
      },
    ];
  });
}
