import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth/dal";
import { adminGetArticle, embedOptions } from "@/lib/articles/queries";
import { ArticleEditor } from "@/components/articles/article-editor";

const siteHost = new URL(process.env.APP_URL ?? "http://localhost:3000").host;

export default function EditArticlePage({ params }: PageProps<"/admin/parents/[id]">) {
  return (
    <Suspense fallback={<p className="text-pencil">Loading…</p>}>
      <Edit params={params} />
    </Suspense>
  );
}

async function Edit({ params }: Pick<PageProps<"/admin/parents/[id]">, "params">) {
  await requireAdmin();
  const [a, options] = await Promise.all([adminGetArticle((await params).id), embedOptions()]);
  if (!a) notFound();
  return (
    <>
      <p className="mb-2"><Link href="/admin/parents" className="text-crayon underline">← Parent Corner</Link></p>
      <h1 className="mb-4 text-[1.8rem]">Edit article</h1>
      <ArticleEditor
        key={a.updatedAt.toISOString()}
        options={options}
        article={{
          id: a.id,
          title: a.title,
          slug: a.slug,
          excerpt: a.excerpt,
          body: a.body,
          topic: a.topic,
          language: a.language === "hi" ? "hi" : "en",
          coverKey: a.coverKey,
          coverAlt: a.coverAlt,
          authorName: a.authorName,
          status: a.status,
          publishedAt: a.publishedAt?.toISOString() ?? "",
          seoTitle: a.seoTitle ?? "",
          seoDescription: a.seoDescription ?? "",
          focusKeywords: a.focusKeywords.join(", "),
        }}
        siteHost={siteHost}
      />
    </>
  );
}
