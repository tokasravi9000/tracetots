import { getRegionReport, regionLabel } from "@/lib/reports/queries";
import type { ReportFilters } from "@/lib/reports/filters";
import { BarList, ExportCsv, Panel } from "./shared";

const num = (v: number) => v.toLocaleString("en-GB");

export async function RegionsReport({ f }: { f: ReportFilters }) {
  const rows = await getRegionReport(f.period);
  const slices = (k: "users" | "downloads" | "newUsers") =>
    rows.map((r) => ({ key: r.key, label: regionLabel(r.key), count: r[k] }));
  return (
    <div className="flex flex-col gap-6">
      <Panel id="regions" title="Users and downloads by region" actions={<ExportCsv f={f} report="regions" />}>
        <div className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
          <table className="w-full min-w-[36rem] text-left text-[0.95rem]">
            <thead>
              <tr className="border-edge border-b-2">
                <th scope="col" className="py-2 pr-3">
                  Region
                </th>
                <th scope="col" className="py-2 pr-3 text-right">
                  Users (all time)
                </th>
                <th scope="col" className="py-2 pr-3 text-right">
                  New users
                </th>
                <th scope="col" className="py-2 pr-3 text-right">
                  Downloads
                </th>
                <th scope="col" className="py-2 text-right">
                  Active users
                </th>
              </tr>
            </thead>
            <tbody className="tabular-nums">
              {rows.map((r) => (
                <tr key={r.key} className="border-edge border-b border-dashed">
                  <th scope="row" className="py-2 pr-3 font-semibold">
                    {r.label}
                  </th>
                  <td className="py-2 pr-3 text-right">{num(r.users)}</td>
                  <td className="py-2 pr-3 text-right">{num(r.newUsers)}</td>
                  <td className="py-2 pr-3 text-right">{num(r.downloads)}</td>
                  <td className="py-2 text-right">{num(r.activeUsers)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-pencil mt-2 text-[0.88rem]">
          Users by the region in their profile. Downloads by the region the user had when they downloaded (older
          downloads use their current region). New, downloads and active are for the selected period.
        </p>
      </Panel>
      <div className="grid gap-6 lg:grid-cols-3">
        <Panel title="Users (all time)">
          <BarList data={slices("users")} unit="Users" empty="No users yet." />
        </Panel>
        <Panel title="New users in period">
          <BarList data={slices("newUsers")} unit="New users" empty="No sign-ups in this period." />
        </Panel>
        <Panel title="Downloads in period">
          <BarList data={slices("downloads")} unit="Downloads" empty="No downloads in this period." />
        </Panel>
      </div>
    </div>
  );
}
