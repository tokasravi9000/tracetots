import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { requireUser } from "@/lib/auth/dal";
import { getDownloadHistory } from "@/lib/worksheets/user-queries";
import { DownloadList } from "@/components/account/download-list";

export const metadata: Metadata = { title: "My downloads" };

export default function DownloadsPage({ searchParams }: PageProps<"/account/downloads">) {
  return (
    <Suspense fallback={<p className="text-pencil">Loading your downloads…</p>}>
      <Downloads searchParams={searchParams} />
    </Suspense>
  );
}

async function Downloads({ searchParams }: Pick<PageProps<"/account/downloads">, "searchParams">) {
  const user = await requireUser("/account/downloads");
  const raw = Number((await searchParams).page);
  const page = Number.isInteger(raw) && raw > 0 ? raw : 1;
  const history = await getDownloadHistory(user.id, page);
  return (
    <div className="flex flex-col gap-6">
      <p className="text-pencil">
        {history.total} {history.total === 1 ? "download" : "downloads"}. Name sheets are listed without the name: we
        never keep it.
      </p>
      <DownloadList items={history.items} />
      {history.pageCount > 1 ? (
        <nav aria-label="Pages" className="flex gap-3">
          {page > 1 ? (
            <Link href={`/account/downloads?page=${page - 1}`} className="text-crayon font-semibold underline">
              Newer
            </Link>
          ) : null}
          {page < history.pageCount ? (
            <Link href={`/account/downloads?page=${page + 1}`} className="text-crayon font-semibold underline">
              Older
            </Link>
          ) : null}
        </nav>
      ) : null}
    </div>
  );
}
