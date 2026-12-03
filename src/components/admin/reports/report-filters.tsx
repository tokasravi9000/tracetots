import Link from "next/link";
import { RANGES, TABS, isoDay, reportQuery, type ReportFilters } from "@/lib/reports/filters";

const chip =
  "border-edge aria-[current=page]:border-crayon aria-[current=page]:bg-tint-tracing aria-[current=page]:text-crayon inline-flex min-h-10 items-center rounded-full border-2 px-3 font-semibold";

/** Date range shared by every tab. Plain links and a GET form: the URL is the state. */
export function ReportFilterBar({ f }: { f: ReportFilters }) {
  const last = isoDay(new Date(f.period.end.getTime() - 86_400_000));
  return (
    <div className="paper flex flex-col gap-3 p-4">
      <nav aria-label="Date range" className="flex flex-wrap gap-2">
        {RANGES.filter((r) => r.key !== "custom").map((r) => (
          <Link
            key={r.key}
            href={`/admin/reports${reportQuery(f, { range: r.key === "30d" ? undefined : r.key, from: undefined, to: undefined, bucket: undefined, page: undefined, zpage: undefined })}`}
            aria-current={f.range === r.key ? "page" : undefined}
            className={chip}
          >
            {r.label}
          </Link>
        ))}
      </nav>
      <form action="/admin/reports" className="flex flex-wrap items-end gap-2">
        {f.tab !== "users" ? <input type="hidden" name="tab" value={f.tab} /> : null}
        <input type="hidden" name="range" value="custom" />
        <label className="flex flex-col text-[0.9rem] font-semibold">
          From
          <input
            type="date"
            name="from"
            required
            defaultValue={f.from || isoDay(f.period.start)}
            max={isoDay(new Date())}
            className="border-edge bg-sheet min-h-10 rounded-lg border-2 px-2 font-normal"
          />
        </label>
        <label className="flex flex-col text-[0.9rem] font-semibold">
          To
          <input
            type="date"
            name="to"
            required
            defaultValue={f.to || last}
            max={isoDay(new Date())}
            className="border-edge bg-sheet min-h-10 rounded-lg border-2 px-2 font-normal"
          />
        </label>
        <button className={`${chip} ${f.range === "custom" ? "border-crayon bg-tint-tracing text-crayon" : ""}`}>
          Custom range
        </button>
      </form>
      <p className="text-pencil text-[0.92rem]">
        {fmt(f.period.start)} to {fmt(new Date(f.period.end.getTime() - 1))} ({f.days} {f.days === 1 ? "day" : "days"},
        UTC). Compared with the {f.days === 1 ? "day" : `${f.days} days`} before.
      </p>
    </div>
  );
}

export function ReportTabs({ f }: { f: ReportFilters }) {
  return (
    <nav aria-label="Reports" className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
      <ul className="border-edge flex min-w-max border-b-2">
        {TABS.map((t) => (
          <li key={t.key}>
            <Link
              href={`/admin/reports${reportQuery(f, { tab: t.key === "users" ? undefined : t.key, page: undefined, zpage: undefined, q: undefined, sort: undefined, dir: undefined })}`}
              aria-current={f.tab === t.key ? "page" : undefined}
              className="aria-[current=page]:border-crayon aria-[current=page]:text-crayon text-pencil hover:text-ink -mb-0.5 flex min-h-11 items-center border-b-[3px] border-transparent px-3 font-semibold"
            >
              {t.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

const fmt = (d: Date) =>
  d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
