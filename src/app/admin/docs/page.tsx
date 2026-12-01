import { Suspense } from "react";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth/dal";
import { db } from "@/lib/db";

export default function DocsIndex() {
  return (
    <Suspense fallback={<p className="text-pencil">Loading…</p>}>
      <First />
    </Suspense>
  );
}

async function First() {
  await requireAdmin();
  const first = await db.docPage.findFirst({ where: { group: "PROJECT", parentId: null }, orderBy: { order: "asc" } });
  if (first) redirect(`/admin/docs/${first.slug}`);
  return (
    <div className="paper p-6">
      <h1 className="text-[1.8rem]">Docs</h1>
      <p className="mt-2 text-pencil">No pages yet. Run <code>npm run docs:seed</code> to create the first version of every page.</p>
    </div>
  );
}
