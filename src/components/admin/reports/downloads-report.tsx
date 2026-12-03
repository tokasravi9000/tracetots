import { ColumnChart } from "@/components/admin/column-chart";
import { DOWNLOAD_DIMENSIONS, getDownloadBreakdown, getSeries, type DownloadDimension } from "@/lib/reports/queries";
import type { ReportFilters } from "@/lib/reports/filters";
import { BarList, BucketSwitch, ExportCsv, Panel } from "./shared";

const ORDER: DownloadDimension[] = ["category", "section", "language", "age", "region", "type"];
const NOTES: Partial<Record<DownloadDimension, string>> = {
  age: "A sheet made for two age groups counts in both.",
  category: "Library sheets only; sheet makers are under “Library or maker”.",
};

export async function DownloadsReport({ f }: { f: ReportFilters }) {
  const [series, ...slices] = await Promise.all([
    getSeries("Download", f.period, f.bucket),
    ...ORDER.map((d) => getDownloadBreakdown(d, f.period)),
  ]);
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap justify-end gap-2">
          <BucketSwitch f={f} />
          <ExportCsv f={f} report="downloads-over-time" />
        </div>
        <ColumnChart
          title="Downloads over time"
          data={series}
          unit="downloads"
          bucket={f.bucket}
          emptyText="No downloads in this period."
        />
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        {ORDER.map((dim, i) => (
          <Panel
            key={dim}
            id={`by-${dim}`}
            title={`By ${DOWNLOAD_DIMENSIONS[dim].toLowerCase()}`}
            actions={<ExportCsv f={f} report="downloads-by" dim={dim} />}
          >
            <BarList
              data={slices[i] as Awaited<ReturnType<typeof getDownloadBreakdown>>}
              unit="Downloads"
              empty="No downloads in this period."
            />
            {NOTES[dim] ? <p className="text-pencil mt-2 text-[0.88rem]">{NOTES[dim]}</p> : null}
          </Panel>
        ))}
      </div>
    </div>
  );
}
