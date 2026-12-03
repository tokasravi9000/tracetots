import "server-only";
import { env } from "@/lib/env";
import { CSV_BOM, csvRow, type CsvValue } from "./csv";
import { isoDay, type ReportFilters } from "./filters";
import {
  DOWNLOAD_DIMENSIONS,
  SHEET_DIMENSIONS,
  getDownloadBreakdown,
  getRegionReport,
  getSeries,
  getSheetCounts,
  getTopSheets,
  listUsers,
  listZeroDownloadSheets,
  regionLabel,
  type DownloadDimension,
  type SheetDimension,
} from "./queries";

/** The tables that have an "Export CSV" button. `dim` picks the breakdown where there is one. */
export const EXPORTS = [
  "users",
  "signups",
  "downloads-over-time",
  "downloads-by",
  "top-sheets",
  "zero-downloads",
  "sheet-counts",
  "regions",
] as const;
export type ExportName = (typeof EXPORTS)[number];

const BATCH = 1000;
const day = (d: Date | null) => (d ? isoDay(d) : "");
const sheetUrl = (slug: string) => new URL(`/worksheet/${slug}`, env.APP_URL).toString();

/** Rows are produced in batches so a big export never sits in memory all at once. */
async function* rowsFor(name: ExportName, f: ReportFilters, dim: string | null): AsyncGenerator<CsvValue[]> {
  switch (name) {
    case "users": {
      yield [
        "Name",
        "Email",
        "Role",
        "Region",
        "Signed up",
        "Last sign-in",
        "Downloads (all time)",
        "Downloads (period)",
      ];
      for (let offset = 0; ; offset += BATCH) {
        const rows = await listUsers(f, { limit: BATCH, offset });
        for (const u of rows)
          yield [
            u.name,
            u.email,
            u.role,
            regionLabel(u.region),
            day(u.createdAt),
            day(u.lastLoginAt),
            u.downloads,
            u.periodDownloads,
          ];
        if (rows.length < BATCH) return;
      }
    }
    case "signups":
    case "downloads-over-time": {
      yield [
        `${f.bucket[0]!.toUpperCase()}${f.bucket.slice(1)} starting`,
        name === "signups" ? "New users" : "Downloads",
      ];
      for (const p of await getSeries(name === "signups" ? "User" : "Download", f.period, f.bucket))
        yield [p.day, p.count];
      return;
    }
    case "downloads-by": {
      const d = (dim && dim in DOWNLOAD_DIMENSIONS ? dim : "category") as DownloadDimension;
      yield [DOWNLOAD_DIMENSIONS[d], "Downloads"];
      for (const s of await getDownloadBreakdown(d, f.period)) yield [s.label, s.count];
      return;
    }
    case "top-sheets": {
      yield [
        "Rank",
        "Title",
        "Category",
        "Type",
        "Language",
        "Downloads (period)",
        "Downloads (all time)",
        "Views (all time)",
        "Link",
      ];
      let i = 0;
      for (const s of await getTopSheets(f.period))
        yield [
          ++i,
          s.title,
          s.category.name,
          s.section?.name,
          s.language,
          s.periodDownloads,
          s.downloadCount,
          s.viewCount,
          sheetUrl(s.slug),
        ];
      return;
    }
    case "zero-downloads": {
      yield ["Title", "Category", "Type", "Language", "Published", "Downloads (all time)", "Views (all time)", "Link"];
      for (let skip = 0; ; skip += BATCH) {
        const rows = await listZeroDownloadSheets(f.period, { take: BATCH, skip });
        for (const s of rows)
          yield [
            s.title,
            s.category.name,
            s.section?.name,
            s.language,
            day(s.publishedAt),
            s.downloadCount,
            s.viewCount,
            sheetUrl(s.slug),
          ];
        if (rows.length < BATCH) return;
      }
    }
    case "sheet-counts": {
      const d = (dim && dim in SHEET_DIMENSIONS ? dim : "category") as SheetDimension;
      yield [SHEET_DIMENSIONS[d], "Published sheets"];
      for (const s of await getSheetCounts(d)) yield [s.label, s.count];
      return;
    }
    case "regions": {
      yield ["Region", "Users (all time)", "New users (period)", "Downloads (period)", "Active users (period)"];
      for (const r of await getRegionReport(f.period)) yield [r.label, r.users, r.newUsers, r.downloads, r.activeUsers];
      return;
    }
  }
}

export function exportFilename(name: ExportName, f: ReportFilters, dim: string | null) {
  const last = new Date(f.period.end.getTime() - 86_400_000);
  return `tracetots-${name}${dim ? `-${dim.replace(/[^a-z]/g, "")}` : ""}-${isoDay(f.period.start)}-to-${isoDay(last)}.csv`;
}

/** A streamed CSV body (UTF-8 with BOM). */
export function exportStream(name: ExportName, f: ReportFilters, dim: string | null) {
  const enc = new TextEncoder();
  const rows = rowsFor(name, f, dim);
  let started = false;
  return new ReadableStream<Uint8Array>({
    async pull(controller) {
      // Send up to BATCH rows per pull so the response starts quickly and memory stays flat.
      let chunk = started ? "" : CSV_BOM;
      started = true;
      for (let i = 0; i < BATCH; i++) {
        const next = await rows.next();
        if (next.done) {
          if (chunk) controller.enqueue(enc.encode(chunk));
          controller.close();
          return;
        }
        chunk += csvRow(next.value);
      }
      controller.enqueue(enc.encode(chunk));
    },
    async cancel() {
      await rows.return(undefined);
    },
  });
}
