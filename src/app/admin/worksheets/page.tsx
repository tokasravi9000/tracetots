import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { requireAdmin } from "@/lib/auth/dal";
import { listAdminWorksheets } from "@/lib/admin/queries";
import { StatusBadge } from "@/components/admin/status-badge";
import { RowActions } from "@/components/admin/row-actions";
import { PublishAll } from "@/components/admin/publish-all";
import { ButtonLink } from "@/components/ui/button";
import type { WorksheetStatus } from "@/generated/prisma/enums";

export const metadata: Metadata = { title: "Worksheets" };

const STATUSES: [WorksheetStatus | "", string][] = [
  ["", "All"],
  ["PUBLISHED", "Published"],
  ["DRAFT", "Drafts"],
  ["PENDING_REVIEW", "Needs review"],
  ["REJECTED", "Rejected"],
];

export default function AdminWorksheetsPage({ searchParams }: PageProps<"/admin/worksheets">) {
  return (
    <Suspense fallback={<p className="text-pencil">Loading worksheets…</p>}>
      <WorksheetsTable searchParams={searchParams} />
    </Suspense>
  );
}

async function WorksheetsTable({ searchParams }: Pick<PageProps<"/admin/worksheets">, "searchParams">) {
  await requireAdmin();
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.slice(0, 80) : "";
  const status = STATUSES.some(([s]) => s && s === sp.status) ? (sp.status as WorksheetStatus) : undefined;
  const pageNum = Number(sp.page);
  const page = Number.isInteger(pageNum) && pageNum > 0 ? pageNum : 1;
  const job = typeof sp.job === "string" && /^[a-z0-9]{10,40}$/.test(sp.job) ? sp.job : undefined;
  const data = await listAdminWorksheets({ q: q || undefined, status, page, job });
  const href = (over: Record<string, string | number | undefined>) => {
    const p = new URLSearchParams();
    const merged = { q, status, job, page: undefined as number | undefined, ...over };
    for (const [k, v] of Object.entries(merged)) if (v) p.set(k, String(v));
    return `/admin/worksheets${p.size ? `?${p}` : ""}`;
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="text-[2rem]">Worksheets</h1>
        <ButtonLink href="/admin/worksheets/new">Upload a worksheet</ButtonLink>
      </div>
      <form className="flex flex-col gap-2 sm:flex-row" action="/admin/worksheets">
        {status ? <input type="hidden" name="status" value={status} /> : null}
        <label htmlFor="admin-q" className="sr-only">
          Search worksheets
        </label>
        <input
          id="admin-q"
          name="q"
          type="search"
          defaultValue={q}
          placeholder="Search by title or slug"
          className="border-edge bg-sheet focus-visible:border-crayon min-h-11 flex-1 rounded-lg border-2 px-3"
        />
        <button className="bg-crayon min-h-11 rounded-lg px-5 font-semibold text-white">Search</button>
      </form>
      <nav aria-label="Filter by status" className="flex flex-wrap gap-2">
        {STATUSES.map(([s, label]) => (
          <Link
            key={label}
            href={href({ status: s || undefined })}
            aria-current={(status ?? "") === s ? "page" : undefined}
            className="border-edge aria-[current=page]:border-crayon aria-[current=page]:bg-tint-tracing aria-[current=page]:text-crayon rounded-full border-2 px-3 py-1 font-semibold"
          >
            {label} {s ? `(${data.statusCounts[s] ?? 0})` : ""}
          </Link>
        ))}
      </nav>

      <PublishAll
        key={`${q}|${status ?? ""}|${job ?? ""}`}
        count={data.unpublished}
        filters={{ q: q || undefined, status, job }}
        scope={[q ? `matching “${q}”` : "", job ? "from this job" : ""].filter(Boolean).join(" ")}
      />
      <p className="text-pencil">
        {data.total.toLocaleString("en-GB")} worksheets
        {job ? (
          <>
            {" "}
            from one generation job ·{" "}
            <Link href="/admin/worksheets" className="text-crayon font-semibold underline">
              Show all
            </Link>
          </>
        ) : null}
      </p>
      <ul className="divide-edge border-edge bg-sheet divide-y rounded-md border">
        {data.items.map((w) => (
          <li key={w.id} className="flex flex-col gap-3 p-3 sm:flex-row sm:items-center">
            <div className="flex min-w-0 flex-1 items-center gap-3">
              <Link href={`/admin/worksheets/${w.id}/view`} tabIndex={-1} aria-hidden="true" className="shrink-0">
                <Image
                  src={`/api/previews/${w.id}`}
                  unoptimized
                  alt=""
                  width={w.previewWidth}
                  height={w.previewHeight}
                  sizes="48px"
                  className="border-edge h-auto w-12 border bg-white"
                />
              </Link>
              <div className="min-w-0">
                <p className="truncate font-semibold">
                  <Link href={`/admin/worksheets/${w.id}/view`} className="hover:text-crayon hover:underline">
                    {w.title}
                  </Link>
                </p>
                <p className="text-pencil flex flex-wrap items-center gap-x-2 text-[0.9rem]">
                  <StatusBadge status={w.status} />
                  {w.category.name} · {w.downloadCount} downloads ·{" "}
                  {w.source === "MANUAL" ? "Uploaded" : w.source === "AI" ? "AI" : "Template"}
                </p>
              </div>
            </div>
            <RowActions id={w.id} title={w.title} status={w.status} />
          </li>
        ))}
        {!data.items.length ? <li className="text-pencil p-6">No worksheets match.</li> : null}
      </ul>
      {data.pageCount > 1 ? (
        <nav aria-label="Pages" className="flex gap-3">
          {page > 1 ? (
            <Link href={href({ page: page - 1 })} className="text-crayon font-semibold underline">
              Previous
            </Link>
          ) : null}
          <span className="text-pencil">
            Page {page} of {data.pageCount}
          </span>
          {page < data.pageCount ? (
            <Link href={href({ page: page + 1 })} className="text-crayon font-semibold underline">
              Next
            </Link>
          ) : null}
        </nav>
      ) : null}
    </div>
  );
}
