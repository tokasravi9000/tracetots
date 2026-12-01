import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { requireAdmin } from "@/lib/auth/dal";
import { db } from "@/lib/db";
import { HINDI_LISTS, loadHindiData, type HindiListKey } from "@/lib/hindi/data";
import { ConfigForm, ListCard, PublishReady } from "@/components/hindi/list-admin";

export const metadata: Metadata = { title: "Hindi content" };

export default function HindiAdminPage() {
  return (
    <>
      <h1 className="text-[2rem]">
        Hindi content <span lang="hi">(हिंदी)</span>
      </h1>
      <p className="mt-1 text-pencil">
        Word lists, letters and numbers used by the Hindi generators. Every list must be checked by a native Hindi speaker; sheets made from an unreviewed list stay in
        the review queue and can’t be published.{" "}
        <Link href="/admin/hindi/test" className="text-crayon underline">Rendering test</Link> ·{" "}
        <Link href="/admin/hindi/strokes" className="text-crayon underline">Stroke order</Link> ·{" "}
        <Link href="/admin/docs/hindi-content-data" className="text-crayon underline">Docs</Link>
      </p>
      <Suspense fallback={<p className="mt-6 text-pencil">Loading…</p>}>
        <Content />
      </Suspense>
    </>
  );
}

async function Content() {
  await requireAdmin();
  const data = await loadHindiData(true);
  const pending = await db.worksheet.findMany({ where: { language: "hi", status: "PENDING_REVIEW" }, select: { generationParams: true } });
  const published = await db.worksheet.count({ where: { language: "hi", status: "PUBLISHED" } });
  const ready = pending.filter((w) => ((w.generationParams as { reviewLists?: string[] })?.reviewLists ?? []).every((k) => k in HINDI_LISTS && data[k as HindiListKey].reviewed)).length;
  const keys = Object.keys(HINDI_LISTS) as HindiListKey[];
  const reviewedCount = keys.filter((k) => data[k].reviewed).length;
  return (
    <>
      <section className="paper mt-6 grid gap-4 p-5 sm:grid-cols-[1fr_auto] sm:items-center">
        <div>
          <h2 className="text-[1.3rem]">Hindi sheets</h2>
          <p className="text-pencil">
            {published} published · {pending.length} waiting for review · {ready} ready to publish (all their lists reviewed) · {reviewedCount} of {keys.length} lists reviewed
          </p>
          <p className="mt-1 text-[0.9rem] text-pencil">
            After editing a list, rebuild its sheets: <code>npm run sheets:rebuild -- --section=hindi-words</code> (or the section you changed).
          </p>
        </div>
        <PublishReady ready={ready} />
      </section>

      <section className="paper mt-6 p-5">
        <h2 className="mb-3 text-[1.3rem]">Syllabus</h2>
        <ConfigForm config={data.config} />
      </section>

      <h2 className="mt-8 text-[1.5rem]">Content lists</h2>
      <ul className="mt-3 grid gap-4 lg:grid-cols-2">
        {keys.map((k) => {
          const list = data[k];
          const items = list.items as unknown;
          const count = Array.isArray(items) ? items.length : Object.values(items as Record<string, unknown[]>).flat().length;
          return (
            <ListCard
              key={k}
              listKey={k}
              label={HINDI_LISTS[k].label}
              reviewed={list.reviewed}
              reviewedBy={list.reviewedBy}
              reviewedAt={list.reviewedAt}
              count={count}
              json={JSON.stringify(items, null, 2)}
            />
          );
        })}
      </ul>
    </>
  );
}
