import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { requireAdmin } from "@/lib/auth/dal";
import { getAdminStats } from "@/lib/admin/queries";
import { ColumnChart } from "@/components/admin/column-chart";

export const metadata: Metadata = { title: "Stats" };

export default function AdminStatsPage() {
  return (
    <>
      <h1 className="text-[2rem]">Stats</h1>
      <p className="text-pencil mt-1">Last 30 days, in UTC.</p>
      <Suspense fallback={<p className="text-pencil mt-6">Loading stats…</p>}>
        <Stats />
      </Suspense>
    </>
  );
}

async function Stats() {
  await requireAdmin();
  const s = await getAdminStats(30);
  const tiles = [
    { label: "Downloads (30 days)", value: s.totals.downloadsInRange },
    { label: "Downloads (all time)", value: s.totals.downloadsAllTime },
    { label: "Accounts", value: s.totals.users },
    { label: "Published sheets", value: s.totals.published },
    { label: "Waiting for review", value: s.totals.pending, href: "/admin/review" },
  ];
  const maxTop = Math.max(1, ...s.topSheets.map((t) => (s.topIsAllTime ? t.downloadCount : t.recent)));

  return (
    <div className="mt-6 flex flex-col gap-8">
      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {tiles.map((t) => (
          <div key={t.label} className="paper p-4">
            <dt className="text-pencil text-[0.95rem]">{t.label}</dt>
            <dd className="font-display text-[2rem] leading-tight font-bold">
              {t.href ? (
                <Link href={t.href} className="hover:text-crayon hover:underline">
                  {t.value.toLocaleString("en-GB")}
                </Link>
              ) : (
                t.value.toLocaleString("en-GB")
              )}
            </dd>
          </div>
        ))}
      </dl>

      <div className="grid gap-6 lg:grid-cols-2">
        <ColumnChart title="Downloads per day" data={s.downloads} unit="downloads" />
        <ColumnChart title="New accounts per day" data={s.newUsers} unit="accounts" />
      </div>

      <section aria-labelledby="top" className="paper p-4 sm:p-5">
        <h2 id="top" className="text-[1.3rem]">
          Top sheets {s.topIsAllTime ? "(all time, no recent downloads yet)" : "(last 30 days)"}
        </h2>
        <ol className="mt-4 flex flex-col gap-3">
          {s.topSheets.map((t, i) => {
            const value = s.topIsAllTime ? t.downloadCount : t.recent;
            return (
              <li
                key={t.id}
                className="grid grid-cols-[1.5rem_1fr] items-center gap-x-3 gap-y-1 sm:grid-cols-[1.5rem_minmax(0,16rem)_1fr]"
              >
                <span className="text-pencil text-right tabular-nums">{i + 1}</span>
                <Link
                  href={`/worksheet/${t.slug}`}
                  className="hover:text-crayon truncate font-semibold hover:underline"
                >
                  {t.title}
                </Link>
                <div className="col-start-2 flex items-center gap-2 sm:col-start-3">
                  <div
                    className="bg-crayon h-3 rounded-r-[4px]"
                    style={{ width: `${Math.max(2, (value / maxTop) * 100)}%` }}
                    aria-hidden="true"
                  />
                  <span className="text-[0.95rem] whitespace-nowrap tabular-nums">{value.toLocaleString("en-GB")}</span>
                </div>
              </li>
            );
          })}
        </ol>
      </section>
    </div>
  );
}
