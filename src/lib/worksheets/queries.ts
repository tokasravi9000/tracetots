import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { db } from "@/lib/db";
import type { Prisma } from "@/generated/prisma/client";
import { canDownloadImage } from "./image-rules";
import { searchTerms } from "@/lib/search/terms";

/**
 * Public, cacheable worksheet queries. Everything here only returns PUBLISHED
 * sheets and is tagged "worksheets", so admin changes refresh it with updateTag.
 */

export const PAGE_SIZE = 24;

export type WorksheetCard = {
  id: string;
  slug: string;
  title: string;
  /** English subtitle for sheets in another language. */
  subtitle: string | null;
  /** Content language ("en", "hi"): set lang= on the title when not English. */
  language: string;
  categorySlug: string;
  categoryName: string;
  tint: string;
  ageLabel: string;
  previewKey: string;
  previewWidth: number;
  previewHeight: number;
  publishedAt: string | null;
  /** Published in the last 7 days. */
  isNew: boolean;
  isPremium: boolean;
  sectionName: string | null;
};

const cardSelect = {
  id: true,
  slug: true,
  title: true,
  subtitle: true,
  language: true,
  previewImageKey: true,
  previewWidth: true,
  previewHeight: true,
  publishedAt: true,
  isPremium: true,
  category: { select: { slug: true, name: true, tint: true } },
  section: { select: { name: true, slug: true } },
  grades: { select: { minAge: true, maxAge: true } },
} satisfies Prisma.WorksheetSelect;

type CardRow = Prisma.WorksheetGetPayload<{ select: typeof cardSelect }>;

export function ageRangeLabel(grades: { minAge: number; maxAge: number }[]) {
  if (!grades.length) return "";
  return `Age ${Math.min(...grades.map((g) => g.minAge))}–${Math.max(...grades.map((g) => g.maxAge))}`;
}

const toCard = (r: CardRow): WorksheetCard => ({
  id: r.id,
  slug: r.slug,
  title: r.title,
  subtitle: r.subtitle,
  language: r.language,
  categorySlug: r.category.slug,
  categoryName: r.category.name,
  tint: r.category.tint,
  ageLabel: ageRangeLabel(r.grades),
  previewKey: r.previewImageKey,
  previewWidth: r.previewWidth,
  previewHeight: r.previewHeight,
  publishedAt: r.publishedAt?.toISOString() ?? null,
  // Computed inside cached functions, so it refreshes with the cache (minutes to hours).
  isNew: Boolean(r.publishedAt && Date.now() - r.publishedAt.getTime() < 7 * 86_400_000),
  isPremium: r.isPremium,
  sectionName: r.section?.name ?? null,
});

// ───────── Taxonomy ─────────

export type GradeInfo = { id: string; slug: string; name: string; minAge: number; maxAge: number; localNames: string };

export async function getTaxonomy() {
  "use cache";
  cacheLife("days");
  cacheTag("taxonomy");

  const [grades, categories, skills, sections] = await Promise.all([
    db.grade.findMany({ orderBy: { sortOrder: "asc" }, include: { labels: true } }),
    db.category.findMany({ orderBy: { sortOrder: "asc" } }),
    db.skill.findMany({ orderBy: { name: "asc" }, select: { id: true, slug: true, name: true } }),
    db.section.findMany({
      orderBy: [{ category: { sortOrder: "asc" } }, { sortOrder: "asc" }],
      select: { slug: true, name: true, nativeName: true, language: true, description: true, category: { select: { slug: true } } },
    }),
  ]);

  return {
    grades: grades.map<GradeInfo>((g) => {
      // e.g. "Nursery · Preschool" or "LKG · Pre-K · Reception": names parents around the world use.
      const names = ["default", "US", "GB"]
        .map((r) => g.labels.find((l) => l.region === r)?.label)
        .filter((v, i, all): v is string => Boolean(v) && all.indexOf(v) === i);
      return {
        id: g.id,
        slug: g.slug,
        name: g.name,
        minAge: g.minAge,
        maxAge: g.maxAge,
        localNames: names.join(" · "),
      };
    }),
    categories: categories.map((c) => ({
      id: c.id,
      slug: c.slug,
      name: c.name,
      description: c.description ?? "",
      tint: c.tint,
    })),
    skills,
    sections: sections.map((sec) => ({
      slug: sec.slug,
      name: sec.name,
      nativeName: sec.nativeName,
      language: sec.language,
      description: sec.description ?? "",
      categorySlug: sec.category.slug,
    })),
  };
}

