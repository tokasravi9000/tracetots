import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth/dal";
import { db } from "@/lib/db";
import { ActionButton } from "@/components/admin/action-form";
import { restoreRevisionAction } from "@/lib/docs/actions";

export default function HistoryPage({ params }: PageProps<"/admin/docs/[slug]/history">) {
  return (
    <Suspense fallback={<p className="text-pencil">Loading…</p>}>
      <History params={params} />
    </Suspense>
  );
}

async function History({ params }: Pick<PageProps<"/admin/docs/[slug]/history">, "params">) {
  await requireAdmin();
  const page = await db.docPage.findUnique({ where: { slug: (await params).slug } });
  if (!page) notFound();
  const revisions = await db.docRevision.findMany({ where: { pageId: page.id }, orderBy: { createdAt: "desc" }, include: { author: { select: { name: true, email: true } } } });
  return (
    <>
      <Link href={`/admin/docs/${page.slug}`} className="text-pencil hover:text-crayon">← {page.title}</Link>
      <h1 className="mb-4 text-[1.8rem]">Version history</h1>
      <ol className="flex flex-col gap-3">
        {revisions.map((r, i) => (
          <li key={r.id} className="paper p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p>
                <strong>{r.createdAt.toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })}</strong> · {r.author?.name ?? r.author?.email ?? "seed script"}
                {r.note ? <span className="text-pencil"> · {r.note}</span> : null} {i === 0 ? <span className="rounded-full bg-tint-counting px-2 text-[0.85rem] text-success">current</span> : null}
              </p>
              {i > 0 ? <ActionButton action={restoreRevisionAction as never} args={[r.id]} label="Restore this version" confirm="Restore this version? The current text is kept in history." /> : null}
            </div>
            <details className="mt-2">
              <summary className="cursor-pointer text-[0.95rem] text-crayon">Show text ({r.content.length.toLocaleString()} characters)</summary>
              <pre className="mt-2 max-h-80 overflow-auto rounded bg-paper p-3 text-[0.85rem] whitespace-pre-wrap">{r.content}</pre>
            </details>
          </li>
        ))}
      </ol>
    </>
  );
}
