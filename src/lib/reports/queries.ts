import "server-only";
import { db } from "@/lib/db";
import { Prisma } from "@/generated/prisma/client";
import { REGIONS, REGION_CODES } from "@/config/regions";
import { languageInfo } from "@/config/languages";
import {
  REPORT_PAGE_SIZE,
  bucketStarts,
  isoDay,
  type Bucket,
  type Period,
  type ReportFilters,
  type UserSort,
} from "./filters";

/**
 * Admin reports. Every number is counted in Postgres (count / GROUP BY / date_trunc);
 * no query loads raw rows to count them in JavaScript. Callers must check the role.
 *
 * Dates: columns are UTC "timestamp without time zone" and Prisma sends Date parameters as
 * UTC text, so comparisons and date_trunc are UTC whatever the server's time zone is.
 * (Don't add AT TIME ZONE: it would make the result depend on the session time zone.)
 */

export type SeriesPoint = { day: string; count: number };
export type Slice = { key: string; label: string; count: number };

const n = (v: bigint | number | null | undefined) => Number(v ?? 0);
const inPeriod = (col: Prisma.Sql, p: Period) => Prisma.sql`${col} >= ${p.start} AND ${col} < ${p.end}`;

export const regionLabel = (code: string | null) =>
  code && code in REGIONS ? REGIONS[code as keyof typeof REGIONS].short : "Unknown";

/** Hindi sections reuse English names ("Letter and picture"): say which one it is. */
const sectionLabel = (slug: string, name: string) =>
  slug.startsWith("hindi-") && !/hindi/i.test(name) ? `${name} (Hindi)` : name;

// ───────────────────────── Overview (KPI cards) ─────────────────────────

async function activeUsers(p: Period) {
  const [row] = await db.$queryRaw<{ n: bigint }[]>`
    SELECT count(DISTINCT "userId") AS n FROM "Download" WHERE ${inPeriod(Prisma.sql`"createdAt"`, p)}`;
  return n(row?.n);
}

export async function getOverview(f: ReportFilters) {
  const range = (p: Period) => ({ gte: p.start, lt: p.end });
  const [
    users,
    newUsers,
    prevNewUsers,
    downloads,
    periodDownloads,
    prevDownloads,
    active,
    prevActive,
    sheets,
    newSheets,
    prevNewSheets,
  ] = await Promise.all([
    db.user.count(),
    db.user.count({ where: { createdAt: range(f.period) } }),
    db.user.count({ where: { createdAt: range(f.previous) } }),
    db.download.count(),
    db.download.count({ where: { createdAt: range(f.period) } }),
    db.download.count({ where: { createdAt: range(f.previous) } }),
    activeUsers(f.period),
    activeUsers(f.previous),
    db.worksheet.count({ where: { status: "PUBLISHED" } }),
    db.worksheet.count({ where: { status: "PUBLISHED", publishedAt: range(f.period) } }),
    db.worksheet.count({ where: { status: "PUBLISHED", publishedAt: range(f.previous) } }),
  ]);
  return {
    users: { total: users, current: newUsers, previous: prevNewUsers },
    downloads: { total: downloads, current: periodDownloads, previous: prevDownloads },
    active: { current: active, previous: prevActive },
    sheets: { total: sheets, current: newSheets, previous: prevNewSheets },
  };
}

// ───────────────────────── Time series ─────────────────────────

/** Counts per day/week/month (Monday weeks), with zeros for empty buckets. */
export async function getSeries(table: "Download" | "User", p: Period, bucket: Bucket): Promise<SeriesPoint[]> {
  const from = table === "Download" ? Prisma.sql`"Download"` : Prisma.sql`"User"`;
  const rows = await db.$queryRaw<{ b: Date; n: bigint }[]>`
    SELECT date_trunc(${bucket}::text, "createdAt") AS b, count(*) AS n
    FROM ${from} WHERE ${inPeriod(Prisma.sql`"createdAt"`, p)}
    GROUP BY 1 ORDER BY 1`;
  const map = new Map(rows.map((r) => [isoDay(new Date(r.b)), n(r.n)]));
  return bucketStarts(p, bucket).map((d) => ({ day: isoDay(d), count: map.get(isoDay(d)) ?? 0 }));
}

