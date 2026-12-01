import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { Container, PageIntro } from "@/components/layout/page-intro";
import { getPacks } from "@/lib/billing/packs";
import { detectCurrency } from "@/lib/billing/currency";
import { formatMoney } from "@/config/pricing";
import { getPriceTable, packItem } from "@/lib/region/prices";

export const metadata: Metadata = {
  title: "Worksheet packs",
  description: "Ready-made bundles of printable worksheets. Buy once, keep forever.",
  alternates: { canonical: "/packs" },
};

export default function PacksPage() {
  return (
    <Container>
      <PageIntro title="Worksheet packs" intro="Ready-made bundles, printed as one PDF. Buy once and keep them forever. Premium members get every pack included." crumbs={[{ href: "/", label: "Home" }]} />
      <Suspense fallback={<div className="h-96" />}>
        <PackList />
      </Suspense>
    </Container>
  );
}

async function PackList() {
  const [packs, { currency, region }, prices] = await Promise.all([getPacks(), detectCurrency(), getPriceTable()]);
  return (
    <>
      <ul className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {packs.map((p) => (
          <li key={p.id}>
            <Link href={`/packs/${p.slug}`} className="paper group flex h-full flex-col overflow-hidden">
              <div className="relative flex h-48 items-end justify-center gap-2 overflow-hidden bg-tint-puzzles px-6 pt-6">
                {p.samples.map((s, i) => (
                  <Image key={s.id} src={`/api/previews/${s.id}`} alt="" width={s.previewWidth} height={s.previewHeight} sizes="120px" className={`w-[30%] border border-edge bg-white shadow-[2px_2px_0_0_var(--color-edge)] ${i === 1 ? "-translate-y-3" : ""}`} />
                ))}
              </div>
              <div className="flex flex-1 flex-col gap-1 p-5">
                <h2 className="text-[1.35rem] group-hover:text-crayon">{p.title}</h2>
                <p className="text-pencil">{p.description}</p>
                <p className="mt-auto pt-3">
                  <span className="font-display text-[1.4rem] font-bold">{formatMoney(prices[packItem(p.priceTier)][region.code], currency)}</span>
                  <span className="text-pencil"> · {p.count} sheets · one-time</span>
                </p>
              </div>
            </Link>
          </li>
        ))}
      </ul>
      <p className="mt-6 text-[0.95rem] text-pencil">{region.taxNote}</p>
    </>
  );
}
