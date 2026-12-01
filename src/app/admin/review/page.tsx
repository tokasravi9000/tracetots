import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { requireAdmin } from "@/lib/auth/dal";
import { getPendingWorksheets } from "@/lib/admin/queries";
import { ReviewActions } from "@/components/admin/review-actions";

export const metadata: Metadata = { title: "Review queue" };

export default function ReviewPage() {
  return (
    <>
      <h1 className="text-[2rem]">Review queue</h1>
      <p className="text-pencil mt-1">
        Auto-generated sheets wait here until an admin approves them. Nothing here is public.
      </p>
      <Suspense fallback={<p className="text-pencil mt-6">Loading…</p>}>
        <Queue />
      </Suspense>
    </>
  );
}

async function Queue() {
  await requireAdmin();
  const items = await getPendingWorksheets();
  if (!items.length) {
    return <div className="paper mt-6 p-6 font-semibold">All done! Nothing is waiting for review.</div>;
  }
  return (
    <ul className="mt-6 grid gap-6 md:grid-cols-2">
      {items.map((w) => (
        <li key={w.id} className="paper flex flex-col gap-4 p-4 sm:p-5">
          <Link href={`/admin/worksheets/${w.id}/view`} tabIndex={-1} aria-hidden="true">
            <Image
              src={`/api/previews/${w.id}`}
              alt=""
              width={w.previewWidth}
              height={w.previewHeight}
              sizes="(min-width: 768px) 45vw, 90vw"
              className="border-edge h-auto w-full border bg-white hover:border-crayon"
              unoptimized
            />
          </Link>
          <div>
            <h2 className="text-[1.3rem]">
              <Link href={`/admin/worksheets/${w.id}/view`} className="hover:text-crayon hover:underline">{w.title}</Link>
            </h2>
            <p className="text-pencil text-[0.95rem]">
              {w.category.name} · {w.grades.map((g) => g.name).join(", ")} ·{" "}
              {w.source === "AI" ? "AI image" : "Template"} · made{" "}
              {w.createdAt.toLocaleDateString("en-GB", { day: "numeric", month: "short" })}
            </p>
            <p className="mt-2">{w.description}</p>
          </div>
          <ReviewActions id={w.id} title={w.title} />
        </li>
      ))}
    </ul>
  );
}
