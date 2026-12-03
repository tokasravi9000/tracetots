import Link from "next/link";
import type { ReactNode } from "react";
import { reportQuery, type ReportFilters } from "@/lib/reports/filters";
import type { Slice } from "@/lib/reports/queries";

/** Downloads every row matching the filters (not only this page) from the admin export route. */
export function ExportCsv({ f, report, dim }: { f: ReportFilters; report: string; dim?: string }) {
  const q = reportQuery(f, { report, dim, tab: undefined, page: undefined, zpage: undefined });
  return (
    <a
      href={`/api/admin/reports/export${q}`}
      download
      className="border-edge hover:border-crayon hover:text-crayon inline-flex min-h-10 items-center rounded-lg border-2 px-3 text-[0.92rem] font-semibold whitespace-nowrap"
    >
      Export CSV
    </a>
  );
}

export function Panel({
  title,
  actions,
  children,
  id,
}: {
  title: string;
  actions?: ReactNode;
  children: ReactNode;
  id?: string;
}) {
  return (
    <section aria-labelledby={id} className="paper p-4 sm:p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 id={id} className="text-[1.25rem]">
          {title}
        </h2>
        {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
      </div>
      {children}
    </section>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="text-pencil bg-paper rounded-md px-4 py-8 text-center">{children}</p>;
}

/**
 * Horizontal bars, one colour, value and share written next to each bar. Past `limit` rows the
 * smallest fold into "Other" (the CSV export still has every row). Label above the bar on phones.
 */
export function BarList({
  data,
  unit,
  empty,
  limit = 12,
}: {
  data: Slice[];
  unit: string;
  empty: string;
  limit?: number;
}) {
  const total = data.reduce((s, d) => s + d.count, 0);
  if (!total) return <Empty>{empty}</Empty>;
  const rows =
    data.length > limit + 1
      ? [
          ...data.slice(0, limit),
          {
            key: "_other",
            label: `Other (${data.length - limit})`,
            count: data.slice(limit).reduce((s, d) => s + d.count, 0),
          },
        ]
      : data;
  const max = Math.max(...rows.map((d) => d.count));
  return (
    <ul className="flex flex-col gap-2 text-[0.95rem] sm:gap-1" aria-label={unit}>
      {rows.map((d) => (
        <li key={d.key} className="grid grid-cols-1 items-center gap-x-3 sm:grid-cols-[minmax(0,2fr)_3fr]">
          <span className="truncate font-semibold" title={d.label}>
            {d.label}
          </span>
          <span className="flex items-center gap-2">
            <span
              className="bg-crayon block h-3 rounded-r-[4px]"
              style={{ width: `${d.count ? Math.max(1, (d.count / max) * 70) : 0}%` }}
              aria-hidden="true"
            />
            <span className="whitespace-nowrap tabular-nums">
              {d.count.toLocaleString("en-GB")}{" "}
              <span className="text-pencil">({Math.round((d.count / total) * 100)}%)</span>
            </span>
          </span>
        </li>
      ))}
    </ul>
  );
}

export function Pager({
  page,
  pageCount,
  href,
  label,
}: {
  page: number;
  pageCount: number;
  href: (p: number) => string;
  label: string;
}) {
  if (pageCount <= 1) return null;
  const link =
    "border-edge hover:border-crayon inline-flex min-h-10 items-center rounded-lg border-2 px-3 font-semibold";
  return (
    <nav aria-label={label} className="mt-3 flex items-center justify-between gap-2">
      {page > 1 ? (
        <Link href={href(page - 1)} className={link}>
          ← Previous
        </Link>
      ) : (
        <span />
      )}
      <span className="text-pencil tabular-nums">
        Page {page} of {pageCount}
      </span>
      {page < pageCount ? (
        <Link href={href(page + 1)} className={link}>
          Next →
        </Link>
      ) : (
        <span />
      )}
    </nav>
  );
}

/** Day / Week / Month switch for a chart. */
export function BucketSwitch({ f }: { f: ReportFilters }) {
  return (
    <nav aria-label="Group by" className="flex gap-1">
      {(["day", "week", "month"] as const).map((b) => (
        <Link
          key={b}
          href={`/admin/reports${reportQuery(f, { bucket: b })}`}
          aria-current={f.bucket === b ? "page" : undefined}
          className="border-edge aria-[current=page]:border-crayon aria-[current=page]:bg-tint-tracing aria-[current=page]:text-crayon inline-flex min-h-10 items-center rounded-lg border-2 px-2.5 text-[0.92rem] font-semibold capitalize"
        >
          {b}
        </Link>
      ))}
    </nav>
  );
}

export function TabSkeleton() {
  return (
    <div className="flex flex-col gap-6" aria-busy="true" aria-label="Loading report">
      <div className="paper h-72 animate-pulse p-5">
        <div className="bg-edge h-5 w-48 rounded" />
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        {[0, 1].map((i) => (
          <div key={i} className="paper flex flex-col gap-3 p-5">
            <div className="bg-edge h-5 w-40 animate-pulse rounded" />
            {[0, 1, 2, 3, 4].map((j) => (
              <div key={j} className="bg-edge h-3 animate-pulse rounded" style={{ width: `${80 - j * 12}%` }} />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
