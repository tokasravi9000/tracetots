import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth/dal";
import { db } from "@/lib/db";
import { StatusBadge } from "@/components/admin/status-badge";
import { ReviewActions } from "@/components/admin/review-actions";

export const metadata: Metadata = { title: "View worksheet" };

const DIFFICULTY = { EASY: "Easy", MEDIUM: "A little harder", HARD: "Challenge" } as const;

export default function ViewWorksheetPage({ params }: PageProps<"/admin/worksheets/[id]/view">) {
  return (
    <Suspense fallback={<p className="text-pencil">Loading…</p>}>
      <View params={params} />
    </Suspense>
  );
}

/** Admin view of any worksheet (draft, pending, rejected or published). */
async function View({ params }: Pick<PageProps<"/admin/worksheets/[id]/view">, "params">) {
  await requireAdmin();
  const w = await db.worksheet.findUnique({
    where: { id: (await params).id },
    include: {
      category: { select: { name: true } },
      section: { select: { name: true } },
      grades: { select: { name: true }, orderBy: { sortOrder: "asc" } },
      skills: { select: { name: true } },
      files: { select: { paperSize: true, sizeBytes: true } },
    },
  });
  if (!w) notFound();
  const papers = w.files.map((f) => f.paperSize).sort();
  return (
    <>
      <Link href={w.status === "PENDING_REVIEW" ? "/admin/review" : "/admin/worksheets"} className="text-pencil hover:text-crayon">
        ← {w.status === "PENDING_REVIEW" ? "Review queue" : "All worksheets"}
      </Link>
      <div className="mt-3 grid gap-8 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
        <figure className="rounded-md bg-paper p-3 sm:p-5">
          <Image
            src={`/api/previews/${w.id}?v=${w.previewWidth}`}
            alt={`Preview of ${w.title}`}
            width={w.previewWidth}
            height={w.previewHeight}
            sizes="(min-width: 1024px) 50vw, 100vw"
            unoptimized
            className="h-auto w-full border border-edge bg-white shadow-[3px_3px_0_0_var(--color-edge)]"
          />
          <figcaption className="mt-2 text-center text-[0.92rem] text-pencil">
            Preview of page 1 (watermarked). Open the PDF to see {w.pageCount > 1 ? `all ${w.pageCount} pages` : "the real file"}.
          </figcaption>
        </figure>
        <div className="flex flex-col gap-5">
          <div>
            <h1 className="text-[1.9rem] leading-tight">{w.title}</h1>
            <p className="mt-2 flex flex-wrap items-center gap-2"><StatusBadge status={w.status} /> {w.isPremium ? <span className="rounded-full bg-tint-counting px-2 text-[0.85rem] font-semibold">Premium</span> : null}</p>
            <p className="mt-3 text-pencil">{w.description}</p>
          </div>
          <div className="flex flex-wrap gap-3">
            {papers.map((p) => (
              <a key={p} href={`/api/admin/worksheets/${w.id}/pdf?paper=${p}`} target="_blank" rel="noopener" className="inline-flex min-h-11 items-center rounded-lg bg-crayon px-4 font-display font-semibold text-white hover:bg-crayon/90">
                Open PDF ({p === "A4" ? "A4" : "US Letter"})
              </a>
            ))}
            {!papers.length ? <p className="text-danger">This sheet has no PDF files.</p> : null}
            <Link href={`/admin/worksheets/${w.id}`} className="inline-flex min-h-11 items-center rounded-lg border-2 border-edge px-4 font-semibold hover:border-crayon">Edit details</Link>
            {w.status === "PUBLISHED" ? <Link href={`/worksheet/${w.slug}`} className="inline-flex min-h-11 items-center rounded-lg border-2 border-edge px-4 font-semibold hover:border-crayon">View on site</Link> : null}
          </div>
          {w.status === "PENDING_REVIEW" ? <ReviewActions id={w.id} title={w.title} /> : null}
          <dl className="divide-y divide-dashed divide-edge border-y border-dashed border-edge text-[0.98rem]">
            {[
              ["Age", w.grades.map((g) => g.name).join(", ")],
              ["Activity", [w.category.name, w.section?.name].filter(Boolean).join(" · ")],
              ["Skills", w.skills.map((s) => s.name).join(", ") || "—"],
              ["Level", DIFFICULTY[w.difficulty]],
              ["Pages", String(w.pageCount)],
              ["Made by", w.source === "MANUAL" ? "Uploaded" : "Generator"],
              ["Created", w.createdAt.toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })],
              ["Slug", w.slug],
            ].map(([k, v]) => (
              <div key={k} className="grid grid-cols-[7rem_1fr] gap-3 py-2"><dt className="text-pencil">{k}</dt><dd className="break-words">{v}</dd></div>
            ))}
          </dl>
        </div>
      </div>
    </>
  );
}
