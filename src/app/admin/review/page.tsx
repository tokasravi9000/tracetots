import type { Metadata } from "next";
import { Suspense } from "react";
import { requireAdmin } from "@/lib/auth/dal";
import { getPendingWorksheets } from "@/lib/admin/queries";
import { ReviewQueue } from "@/components/admin/review-queue";
import { ReviewFilter } from "@/components/admin/review-filter";

export const metadata: Metadata = { title: "Review queue" };

export default function ReviewPage({ searchParams }: PageProps<"/admin/review">) {
  return (
    <>
      <h1 className="text-[2rem]">Review queue</h1>
      <p className="text-pencil mt-1">
        Auto-generated sheets wait here until an admin approves them. Nothing here is public. Tick sheets (or select all) to approve or reject many at once.
      </p>
      <Suspense fallback={<p className="text-pencil mt-6">Loading…</p>}>
        <Queue searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Queue({ searchParams }: Pick<PageProps<"/admin/review">, "searchParams">) {
  await requireAdmin();
  const sp = await searchParams;
  const section = typeof sp.section === "string" && /^[a-z0-9-]{1,80}$/.test(sp.section) ? sp.section : undefined;
  const page = Number(typeof sp.page === "string" ? sp.page : 1) || 1;
  const q = await getPendingWorksheets({ section, page });
  if (!q.allTotal) return <div className="paper mt-6 p-6 font-semibold">All done! Nothing is waiting for review.</div>;
  const sectionName = q.sections.find((s) => s.slug === section)?.name;
  const date = (d: Date) => d.toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
  return (
    <>
      <ReviewFilter sections={q.sections} allTotal={q.allTotal} current={section} />
      {q.items.length ? (
        <ReviewQueue
          items={q.items.map((w) => ({
            id: w.id,
            title: w.title,
            description: w.description,
            previewWidth: w.previewWidth,
            previewHeight: w.previewHeight,
            meta: [w.section?.name ?? w.category.name, w.grades.map((g) => g.name).join(", "), w.source === "AI" ? "AI image" : "Template", `made ${date(w.createdAt)}`].filter(Boolean).join(" · "),
          }))}
          total={q.total}
          page={q.page}
          pageCount={q.pageCount}
          section={section}
          sectionName={sectionName}
        />
      ) : (
        <div className="paper mt-6 p-6 font-semibold">Nothing waiting in this section.</div>
      )}
    </>
  );
}
