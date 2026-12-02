import { Suspense } from "react";
import Link from "next/link";
import { requireAdmin } from "@/lib/auth/dal";
import { embedOptions } from "@/lib/articles/queries";
import { ArticleEditor } from "@/components/articles/article-editor";

const STARTER = `<p>Start with one or two sentences that tell parents what they'll get from this article.</p>
<h2>Why it matters</h2>
<p>Explain the idea simply. Short paragraphs read best on phones.</p>
<h2>Try this at home</h2>
<ul><li>One small step</li><li>Another small step</li><li>A third small step</li></ul>
<blockquote><p>Tip: keep sessions short. Five happy minutes beat twenty tired ones.</p></blockquote>
<h2>Printables to go with it</h2>
<p>Use “Insert a card at the cursor” above the editor to add a worksheet, pack or workbook here.</p>`;
const siteHost = new URL(process.env.APP_URL ?? "http://localhost:3000").host;

export default function NewArticlePage() {
  return (
    <Suspense fallback={<p className="text-pencil">Loading…</p>}>
      <New />
    </Suspense>
  );
}

async function New() {
  await requireAdmin();
  const options = await embedOptions();
  return (
    <>
      <p className="mb-2"><Link href="/admin/parents" className="text-crayon underline">← Parent Corner</Link></p>
      <h1 className="mb-4 text-[1.8rem]">New article</h1>
      <ArticleEditor
        options={options}
        article={{ title: "", slug: "", excerpt: "", body: STARTER, topic: "tips", language: "en", coverKey: null, coverAlt: "", authorName: "TraceTots team", status: "DRAFT", publishedAt: "", seoTitle: "", seoDescription: "", focusKeywords: "" }}
        siteHost={siteHost}
      />
    </>
  );
}