/** Published sheet counts per section and per activity ("Counting · 150 sheets"). Cached. */
export async function getSectionCounts() {
  "use cache";
  cacheLife("minutes");
  cacheTag("worksheets");
  const [bySection, byCategory] = await Promise.all([
    db.worksheet.groupBy({ by: ["sectionId"], where: { status: "PUBLISHED" }, _count: true }),
    db.worksheet.groupBy({ by: ["categoryId"], where: { status: "PUBLISHED" }, _count: true }),
  ]);
  const [sections, categories] = await Promise.all([
    db.section.findMany({ select: { id: true, slug: true } }),
    db.category.findMany({ select: { id: true, slug: true } }),
  ]);
  return {
    sections: Object.fromEntries(
      sections.map((x) => [x.slug, bySection.find((b) => b.sectionId === x.id)?._count ?? 0]),
    ) as Record<string, number>,
    categories: Object.fromEntries(
      categories.map((x) => [x.slug, byCategory.find((b) => b.categoryId === x.id)?._count ?? 0]),
    ) as Record<string, number>,
  };
}

// ───────── Library ─────────

export type LibraryFilters = {
  age?: string;
  category?: string;
  section?: string;
  skill?: string;
  /** Content language code ("en", "hi"). */
  language?: string;
  /** Only these content languages (region rule: Hindi only in India). */
  languages?: string[];
  /** Sheets with any of these tags (festival pages: "christmas"). Fixed by the page, never from the URL. */
  tags?: string[];
  q?: string;
  sort?: "newest" | "popular";
  page?: number;
};

/** "d", "letter d" or "alphabet d": a search for one letter of the alphabet. */
const LETTER_SEARCH = /^(?:(?:letter|alphabet)\s+)?([a-z])$/i;

/**
 * Sheets about one letter: "Trace the letter D", "D is for dog", "Dot marker: letter D".
 * A plain "contains" search for "d" would match every title with a d in it ("and", "draw").
 */
async function letterSheetIds(letter: string): Promise<string[]> {
  const named = `\\mletters?\\s+${letter}\\M`; // "letter D", "letters D"
  const isFor = `^${letter}\\s+is\\s+for\\M`; // "D is for dog"
  const rows = await db.$queryRaw<{ id: string }[]>`
    SELECT id FROM "Worksheet"
    WHERE title ~* ${named} OR title ~* ${isFor} OR coalesce(subtitle, '') ~* ${named}`;
  return rows.map((r) => r.id);
}

/**
 * The text-search part of a sheet query (library search and search suggestions share it).
 * Every word must match somewhere (title, subtitle, description, tags or skills), in any order:
 * "christmas colouring" finds "Colour the snowman" (tag christmas). US "color" finds "colour".
 */
async function searchWhere(q: string): Promise<Prisma.WorksheetWhereInput> {
  const letter = LETTER_SEARCH.exec(q)?.[1];
  if (letter) return { id: { in: await letterSheetIds(letter) } };
  const field = (t: string): Prisma.WorksheetWhereInput => ({
    OR: [
      { title: { contains: t, mode: "insensitive" } },
      { subtitle: { contains: t, mode: "insensitive" } },
      { description: { contains: t, mode: "insensitive" } },
      { tags: { some: { name: { contains: t, mode: "insensitive" } } } },
      { skills: { some: { name: { contains: t, mode: "insensitive" } } } },
    ],
  });
  return { AND: searchTerms(q).map(field) };
}

/** A few sheets for the search box while someone types: the most downloaded matches. */
export async function suggestWorksheets(q: string, languages: string[], limit = 5) {
  "use cache";
  cacheLife("hours");
  cacheTag("worksheets");
  const rows = await db.worksheet.findMany({
    where: { status: "PUBLISHED", language: { in: languages }, ...(await searchWhere(q)) },
    orderBy: [{ downloadCount: "desc" }, { publishedAt: "desc" }, { slug: "asc" }],
    take: limit,
    select: cardSelect,
  });
  return rows.map(toCard);
}

/** Published sheets in these languages (the "Search 2,454 worksheets" placeholder). */
export async function getPublishedCount(languages: string[]) {
  "use cache";
  cacheLife("hours");
  cacheTag("worksheets");
  return db.worksheet.count({ where: { status: "PUBLISHED", language: { in: languages } } });
}