// ───────────────────────── Downloads by … ─────────────────────────

export const DOWNLOAD_DIMENSIONS = {
  type: "Library or maker",
  category: "Category",
  section: "Type of sheet",
  language: "Language",
  age: "Age group",
  region: "Region",
} as const;
export type DownloadDimension = keyof typeof DOWNLOAD_DIMENSIONS;

const KIND_LABELS: Record<string, string> = {
  LIBRARY: "Library sheets",
  NAME_TRACING: "Name tracing maker",
  COUNTING: "Counting maker",
  MATHS: "Maths maker",
};

/**
 * Downloads in the period grouped by one dimension. Maker sheets have no worksheet, so they
 * only appear under "Library or maker" and "Region". A sheet for two age groups counts in both.
 */
export async function getDownloadBreakdown(dim: DownloadDimension, p: Period): Promise<Slice[]> {
  const where = inPeriod(Prisma.sql`d."createdAt"`, p);
  type Row = { key: string | null; label: string | null; n: bigint };
  let rows: Row[];
  switch (dim) {
    case "type":
      rows = await db.$queryRaw<Row[]>`
        SELECT d."kind"::text AS key, NULL AS label, count(*) AS n FROM "Download" d
        WHERE ${where} GROUP BY 1 ORDER BY n DESC`;
      return rows.map((r) => ({ key: r.key!, label: KIND_LABELS[r.key!] ?? r.key!, count: n(r.n) }));
    case "category":
      rows = await db.$queryRaw<Row[]>`
        SELECT c."slug" AS key, c."name" AS label, count(*) AS n FROM "Download" d
        JOIN "Worksheet" w ON w."id" = d."worksheetId" JOIN "Category" c ON c."id" = w."categoryId"
        WHERE ${where} GROUP BY c."slug", c."name" ORDER BY n DESC`;
      break;
    case "section":
      rows = await db.$queryRaw<Row[]>`
        SELECT s."slug" AS key, COALESCE(s."name", 'No type') AS label, count(*) AS n FROM "Download" d
        JOIN "Worksheet" w ON w."id" = d."worksheetId" LEFT JOIN "Section" s ON s."id" = w."sectionId"
        WHERE ${where} GROUP BY s."slug", s."name" ORDER BY n DESC`;
      break;
    case "language":
      rows = await db.$queryRaw<Row[]>`
        SELECT w."language" AS key, NULL AS label, count(*) AS n FROM "Download" d
        JOIN "Worksheet" w ON w."id" = d."worksheetId"
        WHERE ${where} GROUP BY 1 ORDER BY n DESC`;
      return rows.map((r) => ({ key: r.key!, label: languageInfo(r.key!).name, count: n(r.n) }));
    case "age":
      rows = await db.$queryRaw<Row[]>`
        SELECT g."slug" AS key, g."name" AS label, count(*) AS n FROM "Download" d
        JOIN "_GradeToWorksheet" gw ON gw."B" = d."worksheetId" JOIN "Grade" g ON g."id" = gw."A"
        WHERE ${where} GROUP BY g."slug", g."name", g."sortOrder" ORDER BY g."sortOrder"`;
      break;
    case "region":
      rows = await db.$queryRaw<Row[]>`
        SELECT d."region" AS key, NULL AS label, count(*) AS n FROM "Download" d
        WHERE ${where} GROUP BY 1 ORDER BY n DESC`;
      return rows.map((r) => ({ key: r.key ?? "unknown", label: regionLabel(r.key), count: n(r.n) }));
  }
  return rows.map((r) => ({
    key: r.key ?? "none",
    label: dim === "section" && r.key ? sectionLabel(r.key, r.label!) : (r.label ?? "None"),
    count: n(r.n),
  }));
}

// ───────────────────────── Users table ─────────────────────────

const USER_ORDER: Record<UserSort, Prisma.Sql> = {
  name: Prisma.sql`lower(u."name")`,
  email: Prisma.sql`lower(u."email")`,
  region: Prisma.sql`u."region"`,
  createdAt: Prisma.sql`u."createdAt"`,
  lastLoginAt: Prisma.sql`u."lastLoginAt"`,
  downloads: Prisma.sql`"downloads"`,
  periodDownloads: Prisma.sql`"periodDownloads"`,
};

