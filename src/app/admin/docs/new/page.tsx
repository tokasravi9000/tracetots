import { Suspense } from "react";
import { requireAdmin } from "@/lib/auth/dal";
import { db } from "@/lib/db";
import { DocEditor } from "@/components/docs/doc-editor";

export default function NewDocPage() {
  return (
    <Suspense fallback={<p className="text-pencil">Loading…</p>}>
      <New />
    </Suspense>
  );
}

async function New() {
  await requireAdmin();
  const pages = await db.docPage.findMany({ select: { id: true, slug: true, title: true, group: true }, orderBy: { title: "asc" } });
  return (
    <>
      <h1 className="mb-4 text-[1.8rem]">New page</h1>
      <DocEditor page={{ title: "", slug: "", group: "PROJECT", parentId: null, content: "## Summary\n\n" }} pages={pages} />
    </>
  );
}
