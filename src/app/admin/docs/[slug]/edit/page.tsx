import { Suspense } from "react";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth/dal";
import { db } from "@/lib/db";
import { DocEditor } from "@/components/docs/doc-editor";

export default function EditDocPage({ params }: PageProps<"/admin/docs/[slug]/edit">) {
  return (
    <Suspense fallback={<p className="text-pencil">Loading…</p>}>
      <Edit params={params} />
    </Suspense>
  );
}

async function Edit({ params }: Pick<PageProps<"/admin/docs/[slug]/edit">, "params">) {
  await requireAdmin();
  const page = await db.docPage.findUnique({ where: { slug: (await params).slug } });
  if (!page) notFound();
  const pages = await db.docPage.findMany({ select: { id: true, slug: true, title: true, group: true }, orderBy: { title: "asc" } });
  return (
    <>
      <h1 className="mb-4 text-[1.8rem]">Edit: {page.title}</h1>
      <DocEditor page={{ id: page.id, title: page.title, slug: page.slug, group: page.group, parentId: page.parentId, content: page.content, autoKey: page.autoKey }} pages={pages} />
    </>
  );
}
