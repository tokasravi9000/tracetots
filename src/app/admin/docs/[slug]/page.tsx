import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth/dal";
import { getDocBySlug } from "@/lib/docs/queries";
import { autoMarkdown } from "@/lib/docs/auto";
import { renderMarkdown } from "@/lib/docs/markdown";
import { db } from "@/lib/db";
import { AgentLiveBox } from "@/components/docs/agent-live-box";

export const metadata: Metadata = { title: "Docs" };

export default function DocPageView({ params }: PageProps<"/admin/docs/[slug]">) {
  return (
    <Suspense fallback={<p className="text-pencil">Loading…</p>}>
      <View params={params} />
    </Suspense>
  );
}

async function View({ params }: Pick<PageProps<"/admin/docs/[slug]">, "params">) {
  await requireAdmin();
  const page = await getDocBySlug((await params).slug);
  if (!page) notFound();
  const [auto, revisions] = await Promise.all([autoMarkdown(page.autoKey), db.docRevision.count({ where: { pageId: page.id } })]);
  const notes = renderMarkdown(page.content);
  const autoHtml = auto ? renderMarkdown(auto) : null;
  const toc = [...(autoHtml ? [{ id: "auto-generated", text: "Auto-generated", depth: 2 }] : []), ...notes.toc];

  return (
    <div className="grid gap-8 xl:grid-cols-[minmax(0,1fr)_14rem]">
      <article className="min-w-0">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            {page.parent ? <Link href={`/admin/docs/${page.parent.slug}`} className="text-[0.95rem] text-pencil hover:text-crayon">{page.parent.title} /</Link> : null}
            <h1 className="text-[2rem]">{page.title}</h1>
            <p className="text-[0.9rem] text-pencil">
              {page.group === "AGENTS" ? "Agents · " : ""}Updated {page.updatedAt.toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })}
              {page.updatedBy ? ` by ${page.updatedBy.name ?? page.updatedBy.email}` : ""} · {revisions} versions
            </p>
          </div>
          <div className="flex gap-3">
            <Link href={`/admin/docs/${page.slug}/edit`} className="rounded-lg bg-crayon px-4 py-2 font-display font-semibold text-white">Edit</Link>
            <Link href={`/admin/docs/${page.slug}/history`} className="rounded-lg border-2 border-edge px-4 py-2 font-semibold">History</Link>
          </div>
        </div>
        {page.agentKey ? (
          <div className="mt-5">
            <Suspense fallback={null}>
              <AgentLiveBox agent={page.agentKey} />
            </Suspense>
          </div>
        ) : null}
        {autoHtml ? (
          <section aria-labelledby="auto-generated" className="mt-6 rounded-md border-2 border-dashed border-ruling bg-paper p-4">
            <h2 id="auto-generated" className="flex items-center gap-2 text-[1.2rem]">
              Auto-generated <span className="rounded-full bg-tint-tracing px-2 text-[0.8rem] font-semibold text-crayon">read-only, always up to date</span>
            </h2>
            <div className="docs-prose mt-3" dangerouslySetInnerHTML={{ __html: autoHtml.html }} />
          </section>
        ) : null}
        <div className="docs-prose mt-6" dangerouslySetInnerHTML={{ __html: notes.html }} />
      </article>
      {toc.length ? (
        <nav aria-label="On this page" className="hidden xl:sticky xl:top-4 xl:block xl:self-start">
          <p className="mb-2 font-semibold">On this page</p>
          <ul className="flex flex-col gap-1 text-[0.92rem]">
            {toc.map((t) => (
              <li key={t.id} style={{ paddingLeft: (t.depth - 2) * 12 }}>
                <a href={`#${t.id}`} className="text-pencil hover:text-crayon">{t.text}</a>
              </li>
            ))}
          </ul>
        </nav>
      ) : null}
    </div>
  );
}
