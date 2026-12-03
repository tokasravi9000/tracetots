import type { Metadata } from "next";
import { Suspense } from "react";
import { requireAdmin } from "@/lib/auth/dal";
import { parseFilters, type ReportFilters } from "@/lib/reports/filters";
import { KpiCards, KpiSkeleton } from "@/components/admin/reports/kpi-cards";
import { ReportFilterBar, ReportTabs } from "@/components/admin/reports/report-filters";
import { TabSkeleton } from "@/components/admin/reports/shared";
import { UsersReport } from "@/components/admin/reports/users-report";
import { DownloadsReport } from "@/components/admin/reports/downloads-report";
import { WorksheetsReport } from "@/components/admin/reports/worksheets-report";
import { RegionsReport } from "@/components/admin/reports/regions-report";

export const metadata: Metadata = { title: "Reports" };

/** /admin/reports: every filter is in the query string, so any view can be bookmarked or shared with another admin. */
export default function AdminReportsPage({ searchParams }: PageProps<"/admin/reports">) {
  return (
    <>
      <h1 className="text-[2rem]">Reports</h1>
      <Suspense fallback={<ReportsSkeleton />}>
        <Reports searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Reports({ searchParams }: Pick<PageProps<"/admin/reports">, "searchParams">) {
  await requireAdmin();
  const f = parseFilters(await searchParams);
  // Keyed by the filters so changing them shows the skeleton instead of stale numbers.
  const key = JSON.stringify([f.tab, f.period, f.bucket, f.q, f.sort, f.dir, f.page, f.zpage]);
  return (
    <div className="mt-4 flex flex-col gap-6">
      <ReportFilterBar f={f} />
      <Suspense key={`kpi${f.period.start.getTime()}${f.period.end.getTime()}`} fallback={<KpiSkeleton />}>
        <KpiCards f={f} />
      </Suspense>
      <ReportTabs f={f} />
      <Suspense key={key} fallback={<TabSkeleton />}>
        <Tab f={f} />
      </Suspense>
    </div>
  );
}

function Tab({ f }: { f: ReportFilters }) {
  switch (f.tab) {
    case "downloads":
      return <DownloadsReport f={f} />;
    case "worksheets":
      return <WorksheetsReport f={f} />;
    case "regions":
      return <RegionsReport f={f} />;
    default:
      return <UsersReport f={f} />;
  }
}

function ReportsSkeleton() {
  return (
    <div className="mt-4 flex flex-col gap-6">
      <div className="paper h-36 animate-pulse" />
      <KpiSkeleton />
      <TabSkeleton />
    </div>
  );
}
