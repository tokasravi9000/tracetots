import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { db } from "@/lib/db";
import { getWorksheetCards } from "@/lib/worksheets/queries";
import { getWorkbooks } from "@/lib/skills/queries";
import { getPublicDrawings } from "@/lib/drawings/queries";
import type { EmbedRef } from "./content";

const cardSelect = {
  id: true,
  slug: true,
  title: true,
  excerpt: true,
  topic: true,
  language: true,
  coverKey: true,
  coverAlt: true,
  authorName: true,
  publishedAt: true,
  updatedAt: true,
  readMinutes: true,
} as const;

export type ArticleCard = {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  topic: string;
  language: string;
  coverUrl: string | null;
  coverAlt: string;
  authorName: string;
  publishedAt: Date;
  updatedAt: Date;
  readMinutes: number;
};

/** Public URL of an uploaded article image (cover or in-text). */
export const articleImageUrl = (key: string) => `/api/articles/images/${key.replace(/^articles\//, "")}`;

type Row = { [K in keyof typeof cardSelect]: unknown } & { coverKey: string | null; publishedAt: Date | null };
const toCard = (r: Row): ArticleCard => ({
  ...(r as unknown as ArticleCard),
  coverUrl: r.coverKey ? articleImageUrl(r.coverKey) : null,
  publishedAt: r.publishedAt!,
});

/** Live = published and its date has come (a future date schedules it). */
const live = () => ({ status: "PUBLISHED" as const, publishedAt: { lte: new Date() } });

/** Newest live articles. `languages` limits the content language (Hindi only in India). */
export async function getArticles(options: { topic?: string; languages?: string[]; limit?: number; skip?: string } = {}) {
  "use cache";
  cacheLife("minutes"); // scheduled articles appear within minutes of their time
  cacheTag("articles");
  const rows = await db.article.findMany({
    where: {
      ...live(),
      ...(options.topic ? { topic: options.topic } : {}),
      ...(options.languages ? { language: { in: options.languages } } : {}),
      ...(options.skip ? { slug: { not: options.skip } } : {}),
    },
    orderBy: { publishedAt: "desc" },
    take: options.limit ?? 60,
    select: cardSelect,
  });
  return rows.map(toCard);
}

/** One live article with its body. */
export async function getArticle(slug: string) {
  "use cache";
  cacheLife("minutes");
  cacheTag("articles", `article:${slug}`);
  const row = await db.article.findFirst({ where: { slug, ...live() }, select: { ...cardSelect, body: true, seoTitle: true, seoDescription: true, focusKeywords: true } });
  return row ? { ...toCard(row), body: row.body, seoTitle: row.seoTitle, seoDescription: row.seoDescription, focusKeywords: row.focusKeywords } : null;
}

export async function getLiveArticleSlugs() {
  "use cache";
  cacheLife("minutes");
  cacheTag("articles");
  return db.article.findMany({ where: live(), select: { slug: true, updatedAt: true, language: true, topic: true }, orderBy: { publishedAt: "desc" } });
}

export type EmbedCard =
  | { kind: "worksheet"; slug: string; sheet: Awaited<ReturnType<typeof getWorksheetCards>>[number] }
  | { kind: "pack"; slug: string; title: string; description: string; href: string }
  | { kind: "workbook"; slug: string; title: string; description: string; href: string; sheetId: string; previewWidth: number; previewHeight: number }
  | { kind: "drawing"; slug: string; title: string; href: string; difficulty: string };

/** Card data for [[kind:slug]] embeds. Missing or unpublished items are left out (the card just doesn't show). */
export async function getEmbedCards(refs: EmbedRef[]): Promise<Map<string, EmbedCard>> {
  const of = (k: EmbedRef["kind"]) => [...new Set(refs.filter((r) => r.kind === k).map((r) => r.slug))];
  const [sheets, packs, books, drawings] = await Promise.all([
    getWorksheetCards(of("worksheet")),
    of("pack").length ? db.pack.findMany({ where: { slug: { in: of("pack") }, published: true }, select: { slug: true, title: true, description: true } }) : [],
    of("workbook").length ? getWorkbooks() : [],
    of("drawing").length ? getPublicDrawings() : [],
  ]);
  const out = new Map<string, EmbedCard>();
  for (const s of sheets) out.set(`worksheet:${s.slug}`, { kind: "worksheet", slug: s.slug, sheet: s });
  for (const p of packs) out.set(`pack:${p.slug}`, { kind: "pack", slug: p.slug, title: p.title, description: p.description, href: `/packs/${p.slug}` });
  for (const w of books.filter((b) => of("workbook").includes(b.slug)))
    out.set(`workbook:${w.slug}`, { kind: "workbook", slug: w.slug, title: w.title, description: w.subtitle, href: "/workbooks", sheetId: w.sheetId, previewWidth: w.previewWidth, previewHeight: w.previewHeight });
  for (const d of drawings.filter((x) => of("drawing").includes(x.slug)))
    out.set(`drawing:${d.slug}`, { kind: "drawing", slug: d.slug, title: `How to draw ${d.title.gb.toLowerCase()}`, href: `/how-to-draw/${d.slug}`, difficulty: d.difficulty });
  return out;
}

// ───────── Admin (not cached) ─────────

export async function adminListArticles() {
  return db.article.findMany({
    orderBy: [{ updatedAt: "desc" }],
    select: { id: true, slug: true, title: true, topic: true, language: true, status: true, publishedAt: true, updatedAt: true, readMinutes: true },
  });
}

export async function adminGetArticle(id: string) {
  return db.article.findUnique({ where: { id } });
}

/** Slugs for the "insert card" picker in the editor. */
export async function embedOptions() {
  const [sheets, packs, books, drawings] = await Promise.all([
    db.worksheet.findMany({ where: { status: "PUBLISHED" }, orderBy: { downloadCount: "desc" }, take: 400, select: { slug: true, title: true } }),
    db.pack.findMany({ where: { published: true }, select: { slug: true, title: true } }),
    getWorkbooks(),
    getPublicDrawings(),
  ]);
  return {
    worksheet: sheets.map((s) => ({ slug: s.slug, label: s.title })),
    pack: packs.map((p) => ({ slug: p.slug, label: p.title })),
    workbook: books.map((b) => ({ slug: b.slug, label: b.title })),
    drawing: drawings.map((d) => ({ slug: d.slug, label: d.title.gb })),
  };
}