/** Search pattern for ILIKE with %, _ and \ typed by the admin matched literally. */
const likePattern = (q: string) => `%${q.replace(/[\\%_]/g, "\\$&")}%`;

function userSearch(q: string) {
  return q ? Prisma.sql`WHERE (u."name" ILIKE ${likePattern(q)} OR u."email" ILIKE ${likePattern(q)})` : Prisma.empty;
}

export type UserRow = {
  id: string;
  name: string | null;
  email: string;
  region: string | null;
  role: string;
  createdAt: Date;
  lastLoginAt: Date | null;
  downloads: number;
  periodDownloads: number;
};

/** One page of users (or `limit` rows from `offset`, for the CSV export), sorted in SQL. */
export async function listUsers(f: ReportFilters, opts: { limit: number; offset: number }): Promise<UserRow[]> {
  // Sort keys come from a fixed map and the direction is one of two words: no user text reaches raw SQL.
  const dir = Prisma.raw(f.dir === "asc" ? "ASC" : "DESC");
  const rows = await db.$queryRaw<
    (Omit<UserRow, "downloads" | "periodDownloads"> & { downloads: bigint; periodDownloads: bigint })[]
  >`
    SELECT u."id", u."name", u."email", u."region", u."role"::text AS role, u."createdAt", u."lastLoginAt",
           COALESCE(d.total, 0) AS "downloads", COALESCE(d.period, 0) AS "periodDownloads"
    FROM "User" u
    LEFT JOIN (
      SELECT "userId", count(*) AS total,
             count(*) FILTER (WHERE ${inPeriod(Prisma.sql`"createdAt"`, f.period)}) AS period
      FROM "Download" GROUP BY "userId"
    ) d ON d."userId" = u."id"
    ${userSearch(f.q)}
    ORDER BY ${USER_ORDER[f.sort]} ${dir} NULLS LAST, u."id"
    LIMIT ${opts.limit} OFFSET ${opts.offset}`;
  return rows.map((r) => ({ ...r, downloads: n(r.downloads), periodDownloads: n(r.periodDownloads) }));
}

export async function getUsersPage(f: ReportFilters) {
  const [[count], rows] = await Promise.all([
    db.$queryRaw<{ n: bigint }[]>`SELECT count(*) AS n FROM "User" u ${userSearch(f.q)}`,
    listUsers(f, { limit: REPORT_PAGE_SIZE, offset: (f.page - 1) * REPORT_PAGE_SIZE }),
  ]);
  const total = n(count?.n);
  return { rows, total, pageCount: Math.max(1, Math.ceil(total / REPORT_PAGE_SIZE)) };
}

// ───────────────────────── Worksheets ─────────────────────────

const sheetSelect = {
  id: true,
  slug: true,
  title: true,
  language: true,
  publishedAt: true,
  downloadCount: true,
  viewCount: true,
  category: { select: { name: true } },
  section: { select: { name: true } },
} satisfies Prisma.WorksheetSelect;

/** The most-downloaded sheets in the period (sheets deleted since are left out). */
export async function getTopSheets(p: Period, take = 20) {
  const top = await db.download.groupBy({
    by: ["worksheetId"],
    where: { createdAt: { gte: p.start, lt: p.end }, worksheetId: { not: null } },
    _count: { _all: true },
    orderBy: [{ _count: { worksheetId: "desc" } }, { worksheetId: "asc" }],
    take,
  });
  const info = await db.worksheet.findMany({
    where: { id: { in: top.map((t) => t.worksheetId!) } },
    select: sheetSelect,
  });
  return top.flatMap((t) => {
    const s = info.find((i) => i.id === t.worksheetId);
    return s ? [{ ...s, periodDownloads: t._count._all }] : [];
  });
}

/** Published sheets that nobody downloaded in the period, oldest-published first. */
const zeroWhere = (p: Period): Prisma.WorksheetWhereInput => ({
  status: "PUBLISHED",
  publishedAt: { lt: p.end },
  downloads: { none: { createdAt: { gte: p.start, lt: p.end } } },
});

export async function listZeroDownloadSheets(p: Period, opts: { take: number; skip: number }) {
  return db.worksheet.findMany({
    where: zeroWhere(p),
    orderBy: [{ publishedAt: "asc" }, { id: "asc" }],
    take: opts.take,
    skip: opts.skip,
    select: sheetSelect,
  });
}

