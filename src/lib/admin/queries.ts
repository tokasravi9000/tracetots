import "server-only";
import { db } from "@/lib/db";
import type { Prisma } from "@/generated/prisma/client";
import type { WorksheetStatus } from "@/generated/prisma/enums";

/** Admin reads are uncached: admins should always see the latest state. Callers must check the role. */

export const ADMIN_PAGE_SIZE = 25;

export async function listAdminWorksheets(opts: { q?: string; status?: WorksheetStatus; page: number; job?: string }) {
  const where: Prisma.WorksheetWhereInput = {
    ...(opts.status ? { status: opts.status } : {}),
    ...(opts.job ? { generationJobId: opts.job } : {}),
    ...(opts.q
      ? {
          OR: [
            { title: { contains: opts.q, mode: "insensitive" } },
            { slug: { contains: opts.q, mode: "insensitive" } },
          ],
        }
      : {}),
  };
  const [items, total, counts] = await Promise.all([
    db.worksheet.findMany({
      where,
      orderBy: [{ updatedAt: "desc" }],
      skip: (opts.page - 1) * ADMIN_PAGE_SIZE,
      take: ADMIN_PAGE_SIZE,
      select: {
        id: true,
        slug: true,
        title: true,
        status: true,
        source: true,
        downloadCount: true,
        updatedAt: true,
        previewWidth: true,
        previewHeight: true,
        category: { select: { name: true } },
      },
    }),
    db.worksheet.count({ where }),
    db.worksheet.groupBy({ by: ["status"], _count: true }),
  ]);
  return {
    items,
    total,
    pageCount: Math.max(1, Math.ceil(total / ADMIN_PAGE_SIZE)),
    statusCounts: Object.fromEntries(counts.map((c) => [c.status, c._count])) as Partial<
      Record<WorksheetStatus, number>
    >,
  };
}

export async function getWorksheetForEdit(id: string) {
  return db.worksheet.findUnique({
    where: { id },
    select: {
      id: true,
      slug: true,
      title: true,
      description: true,
      difficulty: true,
      status: true,
      source: true,
      previewWidth: true,
      previewHeight: true,
      category: { select: { slug: true } },
      subject: { select: { slug: true } },
      grades: { select: { slug: true } },
      skills: { select: { slug: true } },
      tags: { select: { slug: true } },
      files: { select: { paperSize: true, sizeBytes: true } },
    },
  });
}

export async function getFormOptions() {
  const [grades, categories, subjects, skills] = await Promise.all([
    db.grade.findMany({ orderBy: { sortOrder: "asc" }, select: { slug: true, name: true } }),
    db.category.findMany({ orderBy: { sortOrder: "asc" }, select: { slug: true, name: true } }),
    db.subject.findMany({ orderBy: { sortOrder: "asc" }, select: { slug: true, name: true } }),
    db.skill.findMany({ orderBy: { name: "asc" }, select: { slug: true, name: true } }),
  ]);
  return { grades, categories, subjects, skills };
}

export async function getPendingWorksheets() {
  return db.worksheet.findMany({
    where: { status: "PENDING_REVIEW" },
    orderBy: { createdAt: "asc" },
    select: {
      id: true,
      slug: true,
      title: true,
      description: true,
      source: true,
      createdAt: true,
      previewWidth: true,
      previewHeight: true,
      category: { select: { name: true } },
      grades: { select: { name: true } },
    },
  });
}

/** Dashboard numbers: per-day series are filled with zeros for missing days. */
export async function getAdminStats(days = 30) {
  const since = new Date();
  since.setUTCHours(0, 0, 0, 0);
  since.setUTCDate(since.getUTCDate() - (days - 1));

  const [downloadsByDay, usersByDay, topSheets, totals, statusCounts] = await Promise.all([
    db.$queryRaw<{ day: Date; count: bigint }[]>`
      SELECT date_trunc('day', "createdAt" AT TIME ZONE 'UTC') AS day, count(*) AS count
      FROM "Download" WHERE "createdAt" >= ${since} GROUP BY 1 ORDER BY 1`,
    db.$queryRaw<{ day: Date; count: bigint }[]>`
      SELECT date_trunc('day', "createdAt" AT TIME ZONE 'UTC') AS day, count(*) AS count
      FROM "User" WHERE "createdAt" >= ${since} GROUP BY 1 ORDER BY 1`,
    db.download.groupBy({
      by: ["worksheetId"],
      where: { createdAt: { gte: since }, worksheetId: { not: null } },
      _count: true,
      orderBy: { _count: { worksheetId: "desc" } },
      take: 10,
    }),
    Promise.all([db.user.count(), db.download.count({ where: { createdAt: { gte: since } } }), db.download.count()]),
    db.worksheet.groupBy({ by: ["status"], _count: true }),
  ]);

  const series = (rows: { day: Date; count: bigint }[]) => {
    const map = new Map(rows.map((r) => [new Date(r.day).toISOString().slice(0, 10), Number(r.count)]));
    return Array.from({ length: days }, (_, i) => {
      const d = new Date(since);
      d.setUTCDate(since.getUTCDate() + i);
      const key = d.toISOString().slice(0, 10);
      return { day: key, count: map.get(key) ?? 0 };
    });
  };

  const sheetInfo = await db.worksheet.findMany({
    where: { id: { in: topSheets.map((t) => t.worksheetId!) } },
    select: { id: true, title: true, slug: true, downloadCount: true },
  });
  const top = topSheets
    .map((t) => ({
      ...sheetInfo.find((s) => s.id === t.worksheetId)!,
      recent: t._count,
    }))
    .filter((t) => t.id);

  // Fall back to all-time top sheets when there are no recent downloads yet.
  const allTime = top.length
    ? []
    : await db.worksheet.findMany({
        orderBy: { downloadCount: "desc" },
        take: 10,
        select: { id: true, title: true, slug: true, downloadCount: true },
      });

  const status = Object.fromEntries(statusCounts.map((c) => [c.status, c._count]));
  return {
    days,
    downloads: series(downloadsByDay),
    newUsers: series(usersByDay),
    topSheets: top.length ? top : allTime.map((s) => ({ ...s, recent: 0 })),
    topIsAllTime: !top.length,
    totals: {
      users: totals[0],
      downloadsInRange: totals[1],
      downloadsAllTime: totals[2],
      published: status.PUBLISHED ?? 0,
      pending: status.PENDING_REVIEW ?? 0,
    },
  };
}
