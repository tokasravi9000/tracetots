import Link from "next/link";
import { Suspense } from "react";
import { requireAdmin } from "@/lib/auth/dal";
import { adminListArticles } from "@/lib/articles/queries";
import { topicName } from "@/config/parent-corner";
import { ButtonLink } from "@/components/ui/button";

export default function AdminParentCornerPage() {
  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[1.8rem]">Parent Corner</h1>
          <p className="text-pencil">Articles for parents at /parents. Drafts are only visible here.</p>
        </div>
        <ButtonLink href="/admin/parents/new">New article</ButtonLink>
      </div>
      <Suspense fallback={<p className="text-pencil">Loading…</p>}>
        <List />
      </Suspense>
    </>
  );
}

async function List() {
  await requireAdmin();
  const rows = await adminListArticles();
  if (!rows.length) return <p className="paper p-6">No articles yet. Write the first one with “New article”.</p>;
  const now = new Date();
  const state = (r: (typeof rows)[number]) =>
    r.status === "DRAFT" ? { label: "Draft", cls: "bg-paper text-pencil" } : r.publishedAt && r.publishedAt > now ? { label: "Scheduled", cls: "bg-highlight text-ink" } : { label: "Live", cls: "bg-success text-white" };
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[40rem] text-left">
        <thead>
          <tr className="border-edge border-b-2">
            <th className="p-2">Title</th>
            <th className="p-2">Topic</th>
            <th className="p-2">Status</th>
            <th className="p-2">Date</th>
            <th className="p-2">Read</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => {
            const s = state(r);
            return (
              <tr key={r.id} className="border-edge border-b">
                <td className="p-2">
                  <Link href={`/admin/parents/${r.id}`} className="text-crayon font-semibold underline">
                    {r.title}
                  </Link>
                  {r.language !== "en" ? <span className="text-pencil ml-2 text-[0.85rem]">Hindi · India only</span> : null}
                </td>
                <td className="p-2">{topicName(r.topic)}</td>
                <td className="p-2">
                  <span className={`rounded-full px-2.5 py-0.5 text-[0.85rem] font-semibold ${s.cls}`}>{s.label}</span>
                </td>
                <td className="text-pencil p-2">{(r.publishedAt ?? r.updatedAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}</td>
                <td className="text-pencil p-2">{r.readMinutes} min</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
