import Link from "next/link";
import { Suspense } from "react";
import { requireAdmin } from "@/lib/auth/dal";
import { searchDocs } from "@/lib/docs/queries";

export default function DocsSearchPage({ searchParams }: PageProps<"/admin/docs/search">) {
  return (
    <Suspense fallback={<p className="text-pencil">Searching…</p>}>
      <Results searchParams={searchParams} />
    </Suspense>
  );
}

async function Results({ searchParams }: Pick<PageProps<"/admin/docs/search">, "searchParams">) {
  await requireAdmin();
  const q = String((await searchParams).q ?? "");
  const hits = await searchDocs(q);
  return (
    <>
      <h1 className="text-[1.8rem]">Search: “{q}”</h1>
      <p className="mb-4 text-pencil">{hits.length} {hits.length === 1 ? "page" : "pages"}</p>
      <ul className="flex flex-col gap-3">
        {hits.map((h) => (
          <li key={h.slug} className="paper p-4">
            <Link href={`/admin/docs/${h.slug}`} className="font-display text-[1.15rem] font-semibold text-crayon underline">{h.title}</Link>
            <span className="ml-2 text-[0.85rem] text-pencil">{h.group === "AGENTS" ? "Agents" : "Project"}</span>
            <p className="mt-1 text-[0.95rem] text-pencil">{h.snippet}</p>
          </li>
        ))}
      </ul>
    </>
  );
}
