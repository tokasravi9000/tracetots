import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { requireAdmin } from "@/lib/auth/dal";
import { getDocTree } from "@/lib/docs/queries";
import { DocsNav } from "@/components/docs/docs-nav";

export const metadata: Metadata = { title: { default: "Docs", template: "%s · Docs · Admin" }, robots: { index: false, follow: false } };

export default function DocsLayout({ children }: LayoutProps<"/admin/docs">) {
  return (
    <div className="grid gap-8 lg:grid-cols-[17rem_minmax(0,1fr)]">
      <aside className="lg:sticky lg:top-4 lg:max-h-[calc(100dvh-2rem)] lg:self-start lg:overflow-y-auto">
        <form action="/admin/docs/search" className="mb-4 flex gap-2">
          <label htmlFor="docs-q" className="sr-only">Search docs</label>
          <input id="docs-q" name="q" type="search" placeholder="Search docs" className="min-h-10 min-w-0 flex-1 rounded-lg border-2 border-edge bg-sheet px-3" />
        </form>
        <div className="mb-4 flex flex-wrap gap-3 text-[0.95rem]">
          <Link href="/admin/docs/new" className="font-semibold text-crayon underline">+ New page</Link>
          <a href="/api/admin/docs/export" className="font-semibold text-crayon underline">Export all (.zip)</a>
        </div>
        <Suspense fallback={<p className="text-pencil">Loading…</p>}>
          <Nav />
        </Suspense>
      </aside>
      <div className="min-w-0">{children}</div>
    </div>
  );
}

async function Nav() {
  await requireAdmin();
  return <DocsNav tree={await getDocTree()} />;
}
