import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth/dal";
import { getFormOptions, getWorksheetForEdit } from "@/lib/admin/queries";
import { WorksheetForm } from "@/components/admin/worksheet-form";
import { StatusBadge } from "@/components/admin/status-badge";
import { Alert } from "@/components/ui/alert";

export const metadata: Metadata = { title: "Edit worksheet" };

export default function EditWorksheetPage({ params, searchParams }: PageProps<"/admin/worksheets/[id]">) {
  return (
    <Suspense fallback={<p className="text-pencil">Loading…</p>}>
      <Edit params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function Edit({ params, searchParams }: PageProps<"/admin/worksheets/[id]">) {
  await requireAdmin();
  const { id } = await params;
  const { created } = await searchParams;
  const [w, options] = await Promise.all([getWorksheetForEdit(id), getFormOptions()]);
  if (!w) notFound();
  return (
    <div className="flex flex-col gap-6">
      {created ? (
        <Alert tone="success" title="Worksheet created">
          You can keep editing it here.
        </Alert>
      ) : null}
      <div className="flex flex-wrap items-center gap-4">
        <Image
          src={`/api/previews/${w.id}?v=${w.previewWidth}`}
          alt=""
          width={w.previewWidth}
          height={w.previewHeight}
          sizes="80px"
          className="border-edge h-auto w-20 border bg-white"
          unoptimized
        />
        <div>
          <h1 className="text-[1.8rem]">{w.title}</h1>
          <p className="text-pencil flex flex-wrap items-center gap-2">
            <StatusBadge status={w.status} />
            <Link href={`/admin/worksheets/${w.id}/view`} className="text-crayon font-semibold underline">
              View sheet and PDF
            </Link>
            {w.status === "PUBLISHED" ? (
              <Link href={`/worksheet/${w.slug}`} className="text-crayon font-semibold underline">
                View on site
              </Link>
            ) : null}
          </p>
        </div>
      </div>
      <WorksheetForm
        key={`${w.id}-${w.status}`}
        options={options}
        initial={{
          id: w.id,
          title: w.title,
          slug: w.slug,
          description: w.description,
          grades: w.grades.map((g) => g.slug),
          category: w.category.slug,
          subject: w.subject.slug,
          skills: w.skills.map((s) => s.slug),
          tags: w.tags.map((t) => t.slug).join(", "),
          difficulty: w.difficulty,
          status: w.status,
          files: w.files,
        }}
      />
    </div>
  );
}
