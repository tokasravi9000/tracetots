import "server-only";
import { db } from "@/lib/db";
import { ageRangeLabel, type WorksheetCard } from "./queries";

/** Per-user data. Always called with an id from the data access layer, never from the client. */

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
  status: true,
  category: { select: { slug: true, name: true, tint: true } },
  section: { select: { name: true } },
  grades: { select: { minAge: true, maxAge: true } },
} as const;

type Row = {
  id: string;
  slug: string;
  title: string;
  subtitle: string | null;
  language: string;
  previewImageKey: string;
  previewWidth: number;
  previewHeight: number;
  publishedAt: Date | null;
  isPremium: boolean;
  category: { slug: string; name: string; tint: string };
  section: { name: string } | null;
  grades: { minAge: number; maxAge: number }[];
};

const toCard = (r: Row): WorksheetCard => ({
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
  isNew: false,
  isPremium: r.isPremium,
  sectionName: r.section?.name ?? null,
});

export async function getSavedWorksheets(userId: string, limit?: number) {
  const rows = await db.favorite.findMany({
    where: { userId, worksheet: { status: "PUBLISHED" } },
    orderBy: { createdAt: "desc" },
    take: limit,
    select: { worksheet: { select: cardSelect } },
  });
  return rows.map((r) => toCard(r.worksheet));
}

export async function isSaved(userId: string, worksheetId: string) {
  return Boolean(await db.favorite.findUnique({ where: { userId_worksheetId: { userId, worksheetId } } }));
}

export const DOWNLOADS_PAGE_SIZE = 20;

export async function getDownloadHistory(userId: string, page = 1, limit = DOWNLOADS_PAGE_SIZE) {
  const where = { userId };
  const [rows, total] = await Promise.all([
    db.download.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
      select: {
        id: true,
        kind: true,
        paperSize: true,
        createdAt: true,
        worksheet: { select: cardSelect },
      },
    }),
    db.download.count({ where }),
  ]);
  return {
    total,
    pageCount: Math.max(1, Math.ceil(total / limit)),
    items: rows.map((r) => ({
      id: r.id,
      kind: r.kind,
      paperSize: r.paperSize,
      createdAt: r.createdAt,
      sheet: r.worksheet && r.worksheet.status === "PUBLISHED" ? toCard(r.worksheet) : null,
    })),
  };
}
