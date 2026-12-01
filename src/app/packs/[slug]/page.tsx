import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { Container, PageIntro } from "@/components/layout/page-intro";
import { CheckoutButton } from "@/components/billing/checkout-button";
import { CurrencySwitch } from "@/components/billing/currency-switch";
import { PackDownload } from "@/components/billing/pack-download";
import { getPackBySlug, getPacks } from "@/lib/billing/packs";
import { detectCurrency } from "@/lib/billing/currency";
import { getCurrentUser } from "@/lib/auth/dal";
import { getEntitlements } from "@/lib/billing/entitlements";
import { formatMoney } from "@/config/pricing";
import { packPriceFor } from "@/lib/region/prices";

export async function generateStaticParams() {
  return (await getPacks()).map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: PageProps<"/packs/[slug]">): Promise<Metadata> {
  const pack = await getPackBySlug((await params).slug);
  return pack ? { title: `${pack.title} pack`, description: pack.description, alternates: { canonical: `/packs/${pack.slug}` } } : {};
}

export default function PackPage({ params }: PageProps<"/packs/[slug]">) {
  return (
    <Container>
      <Suspense fallback={<div className="h-96" />}>
        <Pack params={params} />
      </Suspense>
    </Container>
  );
}

async function Pack({ params }: Pick<PageProps<"/packs/[slug]">, "params">) {
  const pack = await getPackBySlug((await params).slug);
  if (!pack) notFound();
  const [{ currency, region }, user] = await Promise.all([detectCurrency(), getCurrentUser()]);
  const ent = await getEntitlements(user?.id);
  const owned = ent.ownedPackIds.includes(pack.id);
  const { amount: price } = await packPriceFor(pack.priceTier, region.code);
  const samples = pack.sheets.slice(0, 4);
  return (
    <>
      <PageIntro title={pack.title} intro={pack.description} crumbs={[{ href: "/", label: "Home" }, { href: "/packs", label: "Packs" }]} />
      <div className="grid gap-8 lg:grid-cols-[1.4fr_1fr]">
        <section aria-labelledby="samples">
          <h2 id="samples" className="mb-3 text-[1.3rem]">
            Sample pages
          </h2>
          <ul className="grid grid-cols-2 gap-4">
            {samples.map((s) => (
              <li key={s.id} className="rounded-md bg-tint-puzzles p-2">
                <Image src={`/api/previews/${s.id}`} alt={`Sample: ${s.title}`} width={s.previewWidth} height={s.previewHeight} sizes="(min-width:1024px) 25vw, 45vw" className="h-auto w-full border border-edge bg-white" />
              </li>
            ))}
          </ul>
        </section>
        <aside className="paper flex flex-col gap-4 self-start p-6">
          <p>
            <span className="font-display text-[2.2rem] font-bold">{formatMoney(price, currency)}</span>
            <span className="text-pencil"> one-time</span>
          </p>
          <p className="text-pencil">{pack.sheets.length} sheets in one PDF · A4 or US Letter · yours to keep</p>
          {owned || ent.premium ? (
            <>
              <p className="font-semibold text-success">{owned ? "You own this pack." : "Included in your plan."}</p>
              <PackDownload slug={pack.slug} defaultPaper={user?.paperSize ?? "A4"} />
            </>
          ) : (
            <>
              <CurrencySwitch currency={currency} />
              <CheckoutButton label={`Buy for ${formatMoney(price, currency)}`} returnTo={`/packs/${pack.slug}`} payload={{ kind: "pack", packId: pack.id, currency }} />
              <p className="text-[0.9rem] text-pencil">
                {region.taxNote} Or get every pack with{" "}
                <Link href="/pricing" className="font-semibold text-crayon underline">
                  Premium
                </Link>
                .
              </p>
            </>
          )}
        </aside>
      </div>
      <section aria-labelledby="contents" className="mt-12">
        <h2 id="contents" className="text-[1.4rem]">
          What’s inside
        </h2>
        <ol className="mt-3 grid list-decimal gap-x-8 gap-y-1 pl-6 sm:grid-cols-2">
          {pack.sheets.map((s) => (
            <li key={s.id}>
              <Link href={`/worksheet/${s.slug}`} className="hover:text-crayon hover:underline">
                {s.title}
              </Link>
            </li>
          ))}
        </ol>
      </section>
    </>
  );
}
