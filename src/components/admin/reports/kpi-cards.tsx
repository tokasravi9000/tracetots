import { getOverview } from "@/lib/reports/queries";
import { change, previousLabel, type ReportFilters } from "@/lib/reports/filters";

const num = (v: number) => v.toLocaleString("en-GB");

function Delta({ current, previous, days }: { current: number; previous: number; days: number }) {
  const pct = change(current, previous);
  const text =
    pct === null
      ? `up from 0 in ${previousLabel(days)}`
      : pct === 0
        ? `same as ${previousLabel(days)}`
        : `${pct > 0 ? "▲" : "▼"} ${Math.abs(pct) >= 10 ? Math.round(Math.abs(pct)) : Math.abs(pct).toFixed(1)}% vs ${previousLabel(days)} (${num(previous)})`;
  return <p className="text-pencil text-[0.88rem]">{text}</p>;
}

/** Overview cards: each compares the period with the one of the same length before it. */
export async function KpiCards({ f }: { f: ReportFilters }) {
  const o = await getOverview(f);
  const cards = [
    { label: "Users", big: o.users.total, sub: `${num(o.users.current)} new in period`, ...o.users },
    { label: "Downloads", big: o.downloads.total, sub: `${num(o.downloads.current)} in period`, ...o.downloads },
    { label: "Active users", big: o.active.current, sub: "downloaded at least 1 sheet", ...o.active },
    { label: "Published sheets", big: o.sheets.total, sub: `${num(o.sheets.current)} added in period`, ...o.sheets },
  ];
  return (
    <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {cards.map((c) => (
        <div key={c.label} className="paper flex flex-col gap-0.5 p-4">
          <dt className="text-pencil text-[0.95rem]">{c.label}</dt>
          <dd className="font-display text-[2rem] leading-tight font-bold tabular-nums">{num(c.big)}</dd>
          <dd className="font-semibold">{c.sub}</dd>
          <dd>
            <Delta current={c.current} previous={c.previous} days={f.days} />
          </dd>
        </div>
      ))}
    </dl>
  );
}

export function KpiSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4" aria-hidden="true">
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="paper flex h-[8.5rem] flex-col gap-2 p-4">
          <div className="bg-edge h-4 w-20 animate-pulse rounded" />
          <div className="bg-edge h-8 w-28 animate-pulse rounded" />
          <div className="bg-edge h-4 w-36 animate-pulse rounded" />
        </div>
      ))}
    </div>
  );
}
