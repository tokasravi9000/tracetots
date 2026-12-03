import Link from "next/link";
import { ColumnChart } from "@/components/admin/column-chart";
import { getSeries, getUsersPage, regionLabel } from "@/lib/reports/queries";
import { reportQuery, type ReportFilters, type UserSort } from "@/lib/reports/filters";
import { BucketSwitch, Empty, ExportCsv, Pager, Panel } from "./shared";

const COLUMNS: { key: UserSort; label: string; num?: boolean }[] = [
  { key: "name", label: "Name" },
  { key: "email", label: "Email" },
  { key: "region", label: "Region" },
  { key: "createdAt", label: "Signed up" },
  { key: "lastLoginAt", label: "Last sign-in" },
  { key: "downloads", label: "Downloads", num: true },
  { key: "periodDownloads", label: "In period", num: true },
];
const day = (d: Date | null) =>
  d ? d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }) : "–";

export async function UsersReport({ f }: { f: ReportFilters }) {
  const [signups, users] = await Promise.all([getSeries("User", f.period, f.bucket), getUsersPage(f)]);
  const href = (over: Record<string, string | number | undefined>) => `/admin/reports${reportQuery(f, over)}`;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap justify-end gap-2">
          <BucketSwitch f={f} />
          <ExportCsv f={f} report="signups" />
        </div>
        <ColumnChart
          title="New sign-ups"
          data={signups}
          unit="sign-ups"
          bucket={f.bucket}
          emptyText="No sign-ups in this period."
        />
      </div>

      <Panel
        id="users-table"
        title={`Users (${users.total.toLocaleString("en-GB")})`}
        actions={<ExportCsv f={f} report="users" />}
      >
        <form action="/admin/reports" className="mb-3 flex flex-col gap-2 sm:flex-row">
          {Object.entries({
            range: f.range === "30d" ? "" : f.range,
            from: f.from,
            to: f.to,
            sort: f.sort === "createdAt" ? "" : f.sort,
            dir: f.dir === "desc" ? "" : f.dir,
          }).map(([k, v]) => (v ? <input key={k} type="hidden" name={k} value={v} /> : null))}
          <label htmlFor="report-q" className="sr-only">
            Search users by name or email
          </label>
          <input
            id="report-q"
            name="q"
            type="search"
            defaultValue={f.q}
            placeholder="Search by name or email"
            className="border-edge bg-sheet focus-visible:border-crayon min-h-11 flex-1 rounded-lg border-2 px-3"
          />
          <button className="bg-crayon min-h-11 rounded-lg px-5 font-semibold text-white">Search</button>
        </form>

        {users.rows.length ? (
          <div className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
            <table className="w-full min-w-[46rem] text-left text-[0.93rem]">
              <thead>
                <tr className="border-edge border-b-2">
                  {COLUMNS.map((c) => {
                    const active = f.sort === c.key;
                    const nextDir =
                      active && f.dir === "desc"
                        ? "asc"
                        : active
                          ? "desc"
                          : c.num || c.key.endsWith("At")
                            ? "desc"
                            : "asc";
                    return (
                      <th
                        key={c.key}
                        scope="col"
                        aria-sort={active ? (f.dir === "asc" ? "ascending" : "descending") : undefined}
                        className={`py-2 pr-3 ${c.num ? "text-right" : ""}`}
                      >
                        <Link
                          href={href({ sort: c.key, dir: nextDir, page: undefined })}
                          className="hover:text-crayon inline-flex items-center gap-1 whitespace-nowrap"
                        >
                          {c.label}
                          <span aria-hidden="true" className={active ? "text-crayon" : "text-edge"}>
                            {active && f.dir === "asc" ? "▲" : "▼"}
                          </span>
                        </Link>
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody>
                {users.rows.map((u) => (
                  <tr key={u.id} className="border-edge border-b border-dashed">
                    <td className="max-w-[12rem] truncate py-2 pr-3 font-semibold">
                      {u.name ?? <span className="text-pencil font-normal">No name</span>}
                      {u.role === "ADMIN" ? (
                        <span className="text-pencil ml-1 text-[0.8rem] font-normal">(admin)</span>
                      ) : null}
                    </td>
                    <td className="max-w-[16rem] truncate py-2 pr-3">{u.email}</td>
                    <td className="py-2 pr-3">{regionLabel(u.region)}</td>
                    <td className="py-2 pr-3 whitespace-nowrap">{day(u.createdAt)}</td>
                    <td className="py-2 pr-3 whitespace-nowrap">{day(u.lastLoginAt)}</td>
                    <td className="py-2 pr-3 text-right tabular-nums">{u.downloads.toLocaleString("en-GB")}</td>
                    <td className="py-2 text-right tabular-nums">{u.periodDownloads.toLocaleString("en-GB")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <Empty>{f.q ? `No users match “${f.q}”.` : "No users yet."}</Empty>
        )}
        <Pager
          page={Math.min(f.page, users.pageCount)}
          pageCount={users.pageCount}
          href={(p) => href({ page: p > 1 ? p : undefined })}
          label="Users pages"
        />
      </Panel>
    </div>
  );
}