export async function listWorksheets(filters: LibraryFilters) {
  "use cache";
  cacheLife("minutes");
  cacheTag("worksheets");

  const page = Math.max(1, filters.page ?? 1);
  const q = filters.q?.trim().slice(0, 80);
  const where: Prisma.WorksheetWhereInput = {
    status: "PUBLISHED",
    ...(filters.category ? { category: { slug: filters.category } } : {}),
    ...(filters.section ? { section: { slug: filters.section } } : {}),
    ...(filters.age ? { grades: { some: { slug: filters.age } } } : {}),
    ...(filters.skill ? { skills: { some: { slug: filters.skill } } } : {}),
    ...(filters.language ? { language: filters.language } : {}),
    ...(filters.languages ? { language: { in: filters.languages } } : {}),
    ...(filters.tags?.length ? { tags: { some: { slug: { in: filters.tags } } } } : {}),
    ...(q ? await searchWhere(q) : {}),
  };
  const orderBy: Prisma.WorksheetOrderByWithRelationInput[] =
    filters.sort === "popular"
      ? [{ downloadCount: "desc" }, { publishedAt: "desc" }]
      : [{ publishedAt: "desc" }, { title: "asc" }];

  const [rows, total] = await Promise.all([
    db.worksheet.findMany({ where, orderBy, skip: (page - 1) * PAGE_SIZE, take: PAGE_SIZE, select: cardSelect }),
    db.worksheet.count({ where }),
  ]);
  return { items: rows.map(toCard), total, page, pageCount: Math.max(1, Math.ceil(total / PAGE_SIZE)) };
}

export async function getPopularWorksheets(limit = 8) {
  "use cache";
  cacheLife("hours");
  cacheTag("worksheets");
  const rows = await db.worksheet.findMany({
    where: { status: "PUBLISHED" },
    orderBy: { downloadCount: "desc" },
    take: limit,
    select: cardSelect,
  });
  return rows.map(toCard);
}

/** Sheets published in the last `days` days (newest first), optionally for one age group. */
export async function getNewWorksheets(days: number, options: { age?: string; limit?: number; languages?: string[] } = {}) {
  "use cache";
  cacheLife("minutes");
  cacheTag("worksheets");
  const since = new Date(Date.now() - days * 86_400_000);
  const rows = await db.worksheet.findMany({
    where: {
      status: "PUBLISHED",
      publishedAt: { gte: since },
      ...(options.age ? { grades: { some: { slug: options.age } } } : {}),
      ...(options.languages ? { language: { in: options.languages } } : {}),
    },
    orderBy: { publishedAt: "desc" },
    take: options.limit ?? 60,
    select: cardSelect,
  });
  return rows.map(toCard);
}

/** "New today" = published since midnight UTC; falls back to the latest few so the section is never empty. */
export async function getNewToday(options: { age?: string; limit?: number; languages?: string[] } = {}) {
  "use cache";
  cacheLife("minutes");
  cacheTag("worksheets");
  const midnight = new Date();
  midnight.setUTCHours(0, 0, 0, 0);
  const where: Prisma.WorksheetWhereInput = {
    status: "PUBLISHED",
    ...(options.age ? { grades: { some: { slug: options.age } } } : {}),
    ...(options.languages ? { language: { in: options.languages } } : {}),
  };
  const today = await db.worksheet.findMany({
    where: { ...where, publishedAt: { gte: midnight } },
    orderBy: { publishedAt: "desc" },
    take: options.limit ?? 8,
    select: cardSelect,
  });
  if (today.length) return { isToday: true, items: today.map(toCard) };
  const latest = await db.worksheet.findMany({
    where,
    orderBy: { publishedAt: "desc" },
    take: options.limit ?? 4,
    select: cardSelect,
  });
  return { isToday: false, items: latest.map(toCard) };
}

// ───────── Festivals ─────────

/** Published sheets with any of `tags`, most downloaded first (festival pages, home page block). */
export async function getTaggedSheets(tags: string[], options: { category?: string; limit?: number } = {}) {
  "use cache";
  cacheLife("hours");
  cacheTag("worksheets");
  const rows = await db.worksheet.findMany({
    where: {
      status: "PUBLISHED",
      tags: { some: { slug: { in: tags } } },
      ...(options.category ? { category: { slug: options.category } } : {}),
    },
    orderBy: [{ downloadCount: "desc" }, { publishedAt: "desc" }, { slug: "asc" }],
    take: options.limit ?? 8,
    select: cardSelect,
  });
  return rows.map(toCard);
}

/** How many published sheets have any of `tags`: in all and per activity (category slug). */
export async function getTaggedCounts(tags: string[]) {
  "use cache";
  cacheLife("hours");
  cacheTag("worksheets");
  const [groups, categories] = await Promise.all([
    db.worksheet.groupBy({ by: ["categoryId"], where: { status: "PUBLISHED", tags: { some: { slug: { in: tags } } } }, _count: true }),
    db.category.findMany({ select: { id: true, slug: true } }),
  ]);
  const byCategory = Object.fromEntries(categories.map((c) => [c.slug, groups.find((g) => g.categoryId === c.id)?._count ?? 0])) as Record<string, number>;
  return { total: groups.reduce((n, g) => n + g._count, 0), byCategory };
}

