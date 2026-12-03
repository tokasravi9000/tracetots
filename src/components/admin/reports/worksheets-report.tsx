import Link from "next/link";
import {
  SHEET_DIMENSIONS,
  getSheetCounts,
  getTopSheets,
  getZeroDownloadPage,
  type SheetDimension,
} from "@/lib/reports/queries";
import { reportQuery, type ReportFilters } from "@/lib/reports/filters";
import { BarList, Empty, ExportCsv, Pager, Panel } from "./shared";

const DIMS = Object.keys(SHEET_DIMENSIONS) as SheetDimension[];
const num = (v: number) => v.toLocaleString("en-GB");
const day = (d: Date | null) =>
  d ? d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }) : "–";
const th = "py-2 pr-3";

export async function WorksheetsReport({ f }: { f: ReportFilters }) {
  const [top, zero, ...counts] = await Promise.all([
    getTopSheets(f.period),
    getZeroDownloadPage(f),
    ...DIMS.map((d) => getSheetCounts(d)),
  ]);
  const zpage = Math.min(f.zpage, zero.pageCount);

  return (
    <div className="flex flex-col gap-6">
      <Panel id="top-sheets" title="Top 20 most-downloaded sheets" actions={<ExportCsv f={f} report="top-sheets" />}>
        {top.length ? (
          <div className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
            <table className="w-full min-w-[40rem] text-left text-[0.93rem]">
              <thead>
                <tr className="border-edge border-b-2">
                  <th scope="col" className={`${th} text-right`}>
                    #
                  </th>
                  <th scope="col" className={th}>
                    Sheet
                  </th>
                  <th scope="col" className={th}>
                    Category
                  </th>
                  <th scope="col" className={`${th} text-right`}>
                    In period
                  </th>
                  <th scope="col" className={`${th} text-right`}>
                    All time
                  </th>
                  <th scope="col" className="py-2 text-right">
                    Views
                  </th>
                </tr>
              </thead>
              <tbody>
                {top.map((s, i) => (
                  <tr key={s.id} className="border-edge border-b border-dashed">
                    <td className="text-pencil py-2 pr-3 text-right tabular-nums">{i + 1}</td>
                    <td className="max-w-[18rem] truncate py-2 pr-3">
                      <Link href={`/worksheet/${s.slug}`} className="hover:text-crayon font-semibold hover:underline">
                        {s.title}
                      </Link>
                      {s.language !== "en" ? (
                        <span className="text-pencil ml-1 text-[0.8rem] uppercase">{s.language}</span>
                      ) : null}
                    </td>
                    <td className="py-2 pr-3">{s.category.name}</td>
                    <td className="py-2 pr-3 text-right font-semibold tabular-nums">{num(s.periodDownloads)}</td>
                    <td className="py-2 pr-3 text-right tabular-nums">{num(s.downloadCount)}</td>
                    <td className="py-2 text-right tabular-nums">{num(s.viewCount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <Empty>No downloads in this period.</Empty>
        )}
        <p className="text-pencil mt-2 text-[0.88rem]">
          Views (all time) only count from when view counting was added in December 2026.
        </p>
      </Panel>

      <Panel
        id="zero"
        title={`Sheets with no downloads in this period (${num(zero.total)})`}
        actions={<ExportCsv f={f} report="zero-downloads" />}
      >
        <p className="text-pencil mb-3 text-[0.92rem]">
          Published sheets, oldest first. {num(zero.neverDownloaded)} have never been downloaded at all.
        </p>
        {zero.rows.length ? (
          <div className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
            <table className="w-full min-w-[36rem] text-left text-[0.93rem]">
              <thead>
                <tr className="border-edge border-b-2">
                  <th scope="col" className={th}>
                    Sheet
                  </th>
                  <th scope="col" className={th}>
                    Type
                  </th>
                  <th scope="col" className={th}>
                    Published
                  </th>
                  <th scope="col" className={`${th} text-right`}>
                    All time
                  </th>
                  <th scope="col" className="py-2 text-right">
                    Views
                  </th>
                </tr>
              </thead>
              <tbody>
                {zero.rows.map((s) => (
                  <tr key={s.id} className="border-edge border-b border-dashed">
                    <td className="max-w-[18rem] truncate py-2 pr-3">
                      <Link href={`/worksheet/${s.slug}`} className="hover:text-crayon font-semibold hover:underline">
                        {s.title}
                      </Link>
                    </td>
                    <td className="py-2 pr-3">{s.section?.name ?? s.category.name}</td>
                    <td className="py-2 pr-3 whitespace-nowrap">{day(s.publishedAt)}</td>
                    <td className="py-2 pr-3 text-right tabular-nums">{num(s.downloadCount)}</td>
                    <td className="py-2 text-right tabular-nums">{num(s.viewCount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <Empty>Every published sheet was downloaded at least once in this period.</Empty>
        )}
        <Pager
          page={zpage}
          pageCount={zero.pageCount}
          href={(p) => `/admin/reports${reportQuery(f, { zpage: p > 1 ? p : undefined })}#zero`}
          label="Sheets with no downloads, pages"
        />
      </Panel>

      <div className="grid gap-6 lg:grid-cols-2">
        {DIMS.map((dim, i) => (
          <Panel
            key={dim}
            id={`count-${dim}`}
            title={`Published sheets by ${SHEET_DIMENSIONS[dim].toLowerCase()}`}
            actions={<ExportCsv f={f} report="sheet-counts" dim={dim} />}
          >
            <BarList
              data={counts[i] as Awaited<ReturnType<typeof getSheetCounts>>}
              unit="Sheets"
              empty="No published sheets yet."
            />
            {dim === "age" ? (
              <p className="text-pencil mt-2 text-[0.88rem]">A sheet made for two age groups counts in both.</p>
            ) : null}
          </Panel>
        ))}
      </div>
    </div>
  );
}
