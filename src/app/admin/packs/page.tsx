import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { requireAdmin } from "@/lib/auth/dal";
import { db } from "@/lib/db";
import { ButtonLink } from "@/components/ui/button";
import { PACK_TIER_NAMES } from "@/config/prices";

export const metadata: Metadata = { title: "Packs" };

export default function AdminPacksPage() {
  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="text-[2rem]">Packs</h1>
        <ButtonLink href="/admin/packs/new">New pack</ButtonLink>
      </div>
      <Suspense fallback={<p className="mt-6 text-pencil">Loading…</p>}>
        <List />
      </Suspense>
    </>
  );
}

async function List() {
  await requireAdmin();
  const packs = await db.pack.findMany({ orderBy: { sortOrder: "asc" }, include: { _count: { select: { items: true, purchases: { where: { refunded: false } } } } } });
  return (
    <ul className="mt-6 divide-y divide-edge rounded-md border border-edge bg-sheet">
      {packs.map((p) => (
        <li key={p.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
          <span>
            <Link href={`/admin/packs/${p.id}`} className="font-semibold text-crayon underline">{p.title}</Link>
            <span className="block text-[0.95rem] text-pencil">
              /packs/{p.slug} · {p._count.items} sheets · {PACK_TIER_NAMES[p.priceTier] ?? p.priceTier} price · {p._count.purchases} sold · {p.published ? "published" : "hidden"}
            </span>
          </span>
          <Link href={`/packs/${p.slug}`} className="font-semibold text-crayon underline">View</Link>
        </li>
      ))}
    </ul>
  );
}