/** Published sheets by slug, as cards (Parent Corner article embeds). */
export async function getWorksheetCards(slugs: string[]) {
  "use cache";
  cacheLife("hours");
  cacheTag("worksheets");
  if (!slugs.length) return [];
  const rows = await db.worksheet.findMany({ where: { status: "PUBLISHED", slug: { in: slugs } }, select: cardSelect });
  return rows.map(toCard);
}

// ───────── Detail ─────────

export async function getWorksheetBySlug(slug: string) {
  "use cache";
  cacheLife("hours");
  cacheTag("worksheets", `worksheet:${slug}`);
  const w = await db.worksheet.findFirst({
    where: { slug, status: "PUBLISHED" },
    select: {
      ...cardSelect,
      description: true,
      difficulty: true,
      pageCount: true,
      downloadCount: true,
      categoryId: true,
      source: true,
      generationParams: true,
      grades: {
        select: { id: true, slug: true, name: true, minAge: true, maxAge: true },
        orderBy: { sortOrder: "asc" },
      },
      skills: { select: { slug: true, name: true } },
      tags: { select: { slug: true, name: true } },
      files: { select: { paperSize: true } },
      subject: { select: { name: true } },
      packItems: { where: { pack: { published: true } }, select: { pack: { select: { slug: true, title: true } } } },
    },
  });
  if (!w) return null;
  return {
    ...toCard(w),
    sectionSlug: w.section?.slug ?? null,
    packs: w.packItems.map((p) => p.pack),
    description: w.description,
    difficulty: w.difficulty,
    pageCount: w.pageCount,
    downloadCount: w.downloadCount,
    categoryId: w.categoryId,
    subjectName: w.subject.name,
    grades: w.grades,
    skills: w.skills,
    tags: w.tags,
    paperSizes: w.files.map((f) => f.paperSize),
    imageDownload: canDownloadImage(w),
  };
}

export type WorksheetDetail = NonNullable<Awaited<ReturnType<typeof getWorksheetBySlug>>>;

/** Related sheets in the same language (English sheets never suggest Hindi ones). */
export async function getRelatedWorksheets(id: string, categoryId: string, gradeIds: string[], limit = 4, language = "en") {
  "use cache";
  cacheLife("hours");
  cacheTag("worksheets");
  const rows = await db.worksheet.findMany({
    where: {
      status: "PUBLISHED",
      id: { not: id },
      language,
      OR: [{ categoryId, grades: { some: { id: { in: gradeIds } } } }, { grades: { some: { id: { in: gradeIds } } } }],
    },
    orderBy: [{ downloadCount: "desc" }],
    take: limit * 3,
    select: { ...cardSelect, categoryId: true },
  });
  // Same activity first, then other sheets for the same age.
  rows.sort((a, b) => Number(b.categoryId === categoryId) - Number(a.categoryId === categoryId));
  return rows.slice(0, limit).map(toCard);
}

/** For sitemap.xml and generateStaticParams. */
export async function getPublishedSlugs() {
  "use cache";
  cacheLife("hours");
  cacheTag("worksheets");
  return db.worksheet.findMany({
    where: { status: "PUBLISHED" },
    select: { slug: true, updatedAt: true },
    orderBy: { downloadCount: "desc" },
  });
}

/** Published sheet counts per age group and activity, plus the most popular sheet in each activity. */
export async function getBrowseSummary() {
  "use cache";
  cacheLife("hours");
  cacheTag("worksheets");
  const [grades, categories] = await Promise.all([
    db.grade.findMany({
      orderBy: { sortOrder: "asc" },
      select: { slug: true, _count: { select: { worksheets: { where: { status: "PUBLISHED" } } } } },
    }),
    db.category.findMany({
      orderBy: { sortOrder: "asc" },
      select: {
        slug: true,
        _count: { select: { worksheets: { where: { status: "PUBLISHED" } } } },
        worksheets: {
          where: { status: "PUBLISHED" },
          orderBy: { downloadCount: "desc" },
          take: 1,
          select: { id: true, previewWidth: true, previewHeight: true, previewImageKey: true },
        },
      },
    }),
  ]);
  return {
    gradeCounts: Object.fromEntries(grades.map((g) => [g.slug, g._count.worksheets])),
    categories: Object.fromEntries(
      categories.map((c) => [c.slug, { count: c._count.worksheets, cover: c.worksheets[0] ?? null }]),
    ),
  };
}