export async function getZeroDownloadPage(f: ReportFilters) {
  const [total, rows, neverDownloaded] = await Promise.all([
    db.worksheet.count({ where: zeroWhere(f.period) }),
    listZeroDownloadSheets(f.period, { take: REPORT_PAGE_SIZE, skip: (f.zpage - 1) * REPORT_PAGE_SIZE }),
    db.worksheet.count({ where: { status: "PUBLISHED", downloadCount: 0 } }),
  ]);
  return { rows, total, neverDownloaded, pageCount: Math.max(1, Math.ceil(total / REPORT_PAGE_SIZE)) };
}

export const SHEET_DIMENSIONS = {
  category: "Category",
  section: "Type of sheet",
  language: "Language",
  age: "Age group",
} as const;
export type SheetDimension = keyof typeof SHEET_DIMENSIONS;

/** How many published sheets there are per category, type, language or age group. */
export async function getSheetCounts(dim: SheetDimension): Promise<Slice[]> {
  const published = { status: "PUBLISHED" as const };
  switch (dim) {
    case "category": {
      const rows = await db.category.findMany({
        orderBy: { sortOrder: "asc" },
        select: { slug: true, name: true, _count: { select: { worksheets: { where: published } } } },
      });
      return rows.map((r) => ({ key: r.slug, label: r.name, count: r._count.worksheets }));
    }
    case "section": {
      const rows = await db.section.findMany({
        orderBy: { sortOrder: "asc" },
        select: { slug: true, name: true, _count: { select: { worksheets: { where: published } } } },
      });
      return rows
        .map((r) => ({ key: r.slug, label: sectionLabel(r.slug, r.name), count: r._count.worksheets }))
        .sort((a, b) => b.count - a.count);
    }
    case "language": {
      const rows = await db.worksheet.groupBy({ by: ["language"], where: published, _count: { _all: true } });
      return rows
        .map((r) => ({ key: r.language, label: languageInfo(r.language).name, count: r._count._all }))
        .sort((a, b) => b.count - a.count);
    }
    case "age": {
      const rows = await db.grade.findMany({
        orderBy: { sortOrder: "asc" },
        select: { slug: true, name: true, _count: { select: { worksheets: { where: published } } } },
      });
      return rows.map((r) => ({ key: r.slug, label: r.name, count: r._count.worksheets }));
    }
  }
}

// ───────────────────────── Regions ─────────────────────────

export type RegionRow = {
  key: string;
  label: string;
  users: number;
  newUsers: number;
  downloads: number;
  activeUsers: number;
};

/**
 * Users by profile region; downloads by the region recorded with each download.
 * "Unknown" collects users who never chose or were never given a region.
 */
export async function getRegionReport(p: Period): Promise<RegionRow[]> {
  const known = Prisma.join(REGION_CODES);
  const [users, downloads] = await Promise.all([
    db.$queryRaw<{ key: string; users: bigint; newUsers: bigint }[]>`
      SELECT CASE WHEN "region" IN (${known}) THEN "region" ELSE 'unknown' END AS key,
             count(*) AS users, count(*) FILTER (WHERE ${inPeriod(Prisma.sql`"createdAt"`, p)}) AS "newUsers"
      FROM "User" GROUP BY 1`,
    db.$queryRaw<{ key: string; downloads: bigint; active: bigint }[]>`
      SELECT CASE WHEN "region" IN (${known}) THEN "region" ELSE 'unknown' END AS key,
             count(*) AS downloads, count(DISTINCT "userId") AS active
      FROM "Download" WHERE ${inPeriod(Prisma.sql`"createdAt"`, p)} GROUP BY 1`,
  ]);
  return [...REGION_CODES, "unknown"]
    .map((key) => {
      const u = users.find((r) => r.key === key);
      const d = downloads.find((r) => r.key === key);
      return {
        key,
        label: key === "unknown" ? "Unknown" : REGIONS[key as keyof typeof REGIONS].name,
        users: n(u?.users),
        newUsers: n(u?.newUsers),
        downloads: n(d?.downloads),
        activeUsers: n(d?.active),
      };
    })
    .filter((r) => r.key !== "unknown" || r.users || r.downloads);
}
